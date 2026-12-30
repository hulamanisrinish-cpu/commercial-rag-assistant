"""Dense (FAISS) + sparse (BM25) retrieval, RRF fusion and cross-encoder reranking."""
from __future__ import annotations

import json
import math
import re
from pathlib import Path

import numpy as np

from .chunking import Chunk
from .config import RERANKER_MODEL
from .corpus import metadata_matches

_TOKEN_RE = re.compile(r"[a-z0-9]+")
_STOP = {
    "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "was", "were",
    "be", "by", "at", "as", "it", "this", "that", "what", "which", "how", "does", "do", "can", "from",
    "should", "would", "could", "about", "into", "than", "then", "their", "there", "its", "our", "your",
}


def tokenize(text: str, drop_stop: bool = True) -> list[str]:
    words = _TOKEN_RE.findall((text or "").lower())
    if not drop_stop:
        return words
    return [w for w in words if w not in _STOP and len(w) > 1]


def sigmoid(x: float) -> float:
    if x >= 0:
        z = math.exp(-x)
        return 1.0 / (1.0 + z)
    z = math.exp(x)
    return z / (1.0 + z)


def reciprocal_rank_fusion(rankings: list[list[str]], k: int = 60, weights: list[float] | None = None) -> list[tuple[str, float]]:
    """Fuse ranked id lists with RRF: sum(weight / (k + rank)), rank starting at 1."""
    if weights is None:
        weights = [1.0] * len(rankings)
    scores: dict[str, float] = {}
    for ranking, weight in zip(rankings, weights):
        seen: set[str] = set()
        for rank, item in enumerate(ranking, start=1):
            if item in seen:
                continue
            seen.add(item)
            scores[item] = scores.get(item, 0.0) + weight / (k + rank)
    return sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))


class DenseIndex:
    def __init__(self, chunks: list[Chunk], embeddings: np.ndarray):
        import faiss
        self.dim = int(embeddings.shape[1])
        self.index = faiss.IndexFlatIP(self.dim)
        self.index.add(np.ascontiguousarray(embeddings.astype(np.float32)))

    def search(self, query_vec: np.ndarray, k: int, allowed: list[int] | None = None) -> list[tuple[int, float]]:
        k = max(1, min(int(k), self.index.ntotal))
        scores, ids = self.index.search(np.ascontiguousarray(query_vec.reshape(1, -1).astype(np.float32)), k)
        allowed_set = set(allowed) if allowed is not None else None
        out: list[tuple[int, float]] = []
        for idx, score in zip(ids[0], scores[0]):
            i = int(idx)
            if i < 0:
                continue
            if allowed_set is not None and i not in allowed_set:
                continue
            out.append((i, float(score)))
        return out

    def save(self, path: Path) -> None:
        import faiss
        faiss.write_index(self.index, str(path))

    @classmethod
    def load(cls, path: Path, chunks: list[Chunk], dim: int) -> "DenseIndex":
        import faiss
        obj = cls.__new__(cls)
        obj.dim = dim
        obj.index = faiss.read_index(str(path))
        return obj


class BM25Index:
    def __init__(self, chunks: list[Chunk]):
        from rank_bm25 import BM25Okapi
        self.tokenized = [tokenize(c.text) or ["empty"] for c in chunks]
        self.bm25 = BM25Okapi(self.tokenized)

    def search(self, query: str, k: int, allowed: list[int] | None = None) -> list[tuple[int, float]]:
        q = tokenize(query)
        if not q:
            return []
        scores = np.asarray(self.bm25.get_scores(q), dtype=np.float32)
        allowed_set = set(allowed) if allowed is not None else None
        pairs = [(i, float(s)) for i, s in enumerate(scores) if s > 0 and (allowed_set is None or i in allowed_set)]
        pairs.sort(key=lambda p: (-p[1], p[0]))
        return pairs[:max(1, k)]


class CrossEncoderReranker:
    """ms-marco MiniLM cross-encoder. Falls back cleanly when unavailable."""

    def __init__(self, model_name: str = RERANKER_MODEL, enabled: bool = True):
        self.model_name = model_name
        self.available = False
        self.error: str | None = None
        self.model = None
        if not enabled:
            self.error = "disabled by caller"
            return
        try:
            from sentence_transformers import CrossEncoder
            self.model = CrossEncoder(model_name)
            self.available = True
        except Exception as exc:  # pragma: no cover - depends on network/cache
            self.error = f"{type(exc).__name__}: {str(exc)[:200]}"

    def score(self, query: str, texts: list[str]) -> np.ndarray | None:
        if not self.available or self.model is None or not texts:
            return None
        try:
            raw = self.model.predict([(query, t) for t in texts])
            return np.asarray(raw, dtype=np.float32).reshape(-1)
        except Exception as exc:  # pragma: no cover
            self.error = f"{type(exc).__name__}: {str(exc)[:200]}"
            self.available = False
            return None


class Retriever:
    """FAISS + BM25 retriever with RRF fusion and optional reranking."""

    def __init__(
        self, chunks: list[Chunk], embedder: object, *, dense: bool = True, sparse: bool = True,
        rerank: bool = True, reranker: CrossEncoderReranker | None = None,
        candidate_k: int = 20, fused_k: int = 12,
    ):
        self.chunks = chunks
        self.embedder = embedder
        self.candidate_k = candidate_k
        self.fused_k = fused_k
        self.dense_enabled = dense
        self.sparse_enabled = sparse
        self.rerank_enabled = rerank
        self.reranker = reranker
        self.embeddings = embedder.encode([c.text for c in chunks]) if chunks else np.zeros((0, 384), dtype=np.float32)
        self.dense_index: DenseIndex | None = DenseIndex(chunks, self.embeddings) if dense and chunks else None
        self.bm25_index: BM25Index | None = BM25Index(chunks) if sparse and chunks else None
        self._by_id = {c.chunk_id: i for i, c in enumerate(chunks)}

    def _allowed(self, filters: dict[str, str | None] | None) -> list[int]:
        return [i for i, c in enumerate(self.chunks) if metadata_matches(c.metadata, filters, allow_all=True)]

    def _candidate_lists(self, query: str, allowed: list[int], use_dense: bool, use_sparse: bool):
        qvec = self.embedder.encode([query])[0] if use_dense else None
        dense_pairs = self.dense_index.search(qvec, len(self.chunks), allowed) if use_dense and self.dense_index else []
        sparse_pairs = self.bm25_index.search(query, self.candidate_k, allowed) if use_sparse and self.bm25_index else []
        dense_scores = {i: s for i, s in dense_pairs}
        dense_rank = [self.chunks[i].chunk_id for i, _ in dense_pairs[: self.candidate_k]]
        sparse_rank = [self.chunks[i].chunk_id for i, _ in sparse_pairs]
        return dense_rank, sparse_rank, dense_scores

    def retrieve(
        self, query: str, filters: dict[str, str | None] | None = None, top_k: int = 5,
        mode: str | None = None,
    ) -> list[dict]:
        if not self.chunks or not (query or "").strip():
            return []
        mode = mode or ("hybrid_rerank" if self.rerank_enabled else ("hybrid" if self.sparse_enabled else "dense"))
        if mode not in {"dense", "hybrid", "hybrid_rerank"}:
            raise ValueError(f"unknown retrieval mode: {mode}")
        use_dense = mode in {"dense", "hybrid", "hybrid_rerank"} and self.dense_enabled
        use_sparse = mode in {"hybrid", "hybrid_rerank"} and self.sparse_enabled
        want_rerank = mode == "hybrid_rerank" and self.rerank_enabled
        if not (use_dense or use_sparse):
            return []
        allowed = self._allowed(filters)
        if not allowed:
            return []

        dense_rank, sparse_rank, dense_scores = self._candidate_lists(query, allowed, use_dense, use_sparse)
        if not dense_rank and not sparse_rank:
            return []

        fused_scores: dict[str, float] = {}
        if use_dense and use_sparse:
            fused = reciprocal_rank_fusion([dense_rank, sparse_rank], k=60)
        elif use_sparse:
            fused = [(cid, 1.0 / (60 + r)) for r, cid in enumerate(sparse_rank, start=1)]
        else:
            fused = [(cid, dense_scores.get(self._by_id[cid], 0.0)) for cid in dense_rank]
        fused_scores = dict(fused)
        candidate_ids = [cid for cid, _ in fused[: self.fused_k]]
        if not candidate_ids:
            return []

        reranked = False
        logits: dict[str, float] = {}
        if want_rerank and self.reranker is not None and self.reranker.available:
            texts = [self.chunks[self._by_id[cid]].text for cid in candidate_ids]
            raw = self.reranker.score(query, texts)
            if raw is not None:
                logits = {cid: float(v) for cid, v in zip(candidate_ids, raw)}
                candidate_ids = sorted(candidate_ids, key=lambda cid: (-logits[cid], cid))
                reranked = True

        results: list[dict] = []
        for cid in candidate_ids[: max(1, top_k)]:
            idx = self._by_id[cid]
            chunk = self.chunks[idx]
            cos = float(dense_scores.get(idx, 0.0))
            if reranked:
                relevance = sigmoid(logits[cid])
                raw_rank = logits[cid]
            else:
                relevance = float(np.clip((cos - 0.10) / 0.55, 0.0, 1.0))
                raw_rank = fused_scores.get(cid, cos)
            results.append({
                "chunk_id": chunk.chunk_id,
                "doc_id": chunk.doc_id,
                "title": chunk.title,
                "doc_type": chunk.doc_type,
                "heading": chunk.heading,
                "text": chunk.text,
                "metadata": chunk.metadata,
                "relevance": round(relevance, 4),
                "score": round(raw_rank, 5),
                "rrf_score": round(fused_scores.get(cid, 0.0), 5),
                "dense_score": round(cos, 4),
                "reranked": reranked,
            })
        self.last_reranked = reranked
        return results

    # ------------------------------------------------------------------ persistence
    def export(self, prefix: Path | str) -> None:
        prefix = Path(prefix)
        prefix.parent.mkdir(parents=True, exist_ok=True)
        if self.dense_index is not None:
            self.dense_index.save(Path(str(prefix) + ".faiss"))
        Path(str(prefix) + ".chunks.json").write_text(json.dumps([c.to_dict() for c in self.chunks], indent=2), encoding="utf-8")
        meta = {
            "embedder": getattr(self.embedder, "name", "unknown"),
            "chunks": len(self.chunks),
            "dim": int(self.embeddings.shape[1]) if self.embeddings.ndim == 2 else 384,
        }
        Path(str(prefix) + ".meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    @classmethod
    def load(cls, prefix: Path | str, embedder: object, reranker: CrossEncoderReranker | None = None) -> "Retriever":
        prefix = Path(prefix)
        meta = json.loads(Path(str(prefix) + ".meta.json").read_text(encoding="utf-8"))
        chunks = [Chunk.from_dict(d) for d in json.loads(Path(str(prefix) + ".chunks.json").read_text(encoding="utf-8"))]
        obj = cls.__new__(cls)
        obj.chunks = chunks
        obj.embedder = embedder
        obj.candidate_k = 20
        obj.fused_k = 12
        obj.dense_enabled = True
        obj.sparse_enabled = True
        obj.rerank_enabled = True
        obj.reranker = reranker
        obj.embeddings = np.zeros((len(chunks), meta.get("dim", 384)), dtype=np.float32)
        obj.dense_index = DenseIndex.load(Path(str(prefix) + ".faiss"), chunks, meta.get("dim", 384))
        obj.bm25_index = BM25Index(chunks)
        obj._by_id = {c.chunk_id: i for i, c in enumerate(chunks)}
        return obj

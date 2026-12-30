"""Local embeddings with a deterministic offline fallback."""
from __future__ import annotations

import hashlib
import re
from typing import Sequence

import numpy as np

from .config import EMBEDDING_MODEL, EMBEDDER_NAME

_WORD_RE = re.compile(r"[a-z0-9]+")
_STOP = {
    "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "was", "were",
    "be", "by", "at", "as", "it", "this", "that", "from", "what", "which", "how", "does", "do", "can",
}


def _normalise(matrix: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    return (matrix / norms).astype(np.float32)


class HashingEmbedder:
    """Deterministic hashed unigram + bigram embedder used only as a fallback."""

    name = "hashing-ngram-384"
    is_fallback = True

    def __init__(self, dim: int = 384):
        self.dim = dim

    def _one(self, text: str) -> np.ndarray:
        vec = np.zeros(self.dim, dtype=np.float32)
        words = _WORD_RE.findall(text.lower())
        features = list(words) + [f"{a}_{b}" for a, b in zip(words, words[1:])]
        for feat in features:
            if feat in _STOP:
                continue
            digest = hashlib.md5(feat.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:4], "little") % self.dim
            sign = 1.0 if digest[4] & 1 else -1.0
            vec[idx] += sign * (1.0 + 0.25 * min(len(feat), 12))
        norm = np.linalg.norm(vec)
        return vec / norm if norm > 0 else vec

    def encode(self, texts: Sequence[str], **_: object) -> np.ndarray:
        if not texts:
            return np.zeros((0, self.dim), dtype=np.float32)
        return _normalise(np.vstack([self._one(t) for t in texts]))


class SentenceTransformerEmbedder:
    name = EMBEDDER_NAME
    is_fallback = False

    def __init__(self, model_name: str = EMBEDDING_MODEL):
        from sentence_transformers import SentenceTransformer
        self.model_name = model_name
        self.model = SentenceTransformer(model_name)

    def encode(self, texts: Sequence[str], **_: object) -> np.ndarray:
        if not texts:
            return np.zeros((0, self.model.get_sentence_embedding_dimension()), dtype=np.float32)
        return self.model.encode(
            list(texts), batch_size=32, normalize_embeddings=True,
            convert_to_numpy=True, show_progress_bar=False,
        ).astype(np.float32)


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


class FallbackEmbedder(HashingEmbedder):
    """Hashing embedder whose name includes the attempted model for transparency."""

    def __init__(self, attempted: str = EMBEDDING_MODEL):
        super().__init__()
        self.attempted = attempted


def build_embedder(prefer_model: bool = True) -> tuple[object, bool, str | None]:
    """Return (embedder, used_fallback, error_message)."""
    if not prefer_model:
        return HashingEmbedder(), True, "model disabled by caller"
    try:
        return SentenceTransformerEmbedder(), False, None
    except Exception as exc:  # pragma: no cover - depends on network/cache
        return FallbackEmbedder(), True, f"{type(exc).__name__}: {str(exc)[:240]}"

"""Build FAISS + BM25 retrieval artifacts and the propensity model without starting the API.

Run from backend/:  python -m src.build_index
"""
from __future__ import annotations

import time

import pandas as pd

from . import config
from .chunking import FixedChunker, SemanticChunker
from .corpus import load_corpus
from .embeddings import build_embedder
from .prospects import PropensityModel, enrich_prospects
from .retrieval import CrossEncoderReranker, Retriever


def main() -> None:
    start = time.time()
    docs = load_corpus(config.CORPUS_DIR)
    embedder, fallback, error = build_embedder(True)
    print(f"Corpus: {len(docs)} docs | embedder: {getattr(embedder, 'name', '?')} (fallback={fallback})")
    if fallback and error:
        print(f"Embedder fallback reason: {error}")
    reranker = CrossEncoderReranker()
    print(f"Reranker: {'available' if reranker.available else 'fallback'} ({reranker.error or 'ok'})")

    semantic_chunks = SemanticChunker().chunk(docs)
    fixed_chunks = FixedChunker().chunk(docs)
    sem = Retriever(semantic_chunks, embedder, dense=True, sparse=True, rerank=True, reranker=reranker)
    sem.export(config.ARTIFACTS_DIR / "semantic")
    fix = Retriever(fixed_chunks, embedder, dense=True, sparse=True, rerank=True, reranker=reranker)
    fix.export(config.ARTIFACTS_DIR / "fixed")

    df = enrich_prospects(pd.read_csv(config.PROSPECTS_CSV))
    model = PropensityModel().fit(df)
    model.save(config.ARTIFACTS_DIR / "propensity_model.pkl")
    print(f"Indexed semantic={len(semantic_chunks)} chunks, fixed={len(fixed_chunks)} chunks. Artifacts in {config.ARTIFACTS_DIR}")
    print(f"Done in {time.time() - start:.1f}s")


if __name__ == "__main__":
    main()

# Evaluation Report — Commercial RAG Assistant

Generated: 2026-12-30T09:51:05.727945+00:00  
Run time: 157.6s  
Embedder: `all-MiniLM-L6-v2` (fallback: False)  
Reranker: `cross-encoder/ms-marco-MiniLM-L-6-v2` (active: True)  
Provider: `offline`  
Benchmark: 45 questions (39 answerable, 6 unanswerable)

## Retrieval ablations

| Config | Chunking | Mode | Chunks | Reranker used | recall@1 | recall@5 | recall@10 | MRR | p50 ms | p95 ms |
|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|
| semantic_dense | semantic | dense | 362 | False | 0.949 | 1.000 | 1.000 | 0.968 | 31.7 | 49.7 |
| semantic_hybrid | semantic | hybrid | 362 | False | 0.923 | 1.000 | 1.000 | 0.957 | 33.6 | 49.3 |
| semantic_hybrid_rerank | semantic | hybrid_rerank | 362 | True | 0.923 | 1.000 | 1.000 | 0.962 | 489.1 | 603.1 |
| fixed_dense | fixed | dense | 123 | False | 0.846 | 1.000 | 1.000 | 0.919 | 28.4 | 40.7 |
| fixed_hybrid | fixed | hybrid | 123 | False | 0.744 | 1.000 | 1.000 | 0.872 | 31.8 | 45.4 |
| fixed_hybrid_rerank | fixed | hybrid_rerank | 123 | True | 0.872 | 1.000 | 1.000 | 0.936 | 1452.7 | 1743.7 |

## Chunking comparison (hybrid + rerank)

| Chunking | Chunks | Avg tokens | Min tokens | Max tokens | recall@5 | MRR | p50 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| fixed | 123 | 123.3 | 37 | 197 | 1.000 | 0.936 | 1452.7 |
| semantic | 362 | 44.5 | 16 | 89 | 1.000 | 0.962 | 489.1 |

## Generation metrics (offline RAGAS-style proxies)

| Metric | Value |
|---|---:|
| faithfulness | 1.0000 |
| answer_relevancy | 0.6334 |
| context_precision | 0.9217 |
| context_recall | 0.9359 |
| citation_coverage | 1.0000 |
| sentence_citation_coverage | 0.9744 |
| guardrail_accuracy | 1.0000 |
| refusal_recall | 1.0000 |
| false_refusal_rate | 0.0000 |

> **Limitation:** RAGAS judge metrics were not run: no LLM judge is configured and the optional ragas package could not be installed on this Python 3.14 build machine (scikit-network has no wheel). The four RAGAS-style values are offline proxies computed deterministically from labelled evidence; they are not RAGAS judge scores.

## Latency and cost

- p50: 578.6 ms, p95: 881.05 ms, mean: 534.51 ms, n = 45
- Cost per query: $0.0 — Offline extractive mode uses no paid API. Model compute is local CPU time, not billed spend. Optional provider cost is not estimated here.

## Prospect propensity model (holdout)

- ROC-AUC: 0.7767, average precision: 0.5894, Brier: 0.1768
- Accuracy: 0.7500, precision: 0.6522, recall: 0.4688, F1: 0.5455
- Train rows: 400, test rows: 100, positive rate: 0.318

## Failures

- Unanswerable questions not refused: none
- Answerable questions refused: none

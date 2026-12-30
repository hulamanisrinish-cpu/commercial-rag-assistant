# Architecture — Commercial RAG Assistant

## 1. System overview

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            Frontend (React + Vite)                          │
│  /  Landing (Lenis + GSAP + Motion + Anime.js + React Bits/Magic UI)         │
│  /dashboard  Overview · Ask Assistant · Offer Recommender · Prospects ·      │
│              Evaluation · Corpus Explorer                                    │
│  lib/api.ts → fetch with timeout → Demo mode fallback (bundled sample data)  │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │ JSON over HTTP (CORS, /api/*)
┌───────────────────────────────▼──────────────────────────────────────────────┐
│                         FastAPI app (backend/src/api.py)                    │
│  POST /api/query   POST /api/recommend   GET /api/prospects                  │
│  GET /api/metrics  GET /api/corpus       GET /api/health                     │
│  Pydantic schemas (backend/src/schemas.py) · app.state.service               │
└───────┬───────────────────────┬────────────────────────┬─────────────────────┘
        │                       │                        │
┌───────▼─────────┐   ┌─────────▼──────────┐   ┌─────────▼──────────────┐
│ RAGService      │   │ ProspectService    │   │ MetricsStore           │
│ chunkers        │   │ pipeline.pkl       │   │ results/metrics.json   │
│ embedder        │   │ scoring + drivers  │   │ results/model_metrics  │
│ FAISS + BM25    │   │ pitch via RAG      │   │ results/plots/*.png    │
│ cross-encoder   │   └────────────────────┘   └────────────────────────┘
│ generator +     │
│ guardrails      │
└───────┬─────────┘
        │
┌───────▼──────────────────────────────────────────────────────────────────────┐
│ Data layer (synthetic, seeded)                                              │
│ backend/data/corpus/*.md (100)  manifest.json  prospects.csv (500)          │
│ eval_questions.json (45)        backend/artifacts/ (FAISS, pkl, cache)      │
└──────────────────────────────────────────────────────────────────────────────┘
```

The artifacts directory (`backend/artifacts/`) is created by `python -m src.build_index` and ignored by git. The evaluation and frontend demo fallback only need `backend/results/`, which is tracked.

## 2. Backend components

| Module | Responsibility |
|--------|----------------|
| `src/config.py` | Paths, model names, thresholds, env-driven provider settings, seeds |
| `src/corpus.py` | Load Markdown frontmatter documents, metadata filtering, corpus stats |
| `src/chunking.py` | `FixedChunker` (LangChain recursive splitter, size 900, overlap 120) and `SemanticChunker` (heading-aware, merges small sections, splits oversized sections) |
| `src/embeddings.py` | `SentenceTransformerEmbedder` (`all-MiniLM-L6-v2`) with cosine normalization and `HashingEmbedder` deterministic fallback |
| `src/retrieval.py` | `DenseIndex` (FAISS), `BM25Index`, `reciprocal_rank_fusion`, `CrossEncoderReranker` with fallback, `Retriever` orchestrating filters → dense/sparse → fusion → rerank |
| `src/guardrails.py` | Scope classification, evidence threshold checks, citation validation |
| `src/generation.py` | Guarded answer generation: offline extractive composer, optional OpenAI/Gemini provider via `httpx` + LangChain prompt, eligibility checks, confidence |
| `src/prospects.py` | Synthetic data helpers, feature engineering, `PropensityModel` train/predict/explain, offer match scoring |
| `src/service.py` | `AppService` wiring: load corpus, build/load artifacts, expose query/recommend/prospects/metrics/corpus; recommendation ranking, eligibility and pitch assembly |
| `src/evaluate.py` | Reproducible evaluation: retrieval ablations, chunking comparison, generation metrics, guardrail check, latency, plots, model evaluation |
| `src/build_index.py` | CLI to build artifacts without starting the API |
| `src/api.py` | FastAPI routes, CORS, startup lifecycle, error mapping |
| `src/schemas.py` | Pydantic request/response models |

## 3. Data flow

### 3.1 Index build (offline, once)

```
corpus/*.md
  → parse frontmatter + sections
  → chunk (semantic default; fixed for baseline configs)
  → embed chunk text with all-MiniLM-L6-v2 (normalized 384-d)
  → FAISS IndexFlatIP + chunk metadata JSON
  → BM25Okapi over tokenized chunks
  → save backend/artifacts/{faiss,semantic_chunks.json,fixed_chunks.json,meta.json}
```

### 3.2 Query flow (`POST /api/query`)

```
question + filters + top_k + mode
  → guardrail.classify_scope(question)  ── out of scope ──► refusal response (no retrieval)
  → Retriever.retrieve(question, filters, mode)
       filter chunks by metadata
       dense: FAISS top 20 → BM25 top 20
       RRF fuse → top 12 (dense-only skips BM25; no_fusion mode optional)
       optional cross-encoder rerank → top_k
  → guardrail evidence check (no hits, low score) ── weak ──► refusal response
  → generator.compose(question, hits, filters)
       offline: extract best sentences, enforce citations, add next step
       provider: strict JSON prompt → validate citations → fallback on error
  → response: answer, citations[], eligibility_checks[], confidence, guardrail, trace, latency_ms
```

### 3.3 Recommendation flow (`POST /api/recommend`)

```
profile
  → query = synthesised from industry, top spend categories, size, current card
  → Retriever (semantic+hybrid+rerank, filter: doc_type in offers/benefits, offer_type optional)
  → dedupe by doc, keep offers
  → match score = 0.40 spend fit + 0.25 industry fit + 0.15 size fit + 0.20 retrieval relevance
  → eligibility check against offer metadata (industry, size, spend, eligibility category)
  → up to 4 ranked cards, each with a pitch composed from cited evidence
  → propensity score for this profile from trained model
```

### 3.4 Application state

`AppService` is created once in the FastAPI lifespan and stored on `app.state.service`. Startup order:

1. Load corpus and chunk both ways (fast).
2. Load `prospects.csv` and train/load propensity pipeline.
3. Load retrieval artifacts if present and embedder name matches; else build on startup (first run downloads model weights).
4. Load `results/metrics.json` if present; otherwise `/api/metrics` returns `available: false` and the UI shows an empty state.

## 4. API contracts

Base URL: `http://127.0.0.1:8000`. All responses are JSON. Errors use `{"detail": "..."}` with standard HTTP codes.

### 4.1 `GET /api/health`

```json
{
  "status": "ok",
  "offline": true,
  "provider": "offline",
  "embedder": "all-MiniLM-L6-v2",
  "embedder_fallback": false,
  "reranker": "cross-encoder/ms-marco-MiniLM-L-6-v2",
  "reranker_fallback": false,
  "corpus_docs": 100,
  "chunks": 362,
  "prospects": 500,
  "metrics_available": true,
  "synthetic_data": true,
  "disclaimer": "Synthetic data only. Not affiliated with American Express."
}
```

### 4.2 `POST /api/query`

Request:

```json
{
  "question": "Which offer fits a logistics SME spending heavily on fuel?",
  "top_k": 5,
  "filters": {"industry": "logistics", "spend_category": "fuel", "company_size": "small", "offer_type": null},
  "mode": "hybrid_rerank"
}
```

`mode` ∈ `dense | hybrid | hybrid_rerank` (default `hybrid_rerank`). `top_k` 1–10. `filters` fields optional; `null` or `"all"` means no filter.

Response:

```json
{
  "answer": "The Logistics Fuel Cashback Card ... [offer-001] ...",
  "citations": [
    {
      "doc_id": "offer-001",
      "chunk_id": "offer-001::s2",
      "title": "Logistics Fuel Cashback Card",
      "doc_type": "offer",
      "snippet": "Earn 4% cashback on fuel ...",
      "score": 0.91,
      "metadata": {"industry": "logistics", "spend_category": "fuel", "company_size": "small", "offer_type": "fuel", "eligibility": "standard"}
    }
  ],
  "eligibility_checks": [
    {"doc_id": "offer-001", "title": "Logistics Fuel Cashback Card", "status": "meets_guidance", "notes": ["..."]}
  ],
  "confidence": {"label": "high", "score": 0.82, "reason": "..."},
  "guardrail": {"triggered": false, "reason": null, "category": null},
  "retrieval": {"mode": "hybrid_rerank", "candidates": 12, "reranked": true, "returned": 5, "embedder": "all-MiniLM-L6-v2", "filters": {...}},
  "latency_ms": 412.7,
  "provider": "offline",
  "synthetic_data": true
}
```

Refusal example (HTTP 200):

```json
{
  "answer": "I cannot answer this from the synthetic corpus. ...",
  "citations": [],
  "guardrail": {"triggered": true, "reason": "out_of_scope_real_issuer_terms", "category": "scope"},
  "confidence": {"label": "none", "score": 0.0, "reason": "Request refused by guardrail."},
  "latency_ms": 3.1
}
```

### 4.3 `POST /api/recommend`

Request:

```json
{
  "industry": "logistics",
  "company_size": "small",
  "monthly_spend": {"fuel": 28000, "travel": 6000, "software": 3000, "inventory": 12000, "advertising": 2000},
  "years_in_business": 6,
  "current_card_usage": "competitor",
  "digital_engagement_score": 72
}
```

Response:

```json
{
  "profile_summary": "Logistics · small · $51,000 monthly spend",
  "propensity_score": 0.78,
  "propensity_band": "high",
  "recommendations": [
    {
      "rank": 1,
      "doc_id": "offer-001",
      "title": "Logistics Fuel Cashback Card",
      "offer_type": "fuel",
      "match_score": 0.89,
      "eligibility": {"status": "eligible", "reasons": ["..."]},
      "spend_fit": 0.95,
      "industry_fit": 1.0,
      "size_fit": 1.0,
      "summary": "...",
      "pitch": "Grounded pitch ... [offer-001]",
      "citations": [{"doc_id": "offer-001", "title": "...", "snippet": "...", "score": 0.9}]
    }
  ],
  "latency_ms": 380.0,
  "provider": "offline"
}
```

### 4.4 `GET /api/prospects`

Query params: `industry`, `company_size`, `min_score` (0–1, default 0), `search`, `sort` (`score|company|industry|spend|employees|acquisition`), `order` (`asc|desc`, default `desc`), `limit` (1–500, default 25), `offset` (default 0), `format` (`json` default, `csv` for export).

Response:

```json
{
  "total": 500,
  "filtered": 84,
  "limit": 25,
  "offset": 0,
  "rows": [
    {
      "prospect_id": "P-0007",
      "company_name": "Northstar Freight Collective",
      "industry": "logistics",
      "company_size": "small",
      "employees": 48,
      "annual_revenue_musd": 14.2,
      "years_in_business": 7,
      "monthly_spend_total": 51000,
      "monthly_spend": {"fuel": 28000, "travel": 6000, "software": 3000, "inventory": 12000, "advertising": 2000},
      "current_card_usage": "competitor",
      "digital_engagement_score": 72,
      "acquisition": 1,
      "propensity_score": 0.78,
      "propensity_band": "high",
      "top_drivers": [{"feature": "fuel_spend", "impact": 0.42}, {"feature": "digital_engagement", "impact": 0.18}]
    }
  ],
  "facets": {"industries": ["healthcare", "hospitality", "logistics", "manufacturing", "retail", "saas"], "company_sizes": ["enterprise", "mid", "micro", "small"]},
  "distribution": [{"band": "0-10%", "count": 2}, "..."],
  "model": {"roc_auc": 0.7767, "average_precision": 0.5894, "brier": 0.1768, "accuracy": 0.75, "train_rows": 400, "test_rows": 100}
}
```

### 4.5 `GET /api/metrics`

Returns the full contents of `backend/results/metrics.json` plus `model_metrics` merged when available:

```json
{
  "available": true,
  "generated_at": "2026-12-30T...",
  "metadata": {"embedder": "...", "reranker": "...", "reranker_active": true, "judge_available": false, "ragas_mode": "offline_proxy", "n_questions": 45, "n_answerable": 39, "n_unanswerable": 6, "seed": 2026},
  "overview": {"corpus_docs": 100, "chunks_semantic": 362, "chunks_fixed": 123, "prospects": 500, "mean_latency_ms": 534.51},
  "retrieval": [{"config": "semantic_hybrid_rerank", "chunking": "semantic", "mode": "hybrid_rerank", "recall@1": 0.923, "recall@5": 1.0, "recall@10": 1.0, "mrr": 0.962, "p50_ms": 489.1}],
  "chunking": [{"chunking": "fixed", "chunks": 123, "avg_tokens": 123.3, "recall@5": 1.0, "mrr": 0.936}, "..."],
  "generation": {"mode": "offline_proxy", "judge_available": false, "limitation": "...", "faithfulness": 1.0, "answer_relevancy": 0.6334, "context_precision": 0.9217, "context_recall": 0.9359, "citation_coverage": 1.0, "sentence_citation_coverage": 0.9744, "guardrail_accuracy": 1.0, "refusal_recall": 1.0, "false_refusal_rate": 0.0},
  "latency": {"p50_ms": 578.6, "p95_ms": 881.05, "mean_ms": 534.51, "min_ms": 0.01, "max_ms": 946.9, "cost_per_query_usd": 0.0, "cost_note": "..."},
  "prospect_model": {"roc_auc": 0.7767, "...": "..."},
  "failures": {"unanswerable_missed": [], "answerable_refused": []},
  "plots": ["plots/retrieval_ablation.png", "..."]
}
```

### 4.6 `GET /api/corpus`

Query params: `q`, `doc_type`, `industry`, `spend_category`, `company_size`, `offer_type`, `limit` (1–100, default 24), `offset`.  
With `doc_id=<id>`, returns one document with `chunks_semantic` and `chunks_fixed` for the chunk drawer.

List response:

```json
{
  "total": 100,
  "filtered": 12,
  "limit": 24,
  "offset": 0,
  "facets": {"doc_types": ["..."], "industries": ["..."], "spend_categories": ["..."], "offer_types": ["..."], "company_sizes": ["..."]},
  "documents": [
    {
      "id": "offer-001",
      "title": "Logistics Fuel Cashback Card",
      "doc_type": "offer",
      "summary": "...",
      "metadata": {"industry": "logistics", "spend_category": "fuel", "company_size": "small", "offer_type": "fuel", "eligibility": "standard"},
      "word_count": 280,
      "chunk_count": 4,
      "chunks": []
    }
  ]
}
```

Document detail (`?doc_id=offer-001`):

```json
{
  "document": {"id": "offer-001", "title": "...", "metadata": {}, "body": "...", "sections": [{"heading": "...", "body": "..."}]},
  "chunks_semantic": [{"chunk_id": "offer-001::s0", "heading": "...", "text": "...", "tokens": 92}],
  "chunks_fixed": [{"chunk_id": "offer-001::f0", "heading": null, "text": "...", "tokens": 150}]
}
```

### 4.7 Errors

| Code | When |
|------|------|
| 400 | Invalid query parameters (FastAPI validation uses 422) |
| 404 | Unknown `doc_id` in corpus detail |
| 422 | Pydantic validation failure (e.g., negative spend, unknown industry) |
| 500 | Unexpected server error; detail is generic, stack trace only in server logs |
| 503 | Service not ready (model loading failure that cannot fall back) |

## 5. Evaluation design

`python -m src.evaluate` runs everything from scratch and writes results:

1. Build semantic and fixed chunk sets.
2. For each retrieval config, index chunks and evaluate 39 answerable questions:
   - gold doc hit if any retrieved chunk belongs to a gold `doc_id`.
   - recall@k = hits / answerable count; MRR = mean 1/rank of first gold chunk.
   - Filters from the question are applied when present.
3. Pick the best config (default `semantic_hybrid_rerank`) for end-to-end generation evaluation over all 45 questions.
4. Compute offline proxies:
   - **faithfulness:** mean over answer sentences of content-token overlap ≥ 0.5 with at least one cited chunk.
   - **answer relevancy:** cosine similarity between MiniLM embeddings of question and answer.
   - **context precision:** for each retrieved chunk, precision@k using gold doc labels, averaged over relevant positions (rank-weighted); zero if none.
   - **context recall:** fraction of each question's `key_facts` found (token-substring or ≥ 0.75 token overlap) in retrieved chunks.
   - **citation coverage:** answerable answers with ≥ 1 citation that maps to a retrieved chunk.
   - **sentence citation coverage:** answerable answer sentences containing a valid `[doc_id]`.
   - **guardrail accuracy:** correct refusal on unanswerable + non-refusal on answerable / all.
5. Latency: record per-question end-to-end ms, p50/p95, mean, min, max, provider cost (offline $0).
6. Prospect model: stratified 80/20 split, ROC-AUC, average precision, Brier, accuracy, F1, confusion matrix, calibration bins, coefficients.
7. Write `metrics.json`, `ablation_retrieval.csv`, `chunking_comparison.csv`, `evaluation_report.md`, and PNG plots.

RAGAS path: this build does not ship a RAGAS judge adapter. The evaluator only checks whether the optional `ragas` package is installed, sets `judge_available: false`, labels `mode: "offline_proxy"`, and includes the limitation text. It never fabricates judge scores. A RAGAS judge adapter with a configured provider is a roadmap item.

## 6. Security and operations

- CORS origins from `CORS_ORIGINS` (default `http://localhost:5173,http://127.0.0.1:5173`).
- No secrets in repo; `.env` ignored; `.env.example` documents variable names.
- Request size limits are handled by Pydantic string max lengths (question ≤ 800 chars, pitch-safe fields validated).
- No user data is persisted; logs contain only request path, latency and guardrail flags.
- Docker: backend on 8000, frontend Nginx on 8080 proxying `/api` to backend; health checks for both.
- Model cache volume keeps image rebuilds fast and avoids repeated downloads.

## 7. Failure modes and fallbacks

| Failure | Behaviour |
|---------|-----------|
| `all-MiniLM-L6-v2` download fails | Hashing embedder; health and evaluation record fallback |
| Cross-encoder download fails | Score-fusion fallback reranking; `reranked: false`, results labelled |
| Artifacts missing at startup | Rebuild automatically from corpus |
| Metrics file missing | `/api/metrics` → `available: false`; dashboard shows “Run evaluation” empty state |
| Optional LLM provider error | Offline extractive fallback, `provider: "offline_fallback"` |
| Backend unreachable from frontend | Demo-mode banner + bundled sample data |
| Corpus doc malformed | Loader skips it and logs; tests assert 100 valid docs |

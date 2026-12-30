# Product Requirements Document — Commercial RAG Assistant

**Version:** 1.0  
**Status:** Built and evaluated (synthetic data only)  
**Owner:** Data Science (Gen AI) portfolio project  
**Last updated:** 2026-12-30

---

## 1. Product summary

**Commercial RAG Assistant** is a retrieval-augmented intelligence workspace for commercial card marketing and acquisition teams. It answers questions about commercial offers, eligibility rules, spend categories and campaign briefs with citations. It recommends best-fit offers for a prospect profile, scores prospects by acquisition propensity, and measures retrieval and generation quality with a reproducible evaluation suite.

The product is inspired by common fintech commercial-marketing use cases: customer acquisition, targeting, personalization, offers recommendation, marketing measurement and analytical productivity. It does **not** use American Express data, logos, branding or proprietary content. Every document, prospect and label is synthetic.

## 2. Problem statement

Marketing analysts waste time searching offer documents, eligibility rules and campaign briefs. They personalise pitches manually, and hand-offs between strategy, analytics and compliance lose context.

Generic LLM chatbots make this worse in regulated finance: they invent annual fees, cashback caps, eligibility conditions and limited-time terms. A single hallucinated offer term creates compliance and customer-trust risk.

The product solves three connected problems:

1. **Knowledge access:** find the exact offer or rule, with evidence.
2. **Decision support:** turn a prospect profile into a ranked, eligible offer shortlist and a grounded pitch.
3. **Quality assurance:** prove that retrieval and generation work, with numbers that can be reproduced.

## 3. Goals

| ID | Goal | Measure |
|----|------|---------|
| G1 | Answer offer and product questions with citations to source documents, never invented terms | Citation coverage = 100% of answerable responses; every factual sentence maps to a retrieved chunk |
| G2 | Recommend best-fit offers for a prospect with eligibility checks and a personalised pitch | Ranked, explainable cards with eligibility badge and citation chips |
| G3 | Score and rank prospects by acquisition propensity | Held-out ROC-AUC, average precision and calibration reported in results |
| G4 | Measure retrieval and generation quality reproducibly | recall@5, MRR, RAGAS-style offline proxies, ablations, latency p50/p95 |
| G5 | Run offline with no paid API keys | Default provider is offline; full evaluation runs without network |
| G6 | Give analysts a premium, responsive workspace | Landing page and 6-view dashboard build clean, pass keyboard checks and work on mobile |

## 4. Non-goals

- Real customer data, real transactions, real underwriting decisions or real offers.
- Production deployment at scale, multi-tenant authentication, billing or PII storage.
- Providing financial advice or a binding eligibility decision.
- Using proprietary brand assets, logos or issuer-specific terms.
- Reproducing paid LLM judge scores without a judge. Offline proxies are labelled as proxies.

## 5. Users and personas

| Persona | Primary job | Pain | Product fit |
|---------|-------------|------|-------------|
| **Maya — Marketing analyst** | Find the right offer and draft a pitch | Searches PDFs and chat threads; rewrites the same pitch | Ask Assistant, Offer Recommender |
| **Dev — Acquisition strategist** | Prioritise target accounts by industry and spend | Spreadsheet scoring is stale and opaque | Prospects table, propensity scores, export |
| **Priya — Data scientist (Gen AI)** | Prove retrieval and generation quality | No labelled set, no ablations, no guardrail tests | Evaluation dashboard, results tables, pytest suite |
| **Sam — Compliance reviewer** | Check that claims trace to source terms | Chatbots invent terms | Citation chips, guardrail refusal, evidence confidence |

## 6. User stories

### 6.1 Ask Assistant

> **As a marketing analyst**, I ask “Which offer fits a logistics SME spending heavily on fuel?” and receive a cited recommendation with evidence chunks, eligibility status and a confidence score.

Acceptance criteria:

- The answer includes the offer name and key terms with `[doc_id]` citations.
- Each citation chip expands to the exact retrieved chunk and its metadata.
- The answer uses only retrieved context. With the offline provider, sentences are extracted from the evidence; no term is generated.
- Metadata filters (industry, spend category, company size, offer type) visibly narrow retrieval.
- If evidence is weak, the assistant refuses and explains what is missing.

### 6.2 Offer Recommender

> **As an analyst**, I enter a prospect profile and get a ranked list of offers with match scores, eligibility checks and a ready-to-copy pitch.

Acceptance criteria:

- The form captures industry, company size, monthly spend by category, years in business and current card usage.
- Top 3 offers are scored using spend fit, industry fit, size fit and eligibility.
- Each card shows an `Eligible`, `Review` or `Not eligible` badge with reasons.
- The pitch uses only cited facts and shows its source chips.
- A copy button copies the pitch.

### 6.3 Prospects

> **As an acquisition strategist**, I filter prospects by industry and minimum propensity score, sort by score, and export the top targets as CSV.

Acceptance criteria:

- 500 synthetic prospects load with scores from the trained scikit-learn model.
- Industry filter, minimum score slider, search and sort work together.
- CSV export downloads the current filtered view.
- A propensity distribution chart updates with the filter.

### 6.4 Evaluation

> **As a data scientist**, I compare dense, hybrid and hybrid+reranked retrieval with recall@k, MRR and RAGAS-style metrics.

Acceptance criteria:

- 45 labelled questions: 39 answerable, 6 deliberately unanswerable.
- Retrieval table: recall@1, recall@5, recall@10, MRR for each configuration.
- Chunking A (fixed) vs B (heading-aware semantic) comparison.
- Generation metrics: faithfulness, answer relevancy, context precision, context recall, citation coverage, guardrail accuracy.
- Latency p50/p95 and cost per query.
- Every number is produced by `python -m src.evaluate`; nothing is hand-entered.

### 6.5 Corpus Explorer

> **As a compliance reviewer**, I search the corpus, filter by metadata tag and preview the chunks that feed retrieval.

Acceptance criteria:

- Search across titles, summaries and body text.
- Tag filters for industry, spend category and offer type.
- Document cards show type, metadata and chunk count.
- Opening a card shows a morphing dialog with full text and chunk boundaries.

### 6.6 Demo mode

> **As a reviewer**, I open the frontend without a running backend and still see a complete product.

Acceptance criteria:

- Health check fails → a non-blocking banner explains demo mode.
- Bundled sample data renders KPIs, charts, prospects, corpus and a sample chat answer.
- Chat and recommender in demo mode return clearly labelled simulated responses.

## 7. Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR1 | Deterministic synthetic corpus: 80–120 Markdown documents with metadata | Must |
| FR2 | Deterministic synthetic prospect table: 500 rows with acquisition label | Must |
| FR3 | Fixed-size and heading-aware chunking with a comparison view | Must |
| FR4 | Local sentence-transformer embeddings (`all-MiniLM-L6-v2`), cached after first build | Must |
| FR5 | FAISS dense retrieval, BM25 sparse retrieval, reciprocal rank fusion | Must |
| FR6 | Metadata filters applied before ranking | Must |
| FR7 | Cross-encoder reranker with automatic graceful fallback | Must |
| FR8 | Cited generation, eligibility checks, guardrail refusal | Must |
| FR9 | Optional Gemini/OpenAI provider selected by environment variable | Should |
| FR10 | Propensity model trained on synthetic data, scored prospects served by API | Must |
| FR11 | Personalised pitch grounded in cited offers | Must |
| FR12 | Evaluation script writes JSON, CSV, Markdown and plots to `backend/results/` | Must |
| FR13 | Typed FastAPI endpoints with CORS and OpenAPI docs | Must |
| FR14 | Landing page and dashboard with all specified views | Must |
| FR15 | Loading skeletons, empty states, error states and toasts | Must |
| FR16 | Open Peeps illustrations (CC0) on landing and dashboard empty/use-case states | Should |

## 8. Non-functional requirements

- **Offline-first:** no paid key or network needed after dependencies and model weights are present. A deterministic hash-embedding fallback keeps the app usable if model download fails.
- **Reproducible:** seeds 42 (corpus), 7 (prospects), 2026 (model split). Evaluation script is deterministic.
- **Tests:** pytest covers chunking, fusion, retrieval, refusal, propensity scoring and API smoke paths.
- **Build quality:** `npm run build` passes with zero TypeScript errors; pytest passes.
- **Accessibility:** semantic landmarks, visible focus rings, ARIA labels, keyboard-operable dialogs/tabs/table controls, `prefers-reduced-motion` respected.
- **Performance:** query p95 target under 2.5 s with reranker on a laptop CPU; landing interactions target 60 fps; no layout shift from fonts or images.
- **Safety:** no real brand assets, no real customer data, disclaimers on landing, dashboard and README.

## 9. Success metrics

Metrics are measured in `backend/results/metrics.json` and shown in the dashboard. Targets are engineering goals for the synthetic benchmark, not claims about production.

| Metric | Definition | Target |
|--------|------------|--------|
| recall@5 | Share of labelled questions with at least one relevant doc in top 5 | ≥ 0.85 |
| MRR | Mean reciprocal rank of first relevant doc | ≥ 0.75 |
| Faithfulness (offline proxy) | Share of answer sentences supported by cited chunks | ≥ 0.85 |
| Answer relevancy (offline proxy) | Embedding similarity between question and answer | ≥ 0.55 |
| Context precision (offline proxy) | Rank-weighted share of retrieved chunks that are relevant | ≥ 0.50 |
| Context recall (offline proxy) | Share of labelled key facts present in retrieved context | ≥ 0.80 |
| Citation coverage | Answerable responses with at least one valid citation | 1.00 |
| Guardrail refusal accuracy | Correct refusal on unanswerable and correct answer on answerable questions | ≥ 0.90 |
| p50 latency | Median end-to-end query time, local CPU | < 1.5 s |
| p95 latency | 95th percentile query time | < 3.0 s |
| Cost per query | Provider spend, offline template = $0 | $0 offline |

## 10. Data requirements

### 10.1 Corpus (100 documents)

| Document type | Count | Example |
|---------------|-------|---------|
| Commercial offers | 20 | `offer-001` — Logistics Fuel Cashback Card |
| Product benefits | 10 | `benefit-003` — Fuel purchase protection |
| Industry briefs | 6 | `industry-001` — Logistics |
| Spend category briefs | 5 | `spend-001` — Fuel |
| Eligibility rules | 10 | `elig-001` — SME trading history rule |
| Campaign briefs | 15 | `campaign-001` — Q3 logistics acquisition |
| Merchant category guides | 8 | `mcc-001` — Fuel stations |
| Product guides | 10 | `guide-001` — How offer terms are structured |
| Policies and glossaries | 16 | `policy-001` — Offer terms disclosure standard |
| **Total** | **100** | |

Metadata on every document: `id`, `title`, `doc_type`, `industry`, `spend_category`, `company_size`, `offer_type`, `eligibility`, `summary`.

### 10.2 Prospects (500 rows)

Fields: `prospect_id`, `company_name`, `industry`, `company_size`, `employees`, `annual_revenue_musd`, `years_in_business`, `monthly_spend_fuel`, `monthly_spend_travel`, `monthly_spend_software`, `monthly_spend_inventory`, `monthly_spend_advertising`, `current_card_usage`, `digital_engagement_score`, `acquisition`.

`acquisition` is a synthetic Bernoulli label from a latent score that combines spend, industry, size, tenure, engagement and card usage. It is not a real outcome.

### 10.3 Evaluation set (45 questions)

- 39 answerable questions with one or two gold `doc_id`s and 3–5 key facts.
- 6 unanswerable questions (real-brand personal data, real issuer terms, real financial results, medical advice, a non-existent card, a guaranteed-approval request).
- Each row: `id`, `question`, `answerable`, `relevant_doc_ids`, `key_facts`, `category`, `filters` (optional).

## 11. Guardrails and responsible AI

1. **Evidence threshold:** if fused retrieval produces no candidates or the best relevance is below threshold, refuse.
2. **Scope classifier:** out-of-scope requests (real issuer terms, customer PII, approvals, medical/legal advice) are refused before generation.
3. **Grounded composer:** offline answers are extractive; optional LLM providers must return JSON citations, and uncited sentences are dropped.
4. **Citation validation:** only citations that match retrieved chunks survive; answerable answers must have at least one.
5. **Eligibility transparency:** rules show pass/fail reasons and never claim approval.
6. **Synthetic data notice:** visible on landing, dashboard and API health payload.
7. **Honest evaluation:** offline proxies are named as proxies, and the RAGAS judge limitation is stated in results and README.

## 12. Out of scope for v1 (roadmap candidates)

- Real-time spend ingestion and streaming event features.
- Human feedback capture and active learning.
- Real LLM judge runs in CI with a budget guard.
- Multi-user auth, roles and audit trail.
- Offer term versioning with effective dates.
- Vector store migration to pgvector or Qdrant for multi-tenant use.

## 13. Release criteria

- [x] 100 synthetic corpus documents and 500 synthetic prospects generated from scripts.
- [x] Backend endpoints return typed responses with citations and refusal states.
- [x] Evaluation script produces real metrics, ablations, chunking comparison, latency and plots.
- [x] pytest suite passes.
- [x] Frontend production build passes with no TypeScript errors.
- [x] Landing and dashboard work in live and demo mode, desktop and mobile.
- [x] README reports only measured numbers and states limitations.

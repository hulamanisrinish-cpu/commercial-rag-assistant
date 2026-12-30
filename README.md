<div align="center">

# Commercial Offers & Prospect Intelligence RAG Assistant

### Cited answers. Guardrailed recommendations. Measured retrieval.

A research + product grade Gen AI system for fintech commercial marketing: hybrid RAG (FAISS + BM25 + RRF + cross-encoder), sentence-level citations, refusal guardrails, explainable offer recommendations, a propensity model over 500 synthetic prospects, and a reproducible evaluation over 45 labelled questions.

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white)](backend/src/api.py)
[![LangChain](https://img.shields.io/badge/LangChain-text%20splitters-1C3C3C?logo=langchain&logoColor=white)](backend/requirements.txt)
[![FAISS](https://img.shields.io/badge/FAISS-dense%20index-0866FF)](backend/src/retrieval.py)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=0B1026)](frontend/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](frontend/package.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white)](frontend/package.json)
[![GSAP](https://img.shields.io/badge/GSAP-3.15-88CE02?logo=greensock&logoColor=0B1026)](frontend/package.json)
[![Motion](https://img.shields.io/badge/Motion-12-FF4D8D?logo=framer&logoColor=white)](frontend/package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E)](LICENSE)

[![Tests](https://img.shields.io/badge/pytest-33%20passing-22C55E?logo=pytest&logoColor=white)](backend/tests)
[![CI gates](https://img.shields.io/badge/CI%20gates-local%20passing-22C55E?logo=githubactions&logoColor=white)](#reproducibility)
[![Synthetic data](https://img.shields.io/badge/Data-100%25%20synthetic-8B5CF6)](#responsible-ai--guardrails)
[![Not affiliated with American Express](https://img.shields.io/badge/Not%20affiliated%20with-American%20Express-0B1026)](#license)

[**Repository**](https://github.com/hulamanisrinish-cpu/commercial-rag-assistant) · [**Run locally in 2 commands**](#quickstart) · [**Dashboard tour**](#dashboard-tour) · [**Evaluation**](#evaluation) · [**API**](#api-reference)

> **Synthetic data. Not affiliated with American Express.** Every offer, campaign, benefit, prospect, label and metric in this project is synthetic and created for method demonstration only. No real American Express data, logos, branding, customer names or issuer terms are used.

</div>

---

## Table of contents

1. [📸 Screenshots](#screenshots)
2. [🏆 Key findings](#key-findings)
3. [🧩 Problem statement](#problem-statement)
4. [🏗️ Architecture](#architecture)
5. [🧰 Tech stack](#tech-stack)
6. [🔬 Method deep-dive](#method-deep-dive)
7. [📊 Evaluation](#evaluation)
8. [🧭 Dashboard tour](#dashboard-tour)
9. [🚀 Quickstart](#quickstart)
10. [🔌 API reference](#api-reference)
11. [🗂️ Repository structure](#repository-structure)
12. [🛡️ Responsible AI & guardrails](#responsible-ai--guardrails)
13. [⚠️ Limitations & roadmap](#limitations--roadmap)
14. [📚 References](#references)
15. [👤 Author](#author)
16. [📄 License](#license)

---

## 📸 Screenshots

All screenshots below were captured from the **live local API** (not demo mode) at 1440 px desktop width, dark theme, on 2026-12-30. The mobile view is 390 × 844 px. Files live in [`screenshots/`](screenshots).

![Landing page: dark hero with the headline “Offer intelligence, with receipts.”, four animated stat tiles (100 documents, 100% recall@5, 100% faithfulness proxy, 579 ms p50 latency), and a tilted dashboard preview](screenshots/landing.png)

| | |
|:---:|:---:|
| ![Dashboard overview with KPI cards, retrieval quality chart, latency chart, propensity AUC and recent queries table](screenshots/dashboard-overview.png) | ![Ask Assistant: a cited live answer with source chips on the left and the opened source chunk with metadata on the right](screenshots/chat-citations.png) |
| **Dashboard overview** — live KPIs, retrieval/latency charts and recent queries. | **Grounded answer + opened citation** — four source chips, confidence, eligibility guidance, retrieved chunk metadata. |
| ![Evaluation ablations: six retrieval configurations with quality and latency charts](screenshots/evaluation.png) | ![Offer recommender: prospect profile form, propensity score, ranked offer cards with match scores and eligibility badges](screenshots/offer-recommender.png) |
| **Evaluation ablations** — dense vs hybrid vs hybrid + rerank across semantic and fixed chunks. | **Offer recommender** — ranked cards with 4-part match scores, eligibility badges and a cited pitch. |

<details>
<summary><strong>More screenshots: evaluation overview, prospects, corpus explorer, mobile</strong></summary>

| | |
|:---:|:---:|
| ![Evaluation overview with RAGAS-style radar chart, six proxy metric cards, latency summary and run metadata](screenshots/evaluation-overview.png) | ![Prospects view filtered to logistics: 80 of 500 accounts, propensity histogram and table](screenshots/prospects.png) |
| Evaluation overview — offline RAGAS-style proxies, radar and run metadata. | Prospects — filtered to logistics (80 of 500), histogram and ranked table. |
| ![Corpus explorer modal for the Logistics Fuel Cashback Card showing metadata tags and semantic chunk previews](screenshots/corpus-explorer.png) | ![Mobile landing page at 390 px with headline and stat tiles](screenshots/mobile.png) |
| Corpus explorer — metadata tags and semantic chunk previews for `offer-001`. | Mobile landing — 390 px, no horizontal overflow. |

</details>

---

## 🏆 Key findings

Measured on this machine by `python -m src.evaluate` (157.6 s; Python 3.14.8; local CPU, single process; generated 2026-12-30, seed 2026). Every number below is read from [`backend/results/metrics.json`](backend/results/metrics.json); nothing is illustrative.

| Signal | Result | Why it matters |
|---|---:|---|
| **Recall@5** (default config) | **1.000** | The evidence needed to answer was in the top 5 for all 39 answerable questions. |
| **Best retrieval MRR** (semantic dense) | **0.968** | The right document is usually ranked first, not just present in the top 5. |
| **Faithfulness proxy** | **1.000** | Every answer sentence overlaps the chunk it cites. The offline composer cannot invent an offer term. |
| **Answer relevancy proxy** | **0.633** | Extractive answers are grounded but less fluent than an LLM answer. This is the honest weak spot. |
| **Guardrail accuracy** | **1.000** | 6/6 out-of-scope requests refused, 0 answerable requests refused. |
| **End-to-end latency p50** | **579 ms** | Local CPU, no paid API key, $0.00 per query. Most time is cross-encoder reranking. |
| **Propensity model ROC-AUC** | **0.777** | The logistic model ranks synthetic accounts better than chance and exposes its drivers. |
| **Tests** | **33 passed** | Guardrails, citations, retrieval, API contracts, propensity and evaluation logic are covered by pytest. |

> **Read this next.** On this synthetic benchmark every retrieval configuration ties at recall@5 = 1.000, so the interesting differences are rank-1 quality and latency. The default API stays on `hybrid_rerank` for lexical matching, metadata filters and longer passages, while the dashboard shows the full trade-off instead of hiding it.

---

## 🧩 Problem statement

Generic LLM chat assistants fail in regulated finance for predictable reasons:

- **They invent terms.** A plausible sentence about a cashback cap or annual fee may not exist in any approved document. In commercial card marketing, one wrong term is a compliance incident.
- **They cannot show their work.** An answer without a traceable source is not auditable for marketing, legal or compliance review.
- **They answer what they should refuse.** Real issuer terms, personal data, approval promises and live market claims are outside a synthetic policy corpus and must be refused, not guessed.
- **They stop at text.** A marketer needs a prioritised account list, an eligibility check and a pitch that cites approved offer text.

This project treats those as product requirements, not prompt hints:

1. **Retrieval before generation** — every factual answer sentence is copied from a retrieved chunk and carries a `[doc_id]` citation.
2. **Guardrails at three points** — scope check before retrieval, evidence threshold after retrieval, citation validation before returning.
3. **Recommendations with reasons** — offer rank blends spend, industry, size and retrieval; eligibility is checked separately and can lower the rank; pitches use cited offer sentences only.
4. **Evaluation as a first-class view** — 45 labelled questions, six retrieval configurations, generation proxies, latency and model diagnostics are exposed in the UI with their limitations.

### Inspiration: commercial marketing use cases

The product framing is inspired by the kind of work commercial card marketing teams do (for example, American Express's stated use of AI for marketing and servicing). **This is inspiration only. The project is unaffiliated with American Express and uses synthetic data with no real issuer terms, logos or customers.**

| Use case | What this project demonstrates | Where to see it |
|---|---|---|
| **Acquisition** | Score 500 synthetic prospects for acquisition propensity and explain the top drivers per account. | [Prospects view](#dashboard-tour), `GET /api/prospects` |
| **Targeting** | Filter the corpus by industry, spend category, company size and offer type before retrieval. | Ask Assistant filters, [`offer-001`](screenshots/corpus-explorer.png) |
| **Personalization** | Rank offers for a prospect profile and draft a pitch from cited offer text only. | [Offer Recommender](#dashboard-tour), `POST /api/recommend` |
| **Analytical productivity** | Answer offer, benefit, campaign and eligibility questions with citations and confidence in one place. | Ask Assistant, [`chat-citations.png`](screenshots/chat-citations.png) |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph OFF["Offline build · seed 2026"]
        CORPUS["Synthetic corpus<br/>100 Markdown docs + metadata"] --> CHUNK["Chunking<br/>semantic 362 · fixed 123"]
        CHUNK --> EMB["Embeddings<br/>all-MiniLM-L6-v2"]
        EMB --> FAISS[("FAISS dense index")]
        CHUNK --> BM25[("BM25 sparse index")]
    end

    subgraph ON["Online request · POST /api/query"]
        Q["Question + metadata filters"] --> SCOPE{"Scope guardrail"}
        SCOPE -->|refuse| REF["Refusal payload<br/>0 citations, reason"]
        SCOPE -->|allowed| FAISS
        SCOPE -->|allowed| BM25
        FAISS --> RRF["Reciprocal rank fusion<br/>k = 60, top 12"]
        BM25 --> RRF
        RRF --> RERANK["Cross-encoder rerank<br/>ms-marco MiniLM-L-6-v2"]
        RERANK --> GEN["Cited extractive generation<br/>offline, no invented terms"]
        GEN --> GUARD{"Evidence + citation guardrail"}
        GUARD -->|pass| ANS["Answer + citations + confidence<br/>+ eligibility guidance"]
        GUARD -->|weak evidence| REF
    end

    subgraph EVAL["Evaluation · 45 labelled questions"]
        EVALRUN["python -m src.evaluate"] --> MET["metrics.json · report · plots"]
    end

    ON -.-> EVALRUN
    MET -.-> DASH["Dashboard Evaluation view"]
```

**Request path in words**

1. Validate the question, `top_k`, `mode` and metadata filters.
2. Run the **scope guardrail** before any retrieval (real issuer brands, personal data, approval guarantees, live market/news, prompt injection, out-of-scope advice).
3. Apply metadata filters, retrieve dense top 20 (FAISS) and sparse top 20 (BM25).
4. Fuse with **reciprocal rank fusion** (`k = 60`) and take the top 12; optionally rerank with the cross-encoder.
5. Refuse when evidence is below threshold instead of guessing.
6. Compose an offline extractive answer from the top chunk, place `[doc_id]` before the sentence period, validate citations against retrieved chunks, and attach confidence and eligibility guidance.

**Frontend architecture.** A React 18 + Vite + TypeScript single-page app. `BrowserRouter` serves the landing page (`/`) and six dashboard routes under `/dashboard`. `AppStatusProvider` polls `/api/health`; if the API is offline, `lib/demo.ts` serves bundled data from the last evaluation run and labels every demo answer. API calls sit in `lib/api.ts`; typed contracts live in `lib/types.ts`. Animation and UI primitives sit in `components/ui/`; landing sections in `components/landing/`; dashboard views in `components/dashboard/`. The Nginx container and Vite dev server both proxy `/api` to the FastAPI backend.

**Planning documents:** [`docs/PRD.md`](docs/PRD.md) · [`docs/TECH_STACK.md`](docs/TECH_STACK.md) · [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 🧰 Tech stack

| Layer | Tools | Role in this project |
|---|---|---|
| **Backend API** | Python 3.10+ (tested 3.14.8), FastAPI, Uvicorn, Pydantic v2, httpx | Typed endpoints, CORS, optional OpenAI/Gemini HTTP providers |
| **RAG retrieval** | LangChain text splitters, sentence-transformers (`all-MiniLM-L6-v2`), FAISS (`faiss-cpu`), `rank-bm25` | Semantic/fixed chunking, dense + sparse retrieval, RRF, cross-encoder `cross-encoder/ms-marco-MiniLM-L-6-v2` with fusion fallback |
| **ML, evaluation & tests** | scikit-learn, pandas, NumPy, joblib, matplotlib, pytest | Logistic propensity model, retrieval ablations, offline proxies, plots, 33 tests |
| **Frontend core** | React 18.3, Vite 6.4, TypeScript 5.7, Tailwind CSS 3.4, React Router 7.18, lucide-react, clsx, tailwind-merge, CVA | App shell, routes, styling, strict typecheck, accessible icons and variants |
| **Charts** | Recharts 2.15 | Radar, bar, line and histogram charts on landing and dashboard |
| **GSAP 3.15 + ScrollTrigger** | `Landing.tsx`, `HowItWorks.tsx`, `CountUp.tsx` | Lenis-synced scroll, section reveals, pinned 3-step “How it works”, hero and KPI counters |
| **Lenis 1.3** | `pages/Landing.tsx` | Smooth wheel scrolling on the landing page only, wired to `ScrollTrigger.update()` |
| **Motion 12 (`motion/react`)** | `App.tsx`, `Navbar`, `Modal`, `Tabs`, `Text`, `UseCases`, `BentoFeatures`, `Shell`, `EvaluationView`, `DashboardPreview` | Page transitions, mobile menu, morphing dialog, animated tabs, text reveal, use-case cards, reduced-motion support |
| **Anime.js 4.2** | `Hero.tsx`, `ArchitectureSection.tsx`, `CountUp.tsx` | Hero SVG beams, pipeline beams, evaluation metric counters |
| **React Spring 10** | `DashboardPreview.tsx`, `Overview.tsx`, `OfferRecommender.tsx` | 3D tilt preview, KPI trail stagger, spring match bars |
| **AutoAnimate 0.11** | `AskAssistant`, `CitationChips`, `Overview`, `ProspectsView`, `CorpusExplorer`, `Toast` | Chat messages, table rows, corpus grid, chunk lists and toasts |
| **Rive (`@rive-app/react-canvas` 4.45)** | `RiveLogo.tsx` | Wired to the real runtime only when `VITE_RIVE_LOGO_SRC` is set; otherwise draws an animated canvas fallback |
| **React Bits / Magic UI / Motion Primitives / Aceternity-Aura patterns** | Local components in `components/ui/` | Decrypt text, shiny text, magnet button, spotlight cards, border beam, background beams, marquee, particles/aurora, animated tabs, morphing dialog |
| **Illustrations** | Open Peeps by Pablo Stanley (CC0) | Bundled SVGs in `frontend/public/openpeeps/` via `PeepTile` / `OpenPeeps` |
| **Ops** | Docker, Nginx, pytest, npm scripts | Repeatable containers, SPA fallback and `/api` proxy |

**Honest integration notes**

- **Rive:** no `.riv` asset ships here. `RiveLogo` renders an animated canvas mark by default and mounts the Rive runtime when `VITE_RIVE_LOGO_SRC` points to your own file.
- **React Bits, Magic UI, Motion Primitives, Aceternity/Aura:** these are source-copy pattern collections, not single npm packages in this repo. Their patterns are reimplemented locally and listed in [`docs/TECH_STACK.md`](docs/TECH_STACK.md).
- **RAGAS:** optional, not installed on this Python 3.14 machine. Reported generation metrics are labelled offline proxies. See [Evaluation](#evaluation).

---

## 🔬 Method deep-dive

### 1. Synthetic corpus generation

`backend/data/generate_corpus.py` deterministically writes **100 Markdown documents** with YAML frontmatter metadata (`industry`, `spend_category`, `company_size`, `offer_type`, `eligibility`, `doc_type`).

| Document type | Count | Example |
|---|---:|---|
| Offers (`offer-001` … `offer-020`) | 20 | Logistics Fuel Cashback Card, Hospitality Fuel & Fleet Card |
| Benefits | 10 | Fuel Purchase Protection |
| Campaigns | 15 | Fuel the Fleet Q1 |
| Eligibility rules | 10 | Logistics Fuel Eligibility Rule |
| Guides | 10 | Offer comparison and pitch guides |
| Policies | 15 | Offer terms disclosure standard |
| Merchant categories | 8 | Fuel stations |
| Industries | 6 | Logistics Industry Brief |
| Spend categories | 5 | Fuel spend guide |
| Glossary | 1 | Commercial card terms |

The evaluation set is [`backend/data/eval_questions.json`](backend/data/eval_questions.json): **45 questions** — Q01–Q39 answerable (offer, benefit, eligibility, targeting categories) with gold doc IDs and key facts; Q40–Q45 unanswerable guardrail probes. The 500 synthetic prospects (`backend/data/prospects.csv`, seed 7) have 159 positive acquisition labels (31.8%).

### 2. Chunking: fixed baseline vs heading-aware semantic

- **A · Fixed baseline:** LangChain `RecursiveCharacterTextSplitter`, 900 characters, 120 overlap → **123 chunks**, average 123.3 tokens. Sections can start mid-heading.
- **B · Semantic default:** one chunk per Markdown section, prefixed with document title and heading; oversized sections split on sentence boundaries at 1,100 characters → **362 chunks**, average 44.5 tokens.

Both chunk sets are stored and shown side by side in Corpus Explorer. On this corpus, shorter semantic chunks give the reranker less text to read and better rank-1 quality (see [Evaluation](#evaluation)).

### 3. Hybrid retrieval and reciprocal rank fusion

Dense retrieval embeds the question with `all-MiniLM-L6-v2` and searches a normalized FAISS inner-product index (top 20). Sparse retrieval runs `BM25Okapi` over tokenized chunks (top 20). **Reciprocal rank fusion** merges the two lists with:

```text
RRF_score(chunk) = Σ  1 / (k + rank_in_list)      k = 60
```

A chunk ranked high by *both* retrievers rises to the top; a single strong lexical or semantic hit still survives. The fused list is cut to 12 candidates. In plain words: RRF rewards agreement between the two rankers without mixing their incompatible score scales.

### 4. Reranking

The optional cross-encoder `cross-encoder/ms-marco-MiniLM-L-6-v2` scores each `(question, chunk)` pair directly and reorders the fused candidates. If the model cannot load, the retriever falls back to score fusion and reports it in `/api/health` and the response (`reranked: false`). In the measured run, reranking costs roughly 455 ms per query on CPU for semantic chunks.

### 5. Metadata filters

`industry`, `spend_category`, `company_size` and `offer_type` filters are applied to chunks before ranking and passed through to BM25 and FAISS candidate lists. The corpus metadata is also the source of the facet lists in the UI. Filters are visible in API responses and in the assistant’s retrieval trace.

### 6. Citations: the placement fix story

The first version appended `[doc_id]` **after** the sentence period. The content was grounded, but the sentence extractor split on the period and lost citation ownership, so strict sentence-level citation coverage sat at roughly **0.77**. The fix:

1. Place `[doc_id]` **before** the final period: `… fleet refuelling [offer-001].`
2. Keep extractive answers to the top document, up to three sentences.
3. Validate every citation against retrieved chunk IDs and drop unsupported sentences.

Result: **answer-level citation coverage 1.000** and **sentence-level coverage 0.9744**. The one remaining strict miss is Q39, whose source text literally contains the token `[doc-id]`, so the strict pattern does not treat it as a citation. No wrong citation can reach an offline answer.

### 7. Guardrail refusal logic

| Layer | When | What it does |
|---|---|---|
| **Scope classification** | Before retrieval | Refuses real issuer/brand terms (for example American Express, Amex, Platinum, Centurion, competitors), personal or account data, approval guarantees, live market/news/price questions, prompt injection, and non-commercial legal/medical/tax advice. Returns a reason code and zero citations. |
| **Evidence threshold** | After retrieval | Refuses (`insufficient_evidence`) if there are no hits or relevance is below threshold instead of guessing. |
| **Citation validation** | Before returning | Every factual sentence must map to a retrieved chunk; unsupported sentences are removed. |
| **Eligibility framing** | Response and UI | Eligibility is labelled guidance only. Responses never promise approval; the recommender marks `eligible` / `review` / `not_eligible` with reasons. |
| **Synthetic notice** | Health, responses, UI, footer | Carries the synthetic-data disclaimer; never claims American Express affiliation. |

### 8. Offer recommender

`POST /api/recommend` blends four signals: **40% spend fit + 25% industry fit + 15% company size fit + 20% retrieval relevance**, then checks eligibility separately (which can lower the rank). The pitch is built from cited offer sentences only and is labelled as a synthetic example for analyst review. The same profile also returns a propensity score, band and drivers from the trained logistic model.

### 9. Prospect propensity model

A scikit-learn `Pipeline` (standardized numeric features + one-hot categoricals, `LogisticRegression(C=0.8)`) is trained on a stratified 80/20 split of the 500 synthetic prospects (400 train / 100 test, seed 2026). Features include monthly spend by category, years in business, employees, revenue, digital engagement, current card usage, industry and company size. The model is explainable decision support only, not a credit or eligibility model.

---

## 📊 Evaluation

Generated by `python -m src.evaluate` on 2026-12-30. Raw data: [`metrics.json`](backend/results/metrics.json), [`ablation_retrieval.csv`](backend/results/ablation_retrieval.csv), [`chunking_comparison.csv`](backend/results/chunking_comparison.csv), [`per_question_results.csv`](backend/results/per_question_results.csv), [`model_metrics.json`](backend/results/model_metrics.json), and the readable report [`evaluation_report.md`](backend/results/evaluation_report.md). Plots are in [`backend/results/plots/`](backend/results/plots).

### Retrieval ablation: dense vs hybrid vs hybrid + rerank

| Config | Chunking | Mode | Chunks | Reranker | recall@1 | recall@5 | recall@10 | MRR | p50 ms | p95 ms |
|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|
| `semantic_dense` | semantic | dense | 362 | no | **0.949** | 1.000 | 1.000 | **0.968** | **31.7** | 49.7 |
| `semantic_hybrid` | semantic | hybrid | 362 | no | 0.923 | 1.000 | 1.000 | 0.957 | 33.6 | 49.3 |
| `semantic_hybrid_rerank` ⭐ | semantic | hybrid_rerank | 362 | yes | 0.923 | 1.000 | 1.000 | 0.962 | 489.1 | 603.1 |
| `fixed_dense` | fixed | dense | 123 | no | 0.846 | 1.000 | 1.000 | 0.919 | 28.4 | **40.7** |
| `fixed_hybrid` | fixed | hybrid | 123 | no | 0.744 | 1.000 | 1.000 | 0.872 | 31.8 | 45.4 |
| `fixed_hybrid_rerank` | fixed | hybrid_rerank | 123 | yes | 0.872 | 1.000 | 1.000 | 0.936 | 1452.7 | 1743.7 |

⭐ = default API configuration. Bold marks the best value in each column.

**Interpretation.** All six configurations reach recall@5 = 1.000 on these 39 answerable questions, so the benchmark does not separate them on “is the right document somewhere in the top five?”. It separates them on **rank-1 quality** and **latency**. Semantic chunks beat fixed chunks on MRR in every mode (0.968 vs 0.919 dense, 0.962 vs 0.936 with rerank) because each chunk is a focused section. Hybrid fusion alone lowers MRR slightly on semantic chunks (0.968 → 0.957): BM25 promotes lexical matches that the dense model already ranked well. The cross-encoder recovers part of that (0.962) and helps fixed chunks more (0.872 → 0.936), but adds about 455 ms per query on CPU. The default stays on `hybrid_rerank` because lexical matching, metadata filters and evidence ordering matter more on longer real passages; the table keeps the trade-off visible.

### Chunking A vs B (hybrid + rerank)

| Chunking | Chunks | Avg tokens | Min | Max | recall@1 | recall@5 | MRR | p50 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A · fixed | 123 | 123.3 | 37 | 197 | 0.872 | 1.000 | 0.936 | 1452.7 |
| B · semantic | 362 | 44.5 | 16 | 89 | **0.923** | 1.000 | **0.962** | **489.1** |

**Interpretation.** Semantic chunking creates about three times as many chunks, but each is short and topically pure. The reranker reads 44.5 tokens on average instead of 123.3, which cuts rerank latency by roughly two-thirds and improves MRR by 0.026. The cost is a larger index (362 vs 123 vectors), which is negligible at this scale.

### Generation and guardrail metrics (offline RAGAS-style proxies)

| Metric | Value | Definition used here |
|---|---:|---|
| faithfulness | **1.0000** | Share of answer sentences with ≥ 50% content-token overlap with their cited chunk |
| answer_relevancy | 0.6334 | MiniLM cosine similarity between question and answer |
| context_precision | 0.9217 | Rank-weighted precision of gold documents among retrieved chunks |
| context_recall | 0.9359 | Share of labelled key facts found in top-5 retrieved text |
| citation_coverage | **1.0000** | Share of scored answers with at least one valid retrieved citation |
| sentence_citation_coverage | 0.9744 | Valid `[doc_id]` on answer sentences; Q39 is the one strict miss |
| guardrail_accuracy | **1.0000** | Correct refusal / non-refusal across all 45 questions |
| refusal_recall | 1.0000 | 6/6 unanswerable questions refused |
| false_refusal_rate | 0.0000 | 0 answerable questions refused |

**Interpretation.** Grounding is strong by construction: the offline composer copies cited sentences, so faithfulness is 1.000 and answer-level citation coverage is 1.000. Context precision and recall above 0.92 show retrieval usually puts the right evidence in the top 5. Answer relevancy (0.633) is the honest cost of extractive answers: they are accurate and cited, but they are not conversational prose. A real LLM provider would improve fluency and require re-measuring faithfulness.

> **RAGAS limitation.** RAGAS judge metrics were **not** run. The optional `ragas` package could not be installed on this Python 3.14 machine (`scikit-network` has no wheel and its source build fails), and no LLM judge is configured. The four RAGAS-style values above are deterministic **offline proxies** computed from labelled evidence. The API reports `mode: "offline_proxy"` and `judge_available: false`. No LLM judge score is claimed.

### Latency and cost

| Metric | Value |
|---|---:|
| p50 end-to-end | **578.6 ms** |
| p95 end-to-end | 881.05 ms |
| Mean | 534.51 ms |
| Min / max | 0.01 ms / 946.9 ms |
| n | 45 questions (includes 6 guardrail refusals) |
| Cost per query | $0.00 offline (local CPU time, no paid API) |
| Machine | Local CPU, single process; includes retrieval, reranking, guardrail, generation and API serialization |

**Interpretation.** The retrieval ablation shows p50 retrieval of 489.1 ms for the semantic hybrid + rerank config, so the cross-encoder dominates total latency. Guardrail refusals return in under a millisecond, which is why the minimum is 0.01 ms. With a GPU or ONNX runtime this would drop sharply; this project reports the CPU numbers it actually measured.

### Prospect propensity model (holdout, 100 test rows)

| Metric | Value |
|---|---:|
| **ROC-AUC** | **0.7767** |
| Average precision | 0.5894 |
| Brier score | 0.1768 |
| Accuracy @ 0.50 | 0.7500 |
| Precision @ 0.50 | 0.6522 |
| Recall @ 0.50 | 0.4688 |
| F1 @ 0.50 | 0.5455 |
| Confusion matrix | TN 60 · FP 8 · FN 17 · TP 15 |
| Train / test rows | 400 / 100 (stratified, seed 2026) |
| Positive rate | 31.8% (159/500) |

Top signed coefficients: `card usage: own_primary` −0.9238, `card usage: none` +0.9034, `industry: healthcare` −0.8247, `industry: logistics` +0.7855, `company size: micro` −0.6804, `company size: mid` +0.5421, `years in business` +0.5068, `digital engagement` +0.4815.

**Interpretation.** ROC-AUC 0.777 means the model separates acquired from not-acquired synthetic accounts reasonably well. Calibration is close in the middle bins (predicted 0.29 → observed 0.30; 0.45 → 0.44), but recall is only 0.469 at the 0.50 threshold and the top bin is over-optimistic (0.885 predicted vs 0.625 observed with 8 rows). It is a transparent baseline for prioritisation and driver explanation, not a production targeting or credit model. Bands in the UI: low < 0.40, medium 0.40–0.65, high ≥ 0.65.

---

## 🧭 Dashboard tour

Every view works in **live mode** (FastAPI on port 8000) and falls back to **demo mode** with bundled data and clear labels when the API is offline.

### Overview — `/dashboard`

![Dashboard overview: KPIs, retrieval chart, latency chart, propensity AUC and recent queries](screenshots/dashboard-overview.png)

KPI cards for documents indexed (100), recall@5 (100%), faithfulness proxy (100%) and p50 latency (579 ms), plus retrieval quality and latency charts, holdout propensity ROC-AUC, and a recent-queries table seeded with sample runs and updated by real assistant requests in the browser session.

### Ask Assistant — `/dashboard/assistant`

![Ask Assistant with a cited answer, four source chips and an opened source chunk](screenshots/chat-citations.png)

Ask about offers, benefits, eligibility rules or campaign briefs. Choose dense, hybrid, or hybrid + rerank, and apply metadata filters. Answers show source chips, an evidence confidence bar and eligibility guidance. Clicking a chip opens the retrieved chunk with metadata (shown right). Out-of-scope questions return an explicit refusal with a reason code and zero citations. Left: live cited answer; right: the opened `offer-001::s1` source chunk.

### Offer Recommender — `/dashboard/recommender`

![Offer recommender: profile form, propensity score, ranked eligible offer card with match score and cited pitch](screenshots/offer-recommender.png)

Enter a prospect profile (industry, size, years in business, spend by category, digital engagement, current card usage). The page returns a recommendation brief with propensity score and band, ranked offer cards with 4-part match scores, eligibility badges and reasons, and a personalised pitch with citations. In the screenshot, the sample small logistics profile scores 0.314 (low propensity) and `offer-001` ranks first at 100% match with an `Eligible` badge; lower-ranked offers show `Not eligible` with reasons.

### Prospects — `/dashboard/prospects`

![Prospects view filtered to logistics with 80 of 500 accounts, histogram and ranked table](screenshots/prospects.png)

Filter, search and sort 500 synthetic accounts. The view shows a propensity histogram for the filtered cohort, model diagnostics (AP 0.589, Brier 0.177, ROC-AUC 0.777), top drivers per account, acquisition labels for evaluation only, and CSV export of the current filtered view. The screenshot shows the logistics filter: 80 of 500 accounts, top score 0.859.

### Evaluation — `/dashboard/evaluation`

![Evaluation overview with RAGAS-style radar, six proxy cards, latency summary, limitation note and run metadata](screenshots/evaluation-overview.png)

![Evaluation ablations tab with six-configuration retrieval table, quality and latency charts and interpretation](screenshots/evaluation.png)

Four tabs: **Overview** (offline proxy radar, six metric cards, latency, limitation banner, run metadata, guardrail log), **Ablations** (table + quality/latency charts + interpretation), **Chunking** (A/B cards, comparison chart and table), and **Model & latency** (ROC-AUC, average precision, Brier, accuracy, calibration, coefficients, latency breakdown, confusion matrix). Every value comes from `backend/results/metrics.json`.

### Corpus Explorer — `/dashboard/corpus`

![Corpus explorer modal for offer-001 with metadata tags and semantic chunk list](screenshots/corpus-explorer.png)

Browse the 100 synthetic source documents with search and metadata filters. Open any document to see its metadata badges, summary, body, and both chunk views. The screenshot shows `offer-001` (Logistics Fuel Cashback Card) with its Semantic · 4 tab open: `offer-001::s0` to `s3`, each with heading and token count. Compare with Fixed · 2 to see how the baseline splitter cuts the same text.

### Mobile — 390 px

<img src="screenshots/mobile.png" alt="Mobile landing page at 390 pixels with navigation menu and hero stat tiles" width="320" />

The landing page collapses to a single column with a hamburger menu and no horizontal overflow. Dashboard tables scroll horizontally in a labelled region, and the sidebar becomes a slide-in drawer.

---

## 🚀 Quickstart

**Prerequisites:** Python 3.10+ (tested on 3.14.8) and Node.js 18+ (tested on 26.13.0). The first backend start loads the MiniLM embedder and cross-encoder; with a cold Hugging Face cache this takes about 145 s. Offline mode needs no API key.

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Optional: regenerate seeded synthetic data
python data/generate_corpus.py
python data/generate_prospects.py

# Build retrieval artifacts (FAISS + chunks) once
python -m src.build_index

# Run tests (33 tests)
python -m pytest -q

# Start the API
python -m uvicorn src.api:app --host 127.0.0.1 --port 8000
```

| URL | What it is |
|---|---|
| `http://127.0.0.1:8000` | API root |
| `http://127.0.0.1:8000/docs` | Swagger UI |
| `http://127.0.0.1:8000/api/health` | Health, model and corpus status |

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

| URL | What it is |
|---|---|
| `http://127.0.0.1:5173/` | Landing page |
| `http://127.0.0.1:5173/dashboard` | Dashboard overview (six views under `/dashboard/*`) |

Vite proxies `/api` to `http://127.0.0.1:8000`.

### 3. Docker Compose

`backend/Dockerfile` (Python 3.11 slim, Uvicorn, healthcheck), `frontend/Dockerfile` (Node 22 build → Nginx 1.27) and `frontend/nginx.conf` (SPA fallback and `/api` proxy) are included.

```bash
docker compose up --build
```

- Frontend: `http://localhost:8080` (Nginx proxies `/api` to the backend service)
- Backend: `http://localhost:8000`
- Hugging Face model cache persists in the `hf_cache` volume; the backend healthcheck has a 180 s start period for the first download.

> **Not yet verified:** Docker is not part of this local test environment, so the images and compose stack were not built or run here. The files follow the tested local commands. Run `docker compose up --build` once and record the result.

### 4. Production build

```bash
cd frontend
npm run build     # tsc --noEmit && vite build
npm run preview   # serves dist on http://127.0.0.1:4173 (no API proxy)
```

To serve the built frontend with API calls, use the Docker/Nginx setup or `npm run dev` with the backend on port 8000. Set `VITE_API_URL` at build time to point at another API origin.

### 5. Demo mode

If the backend is offline, the frontend switches to **demo mode**: an amber banner appears, every view renders from bundled data in `frontend/src/lib/demo*.json` (generated from the last evaluation run), and chat/recommendation responses carry demo labels. Start the backend and click **Retry connection** (or wait for the 45 s health poll) to return to live mode. All screenshots in this README were captured in live mode.

### 6. Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `RAG_PROVIDER` | `offline` | Generation provider: `offline`, `openai` or `gemini` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | empty, `gpt-4o-mini` | Optional OpenAI provider |
| `GOOGLE_API_KEY`, `GEMINI_MODEL` | empty, `gemini-2.0-flash` | Optional Gemini provider |
| `RAG_EMBEDDING_MODEL` | `sentence-transformers/all-MiniLM-L6-v2` | Sentence embedder |
| `RAG_RERANKER_MODEL` | `cross-encoder/ms-marco-MiniLM-L-6-v2` | Cross-encoder reranker |
| `RAG_MIN_RELEVANCE` | `0.35` | Evidence threshold with reranker |
| `RAG_FUSION_MIN_RELEVANCE` | `0.25` | Evidence threshold with score fusion fallback |
| `CORS_ORIGINS` | localhost:5173, 127.0.0.1:5173, localhost:8080 | Allowed browser origins |
| `VITE_API_URL` | empty | Build-time API origin override |
| `VITE_RIVE_LOGO_SRC` | empty | Optional `.riv` asset for the real Rive logo runtime |

See [`backend/.env.example`](backend/.env.example). The reported metrics were produced with the **offline** provider.

### 7. Reproducibility

Run everything from `backend/`:

```bash
python data/generate_corpus.py       # 100 docs → data/corpus/*.md + manifest.json
python data/generate_prospects.py    # 500 rows → data/prospects.csv
python -m src.build_index            # artifacts/{faiss,semantic_chunks.json,fixed_chunks.json,meta.json}
python -m src.evaluate               # ~158 s; rewrites results/*
python data/build_demo_data.py       # refreshes frontend/src/lib/demo*.json
python -m pytest -q                  # 33 passed
```

Seeds are fixed (evaluation 2026, prospects 7); topic generators are deterministic; model weights are pinned by name in `backend/src/config.py`. `backend/results/` is committed; `backend/artifacts/` is rebuilt and ignored.

---

## 🔌 API reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | [`/api/health`](#example-health) | Service status, model/fallback state, counts, disclaimer |
| `POST` | [`/api/query`](#example-query) | Grounded answer, citations, confidence, eligibility guidance, guardrail trace |
| `POST` | [`/api/recommend`](#example-recommend) | Ranked offers, match scores, eligibility, pitch, citations, propensity |
| `GET` | [`/api/prospects`](#example-prospects) | Filter/sort/paginate 500 synthetic prospects; `format=csv` exports |
| `GET` | [`/api/metrics`](#example-metrics) | Evaluation metrics and model diagnostics; `available: false` if not run |
| `GET` | [`/api/corpus`](#example-corpus) | Document list with facets/search; `?doc_id=…` returns full doc + both chunk views |

Error responses use `{"detail": "…"}` with standard HTTP codes (404 unknown corpus document, 422 validation error). Full request/response contracts are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#4-api-contracts).

### Example: health

```bash
curl -s http://127.0.0.1:8000/api/health
```

```json
{
  "status": "ok", "offline": true, "provider": "offline",
  "embedder": "all-MiniLM-L6-v2", "embedder_fallback": false,
  "reranker": "cross-encoder/ms-marco-MiniLM-L-6-v2", "reranker_fallback": false,
  "corpus_docs": 100, "chunks": 362, "prospects": 500,
  "metrics_available": true, "synthetic_data": true,
  "disclaimer": "Synthetic data only. Not affiliated with American Express."
}
```

### Example: query

```bash
curl -s -X POST http://127.0.0.1:8000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question":"Which offer fits a small logistics company that spends heavily on fuel?","top_k":5,"filters":{"industry":"logistics","spend_category":"fuel","company_size":"small"},"mode":"hybrid_rerank"}'
```

```json
{
  "answer": "The offer is designed for small logistics companies that spend at least $5,000 per month on fuel and want a no-fee card for fleet refuelling [offer-001]. It is most relevant when the prospect's monthly spend in fuel is a large share of total card spend [offer-001].",
  "citations": [
    {
      "doc_id": "offer-001", "chunk_id": "offer-001::s1",
      "title": "Logistics Fuel Cashback Card", "doc_type": "offer", "heading": "Who it fits",
      "snippet": "The offer is designed for small logistics companies …",
      "score": 0.9991,
      "metadata": {"industry": "logistics", "spend_category": "fuel", "company_size": "small", "offer_type": "fuel", "eligibility": "standard", "doc_type": "offer"}
    }
  ],
  "confidence": {"label": "high", "score": 0.9968, "reason": "Top evidence relevance 1.00; mean of top 3 0.99."},
  "guardrail": {"triggered": false, "reason": null, "category": null},
  "eligibility_checks": [{"doc_id": "offer-001", "status": "meets_guidance"}],
  "retrieval": {"mode": "hybrid_rerank", "candidates": 5, "reranked": true, "returned": 5, "embedder": "all-MiniLM-L6-v2", "filters": {"industry": "logistics", "spend_category": "fuel", "company_size": "small"}},
  "latency_ms": 406.66, "provider": "offline", "synthetic_data": true
}
```

(Abbreviated: the live response carries 4 citations, the full guardrail object and the disclaimer.)

### Example: recommend

```bash
curl -s -X POST http://127.0.0.1:8000/api/recommend \
  -H "Content-Type: application/json" \
  -d '{"industry":"logistics","company_size":"small","monthly_spend":{"fuel":28000,"travel":6000,"software":3000,"inventory":12000,"advertising":2000},"years_in_business":6,"current_card_usage":"competitor","digital_engagement_score":72}'
```

```json
{
  "profile_summary": "Logistics | small | $51,000 monthly spend",
  "propensity_score": 0.3143, "propensity_band": "low",
  "propensity_drivers": [{"feature": "industry: logistics", "impact": 0.79}, {"feature": "digital engagement", "impact": 0.53}, {"feature": "card usage: competitor", "impact": 0.16}],
  "recommendations": [
    {"rank": 1, "doc_id": "offer-001", "title": "Logistics Fuel Cashback Card", "match_score": 0.9973,
     "eligibility": {"status": "eligible", "reasons": ["Industry, size and spend profile match the offer guidance."]}}
  ],
  "provider": "offline", "synthetic_data": true, "latency_ms": 1083.74
}
```

(Abbreviated: the live response carries 4 ranked offers, each with fit sub-scores, reasons, pitch and citations.)

### Example: prospects, metrics, corpus

```bash
curl -s "http://127.0.0.1:8000/api/prospects?industry=logistics&limit=2"
curl -s "http://127.0.0.1:8000/api/prospects?industry=logistics&format=csv"
curl -s http://127.0.0.1:8000/api/metrics
curl -s "http://127.0.0.1:8000/api/corpus?q=fuel%20cashback&limit=2"
curl -s "http://127.0.0.1:8000/api/corpus?doc_id=offer-001"
```

| Endpoint | Example response summary |
|---|---|
| `/api/prospects?industry=logistics&limit=2` | `total: 500`, `filtered: 80`, rows with `prospect_id`, `company_name`, `propensity_score`, `propensity_band`, `top_drivers`, `acquisition`; plus `facets`, `distribution`, `model`. `format=csv` returns the filtered CSV. |
| `/api/metrics` | `available: true`, `metadata`, `overview`, `retrieval` (6 configs), `chunking`, `generation`, `latency`, `prospect_model`, `failures`, `per_question` (45 rows), `plots`. |
| `/api/corpus?q=fuel%20cashback&limit=2` | `total: 100`, `filtered: 7`, document cards with metadata and `chunk_count`; `facets` lists filter values. |
| `/api/corpus?doc_id=offer-001` | `document` (body, sections, metadata), `chunks_semantic` (4 chunks `offer-001::s0…s3`), `chunks_fixed` (2 chunks). |

---

## 🗂️ Repository structure

```text
commercial-rag-assistant/
├── docs/                        PRD, TECH_STACK, DESIGN, ARCHITECTURE
├── screenshots/                 live-mode PNGs used in this README
│   ├── landing.png              hero, counters, dashboard preview
│   ├── dashboard-overview.png   KPIs, charts, recent queries
│   ├── chat-citations.png       cited answer + opened source chunk (two live captures)
│   ├── offer-recommender.png    ranked cards, match scores, eligibility, pitch
│   ├── evaluation.png           ablation table + charts
│   ├── evaluation-overview.png  RAGAS-style proxies + radar + metadata
│   ├── prospects.png            filtered prospect table + histogram
│   ├── corpus-explorer.png      document modal + semantic chunks
│   └── mobile.png               390 px landing
├── backend/
│   ├── src/
│   │   ├── api.py               FastAPI app and six endpoints
│   │   ├── service.py           AppService: orchestrates guardrails, retrieval, generation, recommend
│   │   ├── retrieval.py         FAISS dense + BM25 sparse + RRF + cross-encoder reranker
│   │   ├── guardrails.py        scope refusal rules, evidence thresholds, citation validation
│   │   ├── generation.py        offline extractive composer + optional OpenAI/Gemini providers
│   │   ├── chunking.py          semantic and fixed chunkers
│   │   ├── embeddings.py        MiniLM embedder + deterministic hashing fallback
│   │   ├── corpus.py            document loading, facets, detail view
│   │   ├── prospects.py         propensity pipeline, scoring, drivers, filters, CSV
│   │   ├── evaluate.py          ablation, chunking, generation proxies, latency, plots
│   │   ├── build_index.py       builds FAISS + chunk artifacts
│   │   ├── schemas.py           Pydantic request/response models
│   │   └── config.py            paths, models, thresholds, env vars
│   ├── data/                    generators, corpus/*.md (100), prospects.csv (500),
│   │                            eval_questions.json (45), build_demo_data.py
│   ├── tests/                   33 pytest tests
│   ├── results/                 metrics.json, model_metrics.json, ablation/chunking/per-question CSVs,
│   │                            evaluation_report.md, plots/*.png (tracked)
│   ├── artifacts/               FAISS + chunks + model (ignored, rebuilt)
│   ├── requirements.txt
│   ├── Dockerfile / .dockerignore
│   └── .env.example
├── frontend/
│   ├── public/openpeeps/        Open Peeps SVGs (CC0)
│   ├── src/
│   │   ├── components/ui/       local React Bits / Magic UI / Motion Primitives / Aceternity-style primitives
│   │   ├── components/landing/  Navbar, Hero, DashboardPreview, MarqueeStrip, BentoFeatures,
│   │   │                        ArchitectureSection, EvaluationHighlights, HowItWorks, UseCases, CTAFooter
│   │   ├── components/dashboard/ Shell, Overview, AskAssistant, CitationChips, OfferRecommender,
│   │   │                        ProspectsView, EvaluationView, CorpusExplorer, PageHeader
│   │   ├── lib/                 api client, app context, types, demo fallback + bundled demo JSON
│   │   └── pages/               Landing, Dashboard
│   ├── Dockerfile / nginx.conf / .dockerignore
│   └── package.json
├── docker-compose.yml
├── LICENSE
├── .gitignore
└── README.md
```

---

## 🛡️ Responsible AI & guardrails

| Principle | How this project implements it |
|---|---|
| **Refuse, do not guess** | Real issuer/brand terms, personal data, approval guarantees, live market/news and prompt injection are refused before retrieval with a reason code and zero citations. Weak evidence is refused after retrieval. |
| **Every claim needs a citation** | Offline answers copy sentences from retrieved chunks and attach a validated `[doc_id]` before the period. Unsupported sentences are dropped. |
| **Guidance is not approval** | Eligibility output is labelled guidance only; pitches never promise approval; the propensity model is labelled decision support, not a credit decision. |
| **Synthetic by design** | 100 synthetic documents, 500 synthetic prospects with seeded labels, 45 synthetic questions. No real customer, account or issuer data. |
| **No implied affiliation** | The UI, API health and footer carry “Synthetic data. Not affiliated with American Express.” The brand is mentioned only as an out-of-scope example and a use-case inspiration. |
| **Auditable** | Every evaluation number traces to `backend/results/metrics.json`; every API response includes retrieval mode, filters, citations and guardrail state; per-question results are committed. |
| **Accessible and private** | No analytics, no auth, nothing stored (recommender profiles are not persisted). Keyboard focus, ARIA roles, reduced-motion support and labelled charts are built in. Browser-session recent queries live in local storage only. |

Guardrail checks on the evaluation set: refusal recall **1.000**, false refusal rate **0.000**, guardrail accuracy **1.000**. Unit tests cover scope rules, citation parsing, refusal payloads and API responses.

---

## ⚠️ Limitations & roadmap

**Limitations (current, measured or observed)**

- **RAGAS judge scores are absent.** `ragas` failed to install on Python 3.14 (`scikit-network` build failure) and no LLM judge is configured. Generation metrics are offline proxies with `mode: "offline_proxy"`, `judge_available: false`. No LLM judge score is claimed.
- **Offline answers are extractive.** They are faithful because they copy cited sentences, but read less naturally than an LLM answer (answer relevancy proxy 0.6334). Optional OpenAI/Gemini providers exist but were not used for reported numbers.
- **Sentence citation coverage is 0.9744, not 1.0.** Q39’s source text contains the literal token `[doc-id]`, so the strict pattern counts one sentence as missing; answer-level citation coverage is 1.000.
- **Retrieval results are benchmark-specific.** All six configs tie at recall@5 = 1.000 on 39 synthetic questions; semantic dense has the best MRR. The hybrid + rerank default is a design choice for filtering and longer passages.
- **Reranker latency is CPU-bound.** ~489 ms p50 retrieval, ~579 ms p50 end-to-end. GPU or ONNX runtime would change this.
- **Propensity model is modest.** ROC-AUC 0.7767, recall 0.4688 at threshold 0.50; not validated for fairness or drift.
- **Rive uses a canvas fallback.** No `.riv` asset is bundled; set `VITE_RIVE_LOGO_SRC` to use the runtime with your own asset.
- **Docker was not executed here.** Dockerfiles and compose are included but need a first `docker compose up --build` verification.
- **Frontend bundle is large.** `npm run build` passes with zero TypeScript errors but warns that the main JS chunk is about 2.47 MB (557 kB gzip), mostly Recharts plus bundled demo JSON. Code-splitting and lazy-loading the dashboard and demo bundles are planned.
- **No hosted demo.** The app runs locally without a paid API key; the screenshots and `npm run dev` are the demo.
- **Open Peeps** illustrations are CC0 by Pablo Stanley; attribution is in the footer and license notes.

**Roadmap**

- Run RAGAS with a real judge on Python 3.11/3.12 in CI and compare judge scores with the offline proxies.
- Add a larger, more varied corpus and multi-hop questions; measure retrieval on longer documents.
- Add ONNX/GPU reranking and streaming responses; expose a retrieval latency breakdown in the API trace.
- Add automated accessibility checks (axe), Playwright smoke tests and visual regression checks.
- Add a real `.riv` logo asset; add saved views for prospect filters.
- Add a model card for the propensity model, including subgroup calibration and drift monitoring.
- Add API rate limiting, request logging and a deployment guide (container platform or static frontend + managed API).
- Explore LangGraph agents for multi-step research, fine-tuned embedding/reranker models on in-domain pairs, and conformal prediction for calibrated answer confidence.

---

## 📚 References

- Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* (2020). https://arxiv.org/abs/2005.11401
- Es et al., *RAGAS: Automated Evaluation of Retrieval Augmented Generation* (2023). https://arxiv.org/abs/2309.15217
- Cormack et al., *Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods* (2009). https://doi.org/10.1145/1571941.1572114
- Reimers & Gurevych, *Sentence-BERT* and `sentence-transformers` / `all-MiniLM-L6-v2`. https://www.sbert.net/
- Nogueira & Cho, *Passage Re-ranking with BERT*; `cross-encoder/ms-marco-MiniLM-L-6-v2`. https://huggingface.co/cross-encoder/ms-marco-MiniLM-L-6-v2
- Johnson et al., *Billion-scale similarity search with GPUs* (FAISS). https://github.com/facebookresearch/faiss
- `rank-bm25` Python implementation of Okapi BM25. https://github.com/dorianbrown/rank_bm25
- FastAPI, Pydantic, LangChain text splitters, scikit-learn, Recharts, GSAP, Motion, Anime.js, React Spring, AutoAnimate, Rive docs.
- Open Peeps by Pablo Stanley (CC0). https://www.openpeeps.com
- UI pattern inspirations: React Bits, Magic UI, Motion Primitives, Aceternity UI / Aura.

---

## 👤 Author

**Srinish Hulamani** — B.E. in Electronics & Communication Engineering, KLE Institute of Technology, Hubballi · graduating July 2027 · IEEE-published author · Founder of EPIDIA.

He builds research-grade, honest AI systems and is open to **Data Science / GenAI roles**.

[![GitHub](https://img.shields.io/badge/GitHub-hulamanisrinish--cpu-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/hulamanisrinish-cpu)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-cipherbysrinish-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/cipherbysrinish)
[![Open to Data Science / GenAI roles](https://img.shields.io/badge/Open%20to-Data%20Science%20%2F%20GenAI%20roles-22C55E?style=flat-square&logo=handshake&logoColor=white)](https://www.linkedin.com/in/cipherbysrinish)

---

## 📄 License

MIT License. See [`LICENSE`](LICENSE). Open Peeps illustrations are CC0 by Pablo Stanley; attribution is included in the license file.

> **Synthetic data. Not affiliated with American Express.** All names, offers, campaigns, benefits, prospect records, labels and metrics are synthetic and for demonstration only. Any resemblance to real products or programs is coincidental. Do not use this project to make credit, eligibility or marketing decisions about real people.

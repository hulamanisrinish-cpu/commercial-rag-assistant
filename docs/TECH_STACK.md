# Tech Stack — Commercial RAG Assistant

Every choice below is tied to a concrete job in this product. Versions are the ones used to build and evaluate the project on 2026-12-30 (Windows 11, Python 3.14.8, Node 26.13). Requirements use compatible ranges so the project also installs on Python 3.10–3.13.

---

## 1. Backend

| Layer | Choice | Version used | Why this choice |
|-------|--------|--------------|-----------------|
| API framework | FastAPI | 0.170.4 | Typed request/response models, automatic OpenAPI docs, fast async server, clean dependency injection for app state |
| ASGI server | Uvicorn | 0.54.0 | Lightweight production server for FastAPI |
| Validation | Pydantic | 2.14.4 | Request/response schemas, env settings, strict output contracts shared with frontend types |
| RAG orchestration | LangChain (`langchain-core`, `langchain-text-splitters`) | 1.9.8 / 1.2.0 | `RecursiveCharacterTextSplitter` for the fixed-size baseline and `ChatPromptTemplate` for provider prompts; kept to core packages so startup stays fast |
| Embeddings | sentence-transformers `all-MiniLM-L6-v2` | 2.7.0 (model 384-d) | Strong quality/size trade-off, runs on CPU, fully offline after the first download |
| Dense index | FAISS (`faiss-cpu`) | 1.16.1 | In-process similarity search with no server; `IndexFlatIP` on normalized vectors is exact for this corpus size |
| Sparse retrieval | rank-bm25 (`BM25Okapi`) | 0.2.2 | Lexical matching for IDs, product names and rare terms; complements dense retrieval |
| Fusion | Reciprocal Rank Fusion (in-house) | — | Simple, score-scale-free fusion; `1/(60 + rank)` across dense and BM25 lists |
| Reranker | Cross-encoder `cross-encoder/ms-marco-MiniLM-L-6-v2` | via sentence-transformers | Reorders fused candidates by query–passage relevance; lazy-loaded with automatic score-fusion fallback if weights are unavailable |
| ML | scikit-learn | 1.9.1 | Leakage-safe `Pipeline` (imputer, scaler, one-hot, logistic regression) with calibrated probabilities |
| Data | pandas, NumPy | 2.3.3 / 2.5.3 | Prospect table handling, deterministic data generation, metric aggregation |
| GenAI evaluation | Offline RAGAS-style proxies (RAGAS not installed) | `ragas` 0.2+ optional, not installed | RAGAS judge metrics need an LLM judge. No judge adapter is included, and `ragas` could not be installed on the build machine (Python 3.14, `scikit-network` has no wheel). The evaluator reports `judge_available: false`, labels `mode: offline_proxy`, and computes four deterministic proxies instead |
| Plots | matplotlib | 3.11.2 | Reproducible PNG charts in `backend/results/plots/` |
| Tests | pytest, httpx | 9.2.0 / 0.29.0 | Unit tests for core logic and FastAPI `TestClient` smoke tests |
| Containers | Docker, docker-compose | Compose spec | One-command demo; model cache volume avoids repeat downloads |

### 1.1 Offline-first design

- Default provider: `RAG_PROVIDER=offline` → **extractive template composer**. It selects sentences from retrieved chunks, adds `[doc_id]` citations and never generates offer terms.
- Optional providers: `RAG_PROVIDER=gemini` (`GOOGLE_API_KEY`) or `RAG_PROVIDER=openai` (`OPENAI_API_KEY`). Calls use `httpx` with a strict JSON prompt built via LangChain `ChatPromptTemplate`. On any error the generator falls back to the offline composer and reports the fallback.
- Embedding fallback: if `all-MiniLM-L6-v2` cannot load, a deterministic hashed n-gram embedder keeps the pipeline alive. The health payload and evaluation metadata record which embedder produced the numbers, so fallback results are never passed off as MiniLM results.
- Reranker fallback: if the cross-encoder cannot load, the retriever uses weighted normalized dense+BM25 scores and marks `reranker: "fallback_fusion"`. Evaluation metadata records this.

### 1.2 Why not X?

| Alternative | Reason not chosen |
|-------------|-------------------|
| Hosted vector DB (Pinecone, Weaviate) | Needs an account and network; 100-doc corpus fits in memory |
| Full LangChain agent stack | Adds moving parts and hidden prompts; this product needs deterministic, auditable retrieval |
| Fine-tuned LLM | No training data and no budget; citations and guardrails matter more than fluency here |
| Heavy transformer for propensity | 500-row tabular data → logistic regression is interpretable, calibrated and fast |

---

## 2. Frontend

| Layer | Choice | Version used | Why |
|-------|--------|--------------|-----|
| UI runtime | React | 18.3.1 | Requested baseline; broad library compatibility |
| Build tool | Vite | 6.3.5 + `@vitejs/plugin-react` 4.5.2 | Fast dev server, small production bundle, simple proxy config |
| Language | TypeScript | 5.7.3 | Typed API contracts and zero-error builds |
| Styling | Tailwind CSS | 3.4.17 + PostCSS 8 + Autoprefixer | Utility-first control for glass surfaces and gradients; stable v3 config |
| Routing | react-router-dom | 6.30.1 | Landing `/` and dashboard `/dashboard` with nested tab routes |
| Charts | Recharts | 2.15.4 | Responsive SVG charts for evaluation, latency and propensity visuals |
| Icons | lucide-react | 0.468.0 | Consistent 1.5px stroke icon set |
| Class utilities | clsx 2.1.1, tailwind-merge 2.6.0, class-variance-authority 0.7.1 | — | Conditional classes, conflict-safe merges, typed button/badge variants |

### 2.1 Animation and UI libraries — where each is used

The brief lists several source-distributed component collections (React Bits, Magic UI, Motion Primitives, Aceternity/Aura style). Those are **copy-in component patterns**, not canonical npm packages. Their components live in `frontend/src/components/ui/` and are authored for this project; no proprietary assets or paid templates are copied.

| Library | Version | Visible use in this product |
|---------|---------|-----------------------------|
| **GSAP + ScrollTrigger** | 3.15.1 | Lenis ticker integration and ScrollTrigger refresh in `pages/Landing.tsx`; pinned 3-step “How it works” via `gsap.matchMedia` + `ScrollTrigger.create`; `GsapCounter` number counters in the hero and dashboard KPI cards |
| **Lenis** | 1.3.32 | Buttery smooth scrolling on the landing page, integrated with GSAP ScrollTrigger through `lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker`; disabled for reduced-motion users and on the dashboard (so tables and chat keep native scroll) |
| **Motion** (`motion/react`) | 12.23.26 | `AnimatePresence` route transitions, dashboard sidebar/topbar layout, card and modal springs, evaluation tab indicator, `layoutId` active nav pill, list exit animations |
| **React Bits (in-house implementations)** | source-distributed | `AuroraBackground`, `Particles` and `CursorGlow` backgrounds, `ShinyText` on the hero eyebrow, `TextReveal` / `TextEffect` headlines, `SpotlightCard` on feature/use-case cards, `MagnetButton` on the primary CTA, `DecryptText` available in `ui/Text.tsx` |
| **Anime.js** | 4.2.2 | Architecture pipeline SVG beam drawing (`strokeDashoffset` animation) and staggered pipeline-node/pill reveals in `ArchitectureSection`; hero beam and stagger in `Hero.tsx`; `AnimeCounter` metric tiles in the Evaluation overview |
| **React Spring** (`@react-spring/web`) | 10.1.2 | 3D hover/tilt and floating spring motion on the hero dashboard preview (`DashboardPreview`), `useTrail` KPI card entrances in Overview, animated match-score bars in the Offer Recommender |
| **AutoAnimate** (`@formkit/auto-animate`) | 0.11.0 | Chat message list, citation chip list, recent-query table rows, prospect table rows on filter/sort, corpus result grid and modal chunk lists, toast stack (via `useAutoAnimate`) |
| **Rive** (`@rive-app/react-canvas`) | 4.45.0 | `RiveLogo` in the navbar, footer and dashboard sidebar. No `.riv` binary ships with the repo: without `VITE_RIVE_LOGO_SRC` the component draws an animated orbital canvas fallback; setting `VITE_RIVE_LOGO_SRC` mounts the `useRive` runtime with state machine `State Machine 1` |
| **Motion Primitives (in-house implementations)** | source patterns | `TextEffect` (per-character reveal in hero), `AnimatedTabs` (evaluation tabs), `MorphingDialog` (corpus chunk drawer and citation detail), `CursorGlow` spotlight follower on the landing hero, animated tab underline |
| **Magic UI (in-house implementations)** | source patterns | `Marquee` tech strip, bento-style feature grid in `BentoFeatures`, `AnimatedBeam` architecture links, `BorderBeam` CTA card, shimmer button style via `.btn-shimmer` in `buttonVariants`, `BackgroundBeams` / `MovingBorderPanel` in the CTA, `TextReveal` section headings, `ShinyText` hero eyebrow |
| **Aceternity / Aura style (in-house)** | source patterns | `AuroraBackground` and `SpotlightCard` pointer-tracked glow, `BackgroundBeams` and `MovingBorderPanel` CTA/footer panels, `GlowingCard` and `BorderBeam` primitives in `ui/Card.tsx` |

Why so many? Each library handles a distinct motion job: GSAP for scroll timelines, Lenis for scroll feel, Motion for React state transitions, React Spring for physics interaction, Anime.js for SVG, AutoAnimate for lists. This is deliberate, not library dumping.

### 2.2 Open Peeps

Hand-drawn people illustrations come from **Open Peeps** by Pablo Stanley (CC0 1.0, https://www.openpeeps.com). Seven SVGs are bundled in `frontend/public/openpeeps/` via the `react-accessible-avatarpeeps` mirror (MIT packaging) and used on the landing use-case cards and dashboard empty states. Attribution is in the README.

---

## 3. Data and evaluation stack

| Item | Choice |
|------|--------|
| Corpus generation | `backend/data/generate_corpus.py`, seed 42, writes 100 Markdown files + `manifest.json` |
| Prospect generation | `backend/data/generate_prospects.py`, seed 7, writes 500 rows to `prospects.csv` |
| Evaluation questions | `backend/data/eval_questions.json`, 45 labelled items |
| Evaluation runner | `backend/src/evaluate.py`, writes `backend/results/*` |
| Retrieval configs | 6 configs: semantic and fixed chunking × dense, hybrid, hybrid+rerank |
| Models cached | `~/.cache/huggingface/hub` (dev), Docker volume `hf_cache` |

---

## 4. Runtime and tooling

| Tool | Version |
|------|---------|
| Python | 3.10+ (tested 3.14.8) |
| Node.js | 18+ (tested 26.13.0) |
| npm | 11.20.0 |
| Git | 2.56.2 |
| Docker | Docker Desktop with Compose v2 (optional for local dev) |

## 5. Dependency policy

- Runtime requirements are pinned to minimum compatible versions in `backend/requirements.txt`; `ragas` is documented as a commented optional install because it needs wheels that may not exist on very new Python versions.
- The frontend uses exact-ish caret versions verified together; `npm run build` is the source of truth.
- FAISS index binaries and `.venv` are ignored by git. Corpus, prospects, evaluation questions, results and model metrics are tracked for reproducibility.

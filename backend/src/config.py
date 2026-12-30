"""Central configuration for the Commercial RAG Assistant backend."""
from __future__ import annotations

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
SRC_DIR = BACKEND_DIR / "src"
DATA_DIR = BACKEND_DIR / "data"
CORPUS_DIR = DATA_DIR / "corpus"
PROSPECTS_CSV = DATA_DIR / "prospects.csv"
EVAL_QUESTIONS_PATH = DATA_DIR / "eval_questions.json"
RESULTS_DIR = BACKEND_DIR / "results"
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"
PLOTS_DIR = RESULTS_DIR / "plots"

EMBEDDING_MODEL = os.getenv("RAG_EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
EMBEDDER_NAME = "all-MiniLM-L6-v2"
RERANKER_MODEL = os.getenv("RAG_RERANKER_MODEL", "cross-encoder/ms-marco-MiniLM-L-6-v2")

# Guardrail thresholds (normalised relevance in [0, 1]).
RERANK_MIN_RELEVANCE = float(os.getenv("RAG_MIN_RELEVANCE", "0.35"))
FUSION_MIN_RELEVANCE = float(os.getenv("RAG_FUSION_MIN_RELEVANCE", "0.25"))

# Generation provider. "offline" is the default and needs no key.
PROVIDER = os.getenv("RAG_PROVIDER", "offline").lower()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080").split(",") if o.strip()]

DISCLAIMER = "Synthetic data only. Not affiliated with American Express."
SYNTHETIC_NOTICE = "All offers, prospects, labels and metrics are synthetic and for method demonstration only."

INDUSTRIES = ["logistics", "retail", "saas", "manufacturing", "healthcare", "hospitality"]
COMPANY_SIZES = ["micro", "small", "mid", "enterprise"]
SPEND_CATEGORIES = ["fuel", "travel", "software", "inventory", "advertising"]
OFFER_TYPES = ["fuel", "travel", "software", "inventory", "advertising"]
DOC_TYPES = ["offer", "benefit", "industry", "spend_category", "eligibility_rule", "campaign", "merchant_category", "guide", "policy", "glossary"]

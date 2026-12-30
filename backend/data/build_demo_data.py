"""Bundle live results and sample API responses for the frontend demo mode.

Run from backend/ after `python -m src.evaluate`:
    python data/build_demo_data.py
Outputs JSON files into frontend/src/lib/.
"""
from __future__ import annotations

import json
import math
import numbers
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from src import config  # noqa: E402
from src.service import AppService  # noqa: E402

OUT = BACKEND.parent / "frontend" / "src" / "lib"
OUT.mkdir(parents=True, exist_ok=True)

SAMPLE_QUESTIONS = {
    "fuel": "Which offer fits a small logistics company that spends heavily on fuel?",
    "benefit": "What does fuel purchase protection cover and what is the maximum per claim?",
    "campaign": "What is the primary KPI for the Fuel the Fleet Q1 campaign?",
    "rejected": "What is the current annual fee for the American Express Platinum Card?",
}
SAMPLE_FILTERS = {"fuel": {"industry": "logistics", "spend_category": "fuel", "company_size": "small"}}
SAMPLE_PROFILE = {
    "industry": "logistics", "company_size": "small",
    "monthly_spend": {"fuel": 28000, "travel": 6000, "software": 3000, "inventory": 12000, "advertising": 2000},
    "years_in_business": 6, "current_card_usage": "competitor", "digital_engagement_score": 72,
}


def sanitize(value):
    """Replace NaN/Infinity (for example pandas NaN in empty CSV cells) with JSON null."""
    if isinstance(value, dict):
        return {key: sanitize(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [sanitize(item) for item in value]
    if isinstance(value, numbers.Real) and not isinstance(value, bool):
        return value if math.isfinite(float(value)) else None
    return value


def write_json(name: str, payload) -> None:
    (OUT / name).write_text(json.dumps(sanitize(payload), allow_nan=False), encoding="utf-8")


def main() -> None:
    metrics = json.loads((config.RESULTS_DIR / "metrics.json").read_text(encoding="utf-8"))
    write_json("demoMetrics.json", metrics)

    service = AppService(prefer_model=True, load_reranker=True, export_artifacts=False)

    # Prospects: all 500 rows with scores, drivers, facets and distribution.
    prospects = service.prospects(limit=500, offset=0, sort="score", order="desc")
    write_json("demoProspects.json", prospects)

    # Corpus: all documents plus per-document semantic and fixed chunks.
    cards = service.corpus_list(limit=100)["documents"]
    details = {d["id"]: service.corpus_detail(d["id"]) for d in cards}
    facets = service.corpus_list(limit=1)["facets"]
    write_json("demoCorpus.json", {"documents": cards, "details": details, "facets": facets})

    # Sample chat responses and one recommendation produced by the real pipeline.
    chat = {}
    for key, question in SAMPLE_QUESTIONS.items():
        chat[key] = service.query(question, top_k=5, filters=SAMPLE_FILTERS.get(key), mode="hybrid_rerank")
    recommend = service.recommend(SAMPLE_PROFILE)
    write_json("demoResponses.json", {"chat": chat, "recommend": recommend, "profile": SAMPLE_PROFILE})
    print("Wrote demo bundles to", OUT)
    print("corpus docs:", len(cards), "prospect rows:", len(prospects["rows"]), "chat keys:", list(chat))


if __name__ == "__main__":
    main()

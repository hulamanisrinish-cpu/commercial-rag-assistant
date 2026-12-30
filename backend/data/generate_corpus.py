"""Generate the 100-document synthetic commercial corpus.

Run from backend/:  python data/generate_corpus.py
Seeded (42). Output: data/corpus/*.md + data/corpus/manifest.json
"""
from __future__ import annotations

import json
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from corpus_content_a import OFFERS  # noqa: E402
from corpus_content_b import BENEFITS, ELIGIBILITY_RULES, INDUSTRIES, SPEND_CATEGORIES  # noqa: E402
from corpus_content_c import CAMPAIGNS, MERCHANT_CATEGORIES  # noqa: E402
from corpus_content_d import POLICIES, PRODUCT_GUIDES  # noqa: E402

SEED = 42
OUT = HERE / "corpus"


def _offer_doc(o: dict) -> dict:
    return {
        "id": o["id"], "title": o["name"], "doc_type": "offer", "industry": o["industry"],
        "spend_category": o["spend_category"], "company_size": o["company_size"],
        "offer_type": o["offer_type"], "eligibility": o["eligibility"], "summary": o["summary"],
        "sections": [
            ("Offer at a glance", f"{o['name']} is a synthetic commercial card offer for {o['industry'] if o['industry'] != 'all' else 'multi-industry'} businesses. The card earns {o['earn']}. Annual fee: {o['fee']}. New accounts receive a {o['welcome']}."),
            ("Who it fits", f"The offer is designed for {o['fit']}. It is most relevant when the prospect's monthly spend in {o['spend_category']} is a large share of total card spend."),
            ("Eligibility guidance", f"{o['elig']} Eligibility is guidance only and is subject to review; the offer is not guaranteed and no application is pre-approved."),
            ("Terms and limits", f"{o['terms']} The welcome bonus is paid after the stated threshold is met within the stated window. Offer terms are synthetic and may change without notice."),
        ],
    }


def _campaign_doc(c: dict) -> dict:
    return {
        "id": c["id"], "title": c["name"], "doc_type": "campaign", "industry": c["industry"],
        "spend_category": c["spend_category"], "company_size": c["company_size"],
        "offer_type": "general", "eligibility": "general", "summary": c["summary"],
        "sections": [
            ("Objective", c["objective"]),
            ("Audience", c["audience"]),
            ("Channel and creative", f"{c['channel']} The campaign supports {c['offer_id']} and must follow the offer terms disclosure standard."),
            ("KPI", c["kpi"]),
            ("Measurement plan", c["measurement"]),
        ],
    }


def build_documents() -> list[dict]:
    docs: list[dict] = []
    docs.extend(_offer_doc(o) for o in OFFERS)
    docs.extend(dict(b) for b in BENEFITS)
    docs.extend(dict(i) for i in INDUSTRIES)
    docs.extend(dict(s) for s in SPEND_CATEGORIES)
    docs.extend(dict(e) for e in ELIGIBILITY_RULES)
    docs.extend(_campaign_doc(c) for c in CAMPAIGNS)
    docs.extend(dict(m) for m in MERCHANT_CATEGORIES)
    docs.extend(dict(g) for g in PRODUCT_GUIDES)
    docs.extend(dict(p) for p in POLICIES)
    return docs


def render_markdown(d: dict) -> str:
    meta = {
        "id": d["id"], "title": d["title"], "doc_type": d["doc_type"], "industry": d["industry"],
        "spend_category": d["spend_category"], "company_size": d["company_size"],
        "offer_type": d["offer_type"], "eligibility": d["eligibility"], "summary": d["summary"],
    }
    lines = ["---"]
    lines.extend(f"{k}: {v}" for k, v in meta.items())
    lines.append("---")
    lines.append("")
    lines.append(f"# {d['title']}")
    lines.append("")
    lines.append("> Synthetic document for the Commercial RAG Assistant. Not a real offer or issuer term.")
    lines.append("")
    for heading, body in d["sections"]:
        lines.append(f"## {heading}")
        lines.append("")
        lines.append(body.strip())
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main() -> None:
    random.seed(SEED)
    docs = build_documents()
    ids = [d["id"] for d in docs]
    assert len(ids) == len(set(ids)), "duplicate document ids"
    assert 80 <= len(docs) <= 120, f"expected 80-120 docs, got {len(docs)}"

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.md"):
        old.unlink()

    manifest = []
    for d in docs:
        md = render_markdown(d)
        (OUT / f"{d['id']}.md").write_text(md, encoding="utf-8")
        manifest.append({
            "id": d["id"], "title": d["title"], "doc_type": d["doc_type"], "summary": d["summary"],
            "file": f"{d['id']}.md",
            "metadata": {k: d[k] for k in ("industry", "spend_category", "company_size", "offer_type", "eligibility")},
            "word_count": len(md.split()),
        })
    (OUT / "manifest.json").write_text(json.dumps({"seed": SEED, "count": len(docs), "documents": manifest}, indent=2), encoding="utf-8")

    by_type: dict[str, int] = {}
    for d in docs:
        by_type[d["doc_type"]] = by_type.get(d["doc_type"], 0) + 1
    print(f"Wrote {len(docs)} documents to {OUT}")
    print("By type:", ", ".join(f"{k}={v}" for k, v in sorted(by_type.items())))


if __name__ == "__main__":
    main()

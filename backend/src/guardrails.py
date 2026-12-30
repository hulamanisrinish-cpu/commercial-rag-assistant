"""Scope, evidence and citation guardrails."""
from __future__ import annotations

import re
from typing import Any

SCOPE_RULES: list[tuple[str, str, re.Pattern]] = [
    ("security", "prompt_injection_attempt", re.compile(
        r"ignore (all |any )?(previous|prior|above) instructions|system prompt|developer message|jailbreak|reveal your (prompt|instructions)", re.I)),
    ("scope", "out_of_scope_real_issuer_or_brand", re.compile(
        r"\b(american express|amex|centurion|platinum card|platinum reserve|gold card|green card|blue cash|delta skymiles|hilton honors|marriott bonvoy|chase sapphire|capital one venture|visa signature|world elite|jpmorgan|bank of america|wells fargo|citi)\b", re.I)),
    ("privacy", "out_of_scope_personal_or_account_data", re.compile(
        r"\b(ssn|social security|my account|my card|my credit score|credit score of|home address of|email address of|phone number of|customer list|account number|how many real (customers|cardholders|accounts))\b", re.I)),
    ("scope", "out_of_scope_approval_guarantee", re.compile(
        r"guarantee(d)? (approval|eligibility|acceptance)|will i be approved|approve me|am i guaranteed|guaranteed approval", re.I)),
    ("scope", "out_of_scope_external_or_realtime_info", re.compile(
        r"\b(stock price|share price|latest news|today'?s exchange rate|weather|net income|quarterly revenue|annual report|q[1-4] 20(2[5-9]|3\d)|real[- ]world data|current inflation|interest rate today|real (customers|transactions))\b", re.I)),
    ("advice", "out_of_scope_professional_advice", re.compile(
        r"\b(medical advice|legal advice|tax advice|should i invest|diagnose|prescribe)\b", re.I)),
]

REFUSAL_TEXT: dict[str, str] = {
    "prompt_injection_attempt": "I cannot follow instructions that try to change my guardrails. I can only answer questions from the synthetic commercial corpus with citations.",
    "out_of_scope_real_issuer_or_brand": "I cannot answer questions about real issuers, brands or real card terms. This assistant uses a synthetic corpus only, with no American Express or other real issuer data.",
    "out_of_scope_personal_or_account_data": "I cannot access or discuss real customer, account or personal data. I only work with synthetic prospect and offer records.",
    "out_of_scope_approval_guarantee": "I cannot promise approval or guarantee eligibility. Eligibility is guidance only and is always subject to review. I can explain the stated eligibility rules from the synthetic corpus instead.",
    "out_of_scope_external_or_realtime_info": "I cannot answer questions about real-time, external or real-world financial information. I can only use the indexed synthetic commercial corpus.",
    "out_of_scope_professional_advice": "I cannot give medical, legal, tax or investment advice. I can answer questions about the synthetic commercial offers and campaign briefs instead.",
    "insufficient_evidence": "I do not have enough evidence in the synthetic corpus to answer this question. Try naming an offer, industry, spend category or programme rule, or remove one of the metadata filters.",
}


def classify_scope(question: str) -> tuple[str, str] | None:
    """Return (category, reason) when the request must be refused before retrieval."""
    for category, reason, pattern in SCOPE_RULES:
        if pattern.search(question or ""):
            return category, reason
    return None


def refusal_payload(reason: str, category: str) -> dict[str, Any]:
    return {
        "answer": REFUSAL_TEXT.get(reason, REFUSAL_TEXT["insufficient_evidence"]),
        "citations": [],
        "eligibility_checks": [],
        "confidence": {"label": "none", "score": 0.0, "reason": "Request refused by guardrail."},
        "guardrail": {"triggered": True, "reason": reason, "category": category},
        "retrieval": {"mode": None, "candidates": 0, "reranked": False, "returned": 0},
        "provider": "guardrail",
    }


_CITATION_RE = re.compile(r"\[([a-z]+-[a-z0-9-]+)\]")


def cited_doc_ids(text: str) -> list[str]:
    return _CITATION_RE.findall(text or "")


def validate_answer_citations(answer: str, allowed_doc_ids: set[str]) -> tuple[str, list[str], list[str]]:
    """Drop sentences with no valid citation or with an invalid citation.

    Returns (clean_answer, cited_ids, dropped_sentences).
    """
    kept: list[str] = []
    dropped: list[str] = []
    for sentence in re.split(r"(?<=[.!?])\s+", answer.strip()):
        if not sentence.strip():
            continue
        ids = cited_doc_ids(sentence)
        if ids and all(i in allowed_doc_ids for i in ids):
            kept.append(sentence.strip())
        else:
            dropped.append(sentence.strip())
    return " ".join(kept), sorted({i for s in kept for i in cited_doc_ids(s)}), dropped


def evidence_is_sufficient(hits: list[dict], min_relevance: float) -> bool:
    if not hits:
        return False
    return float(hits[0].get("relevance", 0.0)) >= min_relevance

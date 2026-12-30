"""Cited answer generation.

The offline composer is extractive: it chooses sentences from retrieved chunks and
appends [doc_id] citations. It cannot invent an offer term. Optional OpenAI/Gemini
providers use a strict JSON prompt and fall back to the offline composer on error.
"""
from __future__ import annotations

import json
import re
import time
from typing import Any

from . import config
from .guardrails import validate_answer_citations
from .retrieval import tokenize

_SENT_RE = re.compile(r"(?<=[.!?])\s+")


def _split_sentences(text: str) -> list[str]:
    return [s.strip() for s in _SENT_RE.split(text.strip()) if len(s.strip()) > 25]


def _body_text(chunk: dict) -> str:
    text = chunk.get("text", "")
    first, sep, rest = text.partition("\n")
    if sep and (" — " in first or first.startswith("#")):
        return rest.strip()
    return " ".join(text.split())


def _sentence_score(sentence: str, q_tokens: set[str], heading: str | None) -> float:
    s_tokens = set(tokenize(sentence))
    h_tokens = set(tokenize(heading or ""))
    overlap = len(q_tokens & s_tokens)
    heading_overlap = len(q_tokens & h_tokens)
    if not s_tokens:
        return 0.0
    return (overlap + 0.35 * heading_overlap) / (len(s_tokens) ** 0.5) + 0.15 * (1 if overlap else 0)


def format_cited_sentence(sentence: str, doc_id: str) -> str:
    """Place the citation before the final punctuation so sentence-level checks see it."""
    s = sentence.strip()
    m = re.search(r"([.!?])$", s)
    if m:
        return s[:-1].rstrip() + f" [{doc_id}]{m.group(1)}"
    return s + f" [{doc_id}]."


def select_evidence_sentences(question: str, hits: list[dict], max_docs: int = 1) -> list[tuple[str, str]]:
    """Pick cited sentences from up to max_docs distinct retrieved documents.

    The default is one document: the top-ranked source. This keeps extractive
    answers focused and prevents terms from a lower-ranked offer leaking in.
    """
    q_tokens = set(tokenize(question))
    chosen: list[tuple[str, str]] = []
    seen_docs: set[str] = set()
    for hit in hits:
        doc_id = hit["doc_id"]
        if doc_id in seen_docs:
            continue
        sentences = _split_sentences(_body_text(hit))
        if not sentences:
            sentences = [s.strip() for s in _body_text(hit).split(". ") if s.strip()]
        if not sentences:
            continue
        seen_docs.add(doc_id)
        ranked = sorted(
            enumerate(sentences),
            key=lambda item: (-_sentence_score(item[1], q_tokens, hit.get("heading")), item[0]),
        )
        take = 3 if len(seen_docs) == 1 else 1
        picked = sorted(ranked[:take], key=lambda item: item[0])
        for _, sentence in picked:
            sentence = sentence.strip()
            if not sentence.endswith((".", "!", "?")):
                sentence += "."
            chosen.append((sentence, doc_id))
        if len(seen_docs) >= max_docs:
            break
    return chosen


def offline_compose(question: str, hits: list[dict]) -> str:
    chosen = select_evidence_sentences(question, hits)
    if not chosen:
        return ""
    parts: list[str] = []
    seen: set[tuple[str, str]] = set()
    for sentence, doc_id in chosen:
        key = (sentence[:80], doc_id)
        if key in seen:
            continue
        seen.add(key)
        parts.append(format_cited_sentence(sentence, doc_id))
    return " ".join(parts)


def _build_prompt(question: str, hits: list[dict], filters: dict | None) -> tuple[str, str]:
    context = "\n\n".join(f"[{h['doc_id']}] ({h['title']})\n{_body_text(h)}" for h in hits[:5])
    system = (
        "You are a commercial offers analyst. Answer ONLY from the provided synthetic context. "
        "Every factual sentence must include [doc_id] citations (before the final period) that appear in the context. "
        "Never invent rates, fees, caps, bonuses, deadlines, issuers or approvals. "
        "If the context is insufficient, say so and cite nothing. Return JSON: {\"answer\": \"...\"}."
    )
    user = f"Filters: {json.dumps(filters or {})}\nQuestion: {question}\n\nContext:\n{context}"
    try:
        from langchain_core.prompts import ChatPromptTemplate
        prompt = ChatPromptTemplate.from_messages([("system", system), ("human", "{payload}")])
        messages = prompt.invoke({"payload": user}).to_messages()
        return str(messages[0].content), str(messages[1].content)
    except Exception:
        return system, user


def _call_openai(system: str, user: str) -> str:
    import httpx
    response = httpx.post(
        "https://api.openai.com/v1/chat/completions",
        headers={"Authorization": f"Bearer {config.OPENAI_API_KEY}", "Content-Type": "application/json"},
        json={
            "model": config.OPENAI_MODEL, "temperature": 0,
            "response_format": {"type": "json_object"},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        },
        timeout=30.0,
    )
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]


def _call_gemini(system: str, user: str) -> str:
    import httpx
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{config.GEMINI_MODEL}:generateContent"
    response = httpx.post(
        url, params={"key": config.GOOGLE_API_KEY},
        json={
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
        },
        timeout=30.0,
    )
    response.raise_for_status()
    return response.json()["candidates"][0]["content"]["parts"][0]["text"]


def provider_available(provider: str) -> bool:
    if provider == "openai":
        return bool(config.OPENAI_API_KEY)
    if provider == "gemini":
        return bool(config.GOOGLE_API_KEY)
    return False


def citations_from_hits(hits: list[dict], limit: int = 4) -> list[dict]:
    out: list[dict] = []
    seen: set[str] = set()
    for h in hits:
        if h["chunk_id"] in seen:
            continue
        seen.add(h["chunk_id"])
        snippet = " ".join(_body_text(h).split())
        out.append({
            "doc_id": h["doc_id"], "chunk_id": h["chunk_id"], "title": h["title"],
            "doc_type": h["doc_type"], "heading": h.get("heading"),
            "snippet": snippet[:340] + ("…" if len(snippet) > 340 else ""),
            "score": round(float(h["relevance"]), 4), "metadata": h["metadata"],
        })
        if len(out) >= limit:
            break
    return out


def compute_confidence(hits: list[dict]) -> dict:
    if not hits:
        return {"label": "none", "score": 0.0, "reason": "No evidence retrieved."}
    rels = [float(h["relevance"]) for h in hits[:3]]
    score = 0.65 * rels[0] + 0.35 * (sum(rels) / len(rels))
    if rels[0] >= 0.62 and score >= 0.55:
        label = "high"
    elif rels[0] >= 0.40:
        label = "medium"
    else:
        label = "low"
    return {
        "label": label, "score": round(score, 4),
        "reason": f"Top evidence relevance {rels[0]:.2f}; mean of top {len(rels)} {sum(rels) / len(rels):.2f}.",
    }


def eligibility_checks_for_hits(hits: list[dict], filters: dict | None) -> list[dict]:
    checks: list[dict] = []
    seen: set[str] = set()
    filters = {k: v for k, v in (filters or {}).items() if v not in (None, "", "all")}
    for h in hits:
        if h["doc_type"] != "offer" or h["doc_id"] in seen:
            continue
        seen.add(h["doc_id"])
        notes: list[str] = []
        for field in ("industry", "spend_category", "company_size", "offer_type"):
            wanted = filters.get(field)
            actual = h["metadata"].get(field)
            if wanted and actual not in (wanted, "all"):
                notes.append(f"{field.replace('_', ' ')}: offer is tagged '{actual}', request asks for '{wanted}'.")
        checks.append({
            "doc_id": h["doc_id"], "title": h["title"],
            "status": "meets_guidance" if not notes else "review",
            "notes": notes or ["Offer metadata matches the requested filters. Final eligibility is subject to review."],
        })
        if len(checks) >= 3:
            break
    return checks


def generate_answer(question: str, hits: list[dict], filters: dict | None = None) -> dict[str, Any]:
    """Compose a cited answer. Returns answer text, provider and fallback flag."""
    provider = config.PROVIDER
    allowed = {h["doc_id"] for h in hits}
    offline = offline_compose(question, hits)

    if provider in {"openai", "gemini"} and provider_available(provider) and offline:
        system, user = _build_prompt(question, hits, filters)
        try:
            raw = _call_openai(system, user) if provider == "openai" else _call_gemini(system, user)
            data = json.loads(raw)
            candidate = str(data.get("answer", "")).strip()
            clean, cited, _ = validate_answer_citations(candidate, allowed)
            if clean and cited:
                return {"answer": clean, "provider": provider, "provider_fallback": False}
        except Exception as exc:  # fall back silently to extractive answer, record reason
            return {"answer": offline, "provider": "offline_fallback", "provider_fallback": True, "provider_error": f"{type(exc).__name__}: {str(exc)[:160]}"}

    return {"answer": offline, "provider": "offline", "provider_fallback": False}


def now_ms(start: float) -> float:
    return round((time.perf_counter() - start) * 1000.0, 2)

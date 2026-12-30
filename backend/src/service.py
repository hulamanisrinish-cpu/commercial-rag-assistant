"""Application service wiring: corpus, retrieval, generation, recommendations, prospects."""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from . import config
from .chunking import FixedChunker, SemanticChunker
from .corpus import Document, load_corpus, metadata_matches
from .embeddings import build_embedder, cosine_similarity
from .generation import (
    _body_text, _sentence_score, _split_sentences, citations_from_hits, compute_confidence,
    eligibility_checks_for_hits, format_cited_sentence, generate_answer,
)
from .guardrails import classify_scope, evidence_is_sufficient, refusal_payload
from .prospects import (
    SPEND_COLS, SPEND_KEYS, PropensityModel, band_for, enrich_prospects, profile_to_frame,
)
from .retrieval import CrossEncoderReranker, Retriever, tokenize

SIZE_ORDER = {"micro": 0, "small": 1, "mid": 2, "enterprise": 3}
ALLOWED_SORTS = {"score": "propensity_score", "company": "company_name", "industry": "industry", "spend": "total_spend", "employees": "employees", "acquisition": "acquisition"}
DIST_BINS = [f"{i * 10}-{i * 10 + 10}%" for i in range(10)]


class AppService:
    def __init__(self, prefer_model: bool = True, load_reranker: bool = True, export_artifacts: bool = True):
        self.docs: list[Document] = load_corpus(config.CORPUS_DIR)
        self.doc_by_id: dict[str, Document] = {d.id: d for d in self.docs}

        self.semantic_chunks = SemanticChunker().chunk(self.docs)
        self.fixed_chunks = FixedChunker().chunk(self.docs)
        self.chunks_by_doc: dict[str, list] = {}
        for c in self.semantic_chunks:
            self.chunks_by_doc.setdefault(c.doc_id, []).append(c)

        self.embedder, self.embedder_fallback, self.embedder_error = build_embedder(prefer_model)
        self.reranker = CrossEncoderReranker(enabled=load_reranker)
        self.retriever = self._load_or_build_retriever(export=export_artifacts)

        self.prospects_path = config.PROSPECTS_CSV
        self._load_prospects_and_model()
        self.metrics = self._read_json(config.RESULTS_DIR / "metrics.json")
        self.build_time = datetime.now(timezone.utc).isoformat()

    # ------------------------------------------------------------------ setup
    def _load_or_build_retriever(self, export: bool) -> Retriever:
        prefix = config.ARTIFACTS_DIR / "semantic"
        meta_path = Path(str(prefix) + ".meta.json")
        embedder_name = getattr(self.embedder, "name", "unknown")
        if meta_path.exists() and Path(str(prefix) + ".faiss").exists():
            try:
                meta = json.loads(meta_path.read_text(encoding="utf-8"))
                if meta.get("embedder") == embedder_name:
                    retriever = Retriever.load(prefix, self.embedder, self.reranker)
                    retriever.reranker = self.reranker
                    return retriever
            except Exception as exc:  # rebuild on any artifact mismatch
                print(f"[service] could not load retrieval artifacts: {exc}")
        retriever = Retriever(
            self.semantic_chunks, self.embedder, dense=True, sparse=True, rerank=True,
            reranker=self.reranker, candidate_k=20, fused_k=12,
        )
        if export:
            try:
                retriever.export(prefix)
            except Exception as exc:  # pragma: no cover
                print(f"[service] could not export retrieval artifacts: {exc}")
        return retriever

    def _load_prospects_and_model(self) -> None:
        df = pd.read_csv(self.prospects_path)
        df = enrich_prospects(df)
        model_path = config.ARTIFACTS_DIR / "propensity_model.pkl"
        if model_path.exists():
            try:
                self.propensity_model = PropensityModel.load(model_path)
            except Exception:
                self.propensity_model = PropensityModel().fit(df)
        else:
            self.propensity_model = PropensityModel().fit(df)
            try:
                self.propensity_model.save(model_path)
            except Exception as exc:  # pragma: no cover
                print(f"[service] could not save propensity model: {exc}")
        scores = self.propensity_model.predict_proba(df)
        df["propensity_score"] = np.round(scores, 4)
        df["propensity_band"] = [band_for(float(s)) for s in scores]
        self.prospects_df = df

    @staticmethod
    def _read_json(path: Path) -> dict | None:
        if not path.exists():
            return None
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return None

    # ------------------------------------------------------------------ health
    def health(self) -> dict:
        return {
            "status": "ok",
            "offline": config.PROVIDER == "offline",
            "provider": config.PROVIDER,
            "embedder": getattr(self.embedder, "name", "unknown"),
            "embedder_fallback": bool(self.embedder_fallback),
            "reranker": self.reranker.model_name if self.reranker.available else "fallback_fusion",
            "reranker_fallback": not bool(self.reranker.available),
            "corpus_docs": len(self.docs),
            "chunks": len(self.semantic_chunks),
            "prospects": int(len(self.prospects_df)),
            "metrics_available": self.metrics is not None,
            "synthetic_data": True,
            "disclaimer": config.DISCLAIMER,
            "build_time": self.build_time,
        }

    # ------------------------------------------------------------------ query
    @staticmethod
    def _clean_filters(filters: dict | None) -> dict[str, str]:
        if not filters:
            return {}
        return {k: v for k, v in filters.items() if v not in (None, "", "all")}

    def query(self, question: str, top_k: int = 5, filters: dict | None = None, mode: str = "hybrid_rerank", debug: bool = False) -> dict:
        start = time.perf_counter()
        clean = self._clean_filters(filters)

        def finish(payload: dict) -> dict:
            payload["latency_ms"] = round((time.perf_counter() - start) * 1000.0, 2)
            payload.setdefault("synthetic_data", True)
            payload.setdefault("disclaimer", config.DISCLAIMER)
            payload.setdefault("provider", config.PROVIDER)
            payload.setdefault("provider_fallback", False)
            return payload

        scope = classify_scope(question)
        if scope:
            category, reason = scope
            payload = refusal_payload(reason, category)
            payload["retrieval"] = {"mode": mode, "candidates": 0, "reranked": False, "returned": 0, "embedder": getattr(self.embedder, "name", "unknown"), "filters": clean}
            payload["provider"] = "guardrail"
            if debug:
                payload["_retrieved"] = []
            return finish(payload)

        hits = self.retriever.retrieve(question, filters=clean, top_k=top_k, mode=mode)
        reranked = bool(hits and hits[0].get("reranked"))
        min_rel = config.RERANK_MIN_RELEVANCE if reranked else config.FUSION_MIN_RELEVANCE
        retrieval_info = {
            "mode": mode, "candidates": len(hits), "reranked": reranked,
            "returned": len(hits), "embedder": getattr(self.embedder, "name", "unknown"), "filters": clean,
        }
        if not evidence_is_sufficient(hits, min_rel):
            payload = refusal_payload("insufficient_evidence", "evidence")
            payload["retrieval"] = {**retrieval_info, "returned": 0}
            if debug:
                payload["_retrieved"] = hits
            return finish(payload)

        generated = generate_answer(question, hits, clean)
        if not generated.get("answer"):
            payload = refusal_payload("insufficient_evidence", "evidence")
            payload["retrieval"] = {**retrieval_info, "returned": 0}
            if debug:
                payload["_retrieved"] = hits
            return finish(payload)

        payload = {
            "answer": generated["answer"],
            "citations": citations_from_hits(hits, limit=4),
            "eligibility_checks": eligibility_checks_for_hits(hits, clean),
            "confidence": compute_confidence(hits),
            "guardrail": {"triggered": False, "reason": None, "category": None},
            "retrieval": retrieval_info,
            "provider": generated["provider"],
            "provider_fallback": generated.get("provider_fallback", False),
        }
        if generated.get("provider_error"):
            payload["provider_error"] = generated["provider_error"]
        if debug:
            payload["_retrieved"] = hits
        return finish(payload)

    # ------------------------------------------------------------------ recommendations
    def _doc_sentences(self, query: str, doc_id: str) -> list[str]:
        chunks = self.chunks_by_doc.get(doc_id, [])
        q_tokens = set(tokenize(query))
        candidates: list[tuple[int, int, float, str]] = []
        for ci, chunk in enumerate(chunks):
            for si, sentence in enumerate(_split_sentences(_body_text({"text": chunk.text, "heading": chunk.heading}))):
                score = _sentence_score(sentence, q_tokens, chunk.heading)
                candidates.append((ci, si, score, sentence))
        if not candidates:
            return []
        best = sorted(candidates, key=lambda x: (-x[2], x[0], x[1]))[:2]
        best = sorted(best, key=lambda x: (x[0], x[1]))
        out: list[str] = []
        for _, _, _, sentence in best:
            sentence = sentence.strip()
            if not sentence.endswith((".", "!", "?")):
                sentence += "."
            if sentence not in out:
                out.append(sentence)
        return out

    def recommend(self, profile: dict) -> dict:
        start = time.perf_counter()
        spend = {k: float((profile.get("monthly_spend") or {}).get(k, 0) or 0) for k in SPEND_KEYS}
        total = sum(spend.values())
        shares = {k: (v / total if total else 0.0) for k, v in spend.items()}
        top_keys = sorted(SPEND_KEYS, key=lambda k: -spend[k])
        industry = profile["industry"]
        size = profile["company_size"]
        usage = profile.get("current_card_usage", "competitor")
        years = int(profile.get("years_in_business", 0) or 0)

        query = (
            f"{industry} {size} company with monthly spend on {top_keys[0]} ${spend[top_keys[0]]:,.0f}"
            f" and {top_keys[1]} ${spend[top_keys[1]]:,.0f}; current card usage {usage}; "
            f"{years} years in business. Best commercial card offer with cashback, caps and eligibility."
        )
        hits = self.retriever.retrieve(query, filters=None, top_k=24, mode="hybrid_rerank")
        rel_by_doc: dict[str, float] = {}
        for h in hits:
            rel_by_doc[h["doc_id"]] = max(rel_by_doc.get(h["doc_id"], 0.0), float(h["relevance"]))
        qvec = self.embedder.encode([query])[0]

        candidates: list[dict] = []
        for doc in self.docs:
            if doc.doc_type != "offer":
                continue
            md = doc.metadata
            cat = md["spend_category"]
            share = shares.get(cat, 0.0)
            spend_fit = min(1.0, share / 0.5) if cat in shares else min(1.0, shares[top_keys[0]] / 0.5)
            industry_fit = 1.0 if md["industry"] == industry else (0.5 if md["industry"] == "all" else 0.12)
            if md["company_size"] == "all":
                size_fit = 0.65
            else:
                dist = abs(SIZE_ORDER.get(md["company_size"], 1) - SIZE_ORDER.get(size, 1))
                size_fit = 1.0 if dist == 0 else (0.55 if dist == 1 else 0.15)
            relevance = rel_by_doc.get(doc.id)
            if relevance is None:
                dvec = self.embedder.encode([f"{doc.title}. {doc.summary}"])[0]
                relevance = float(np.clip((cosine_similarity(qvec, dvec) - 0.10) / 0.55, 0.0, 1.0))
            raw_match = 0.40 * spend_fit + 0.25 * industry_fit + 0.15 * size_fit + 0.20 * relevance

            hard_fail: list[str] = []
            review: list[str] = []
            if md["industry"] != "all" and md["industry"] != industry:
                hard_fail.append(f"Offer targets {md['industry']} businesses, not {industry}.")
            if md["company_size"] != "all" and md["company_size"] != size:
                hard_fail.append(f"Offer targets {md['company_size']} companies; profile is {size}.")
            if years < 1:
                review.append("At least 12 months of trading history is usually expected.")
            if cat in spend and spend[cat] < 1000:
                review.append(f"Monthly {cat} spend (${spend[cat]:,.0f}) is below the typical $1,000 guidance threshold.")
            if md["eligibility"] == "relationship" and usage not in ("own_partial", "own_primary") and years < 5:
                review.append("Relationship eligibility: confirm an existing issuer relationship or equivalent tenure before outreach.")
            status = "not_eligible" if hard_fail else ("review" if review else "eligible")
            reasons = hard_fail + review or ["Industry, size and spend profile match the offer guidance."]
            penalty = 1.0 if status == "eligible" else (0.86 if status == "review" else 0.60)
            match_score = float(np.clip(raw_match * penalty, 0.0, 1.0))
            candidates.append({
                "doc": doc, "match_score": match_score, "spend_fit": spend_fit, "industry_fit": industry_fit,
                "size_fit": size_fit, "relevance": relevance, "status": status, "reasons": reasons, "cat": cat,
            })

        candidates.sort(key=lambda c: (-c["match_score"], -c["spend_fit"], c["doc"].id))
        top = candidates[:4]
        recommendations: list[dict] = []
        for rank, c in enumerate(top, start=1):
            doc: Document = c["doc"]
            cat = c["cat"]
            sentences = self._doc_sentences(query, doc.id)
            evidence = " ".join(format_cited_sentence(s, doc.id) for s in sentences)
            intro = (
                f"For a {size} {industry} business with about ${spend.get(cat, 0):,.0f} in monthly {cat} spend, "
                f"the {doc.title} is a strong fit."
            )
            closing = " Synthetic example for analyst review; eligibility is guidance only and is subject to review."
            pitch = f"{intro} {evidence}{closing}".strip()
            cited_chunks = self.chunks_by_doc.get(doc.id, [])[:2]
            citations = [{
                "doc_id": doc.id, "chunk_id": ch.chunk_id, "title": doc.title, "doc_type": doc.doc_type,
                "heading": ch.heading, "snippet": " ".join(_body_text({"text": ch.text, "heading": ch.heading}).split())[:300],
                "score": round(float(c["match_score"]), 4), "metadata": ch.metadata,
            } for ch in cited_chunks]
            recommendations.append({
                "rank": rank, "doc_id": doc.id, "title": doc.title, "offer_type": doc.metadata["offer_type"],
                "summary": doc.summary, "match_score": round(float(c["match_score"]), 4),
                "spend_fit": round(float(c["spend_fit"]), 4), "industry_fit": round(float(c["industry_fit"]), 4),
                "size_fit": round(float(c["size_fit"]), 4), "retrieval_relevance": round(float(c["relevance"]), 4),
                "eligibility": {"status": c["status"], "reasons": c["reasons"]},
                "pitch": pitch, "citations": citations,
            })

        frame = profile_to_frame(profile)
        propensity = float(self.propensity_model.predict_proba(frame)[0])
        drivers = self.propensity_model.explain(frame, top_n=3)
        result = {
            "profile_summary": f"{industry.title()} | {size} | ${total:,.0f} monthly spend",
            "propensity_score": round(propensity, 4),
            "propensity_band": band_for(propensity),
            "propensity_drivers": drivers,
            "recommendations": recommendations,
            "provider": config.PROVIDER,
            "synthetic_data": True,
            "latency_ms": round((time.perf_counter() - start) * 1000.0, 2),
        }
        return result

    # ------------------------------------------------------------------ prospects
    def _prospect_row(self, row: pd.Series) -> dict:
        return {
            "prospect_id": row["prospect_id"], "company_name": row["company_name"], "industry": row["industry"],
            "company_size": row["company_size"], "employees": int(row["employees"]),
            "annual_revenue_musd": round(float(row["annual_revenue_musd"]), 2),
            "years_in_business": int(row["years_in_business"]),
            "monthly_spend_total": int(row["total_spend"]),
            "monthly_spend": {k: int(row[col]) for k, col in zip(SPEND_KEYS, SPEND_COLS)},
            "current_card_usage": row["current_card_usage"],
            "digital_engagement_score": int(row["digital_engagement_score"]),
            "active_campaign": row.get("active_campaign", "None"),
            "acquisition": int(row["acquisition"]),
            "propensity_score": round(float(row["propensity_score"]), 4),
            "propensity_band": row["propensity_band"],
            "top_drivers": self.propensity_model.explain(self.prospects_df.loc[[row.name]], top_n=3),
        }

    def _filtered_prospects(self, industry=None, company_size=None, min_score=0.0, search=None) -> pd.DataFrame:
        data = self.prospects_df
        mask = pd.Series(True, index=data.index)
        if industry and industry != "all":
            mask &= data["industry"] == industry
        if company_size and company_size != "all":
            mask &= data["company_size"] == company_size
        if min_score and min_score > 0:
            mask &= data["propensity_score"] >= float(min_score)
        if search:
            q = str(search).strip().lower()
            if q:
                hay = (data["company_name"].str.lower() + " " + data["prospect_id"].str.lower() + " " + data["industry"].str.lower())
                mask &= hay.str.contains(q, regex=False)
        return data[mask]

    def prospects(self, industry=None, company_size=None, min_score=0.0, search=None, sort="score", order="desc", limit=25, offset=0, export_csv=False) -> dict | str:
        data = self.prospects_df
        subset = self._filtered_prospects(industry, company_size, min_score, search)
        sort_col = ALLOWED_SORTS.get(sort, "propensity_score")
        ascending = str(order).lower() == "asc"
        ordered = subset.sort_values(by=[sort_col, "prospect_id"], ascending=[ascending, True], kind="mergesort")

        if export_csv:
            rows = [self._prospect_row(r) for _, r in ordered.iterrows()]
            import csv
            import io
            buf = io.StringIO()
            cols = ["prospect_id", "company_name", "industry", "company_size", "employees", "annual_revenue_musd", "years_in_business", "monthly_spend_total", "current_card_usage", "digital_engagement_score", "acquisition", "propensity_score", "propensity_band"]
            writer = csv.DictWriter(buf, fieldnames=cols, extrasaction="ignore")
            writer.writeheader()
            for r in rows:
                writer.writerow(r)
            return buf.getvalue()

        counts, _ = np.histogram(subset["propensity_score"].to_numpy(), bins=np.linspace(0.0, 1.0, 11))
        distribution = [{"band": band, "count": int(c)} for band, c in zip(DIST_BINS, counts)]
        page = ordered.iloc[offset: offset + limit]
        rows = [self._prospect_row(r) for _, r in page.iterrows()]

        model_metrics = self._read_json(config.RESULTS_DIR / "model_metrics.json") or {}
        model_summary = {k: model_metrics.get(k) for k in ("roc_auc", "average_precision", "brier", "accuracy", "precision", "recall", "f1", "train_rows", "test_rows") if k in model_metrics}
        return {
            "total": int(len(data)), "filtered": int(len(subset)), "limit": int(limit), "offset": int(offset),
            "rows": rows,
            "facets": {
                "industries": sorted(data["industry"].unique().tolist()),
                "company_sizes": [s for s in ["micro", "small", "mid", "enterprise"] if s in set(data["company_size"])],
            },
            "distribution": distribution,
            "model": model_summary,
        }

    # ------------------------------------------------------------------ corpus
    def corpus_list(self, q=None, doc_type=None, industry=None, spend_category=None, company_size=None, offer_type=None, limit=24, offset=0) -> dict:
        filters = {"industry": industry, "spend_category": spend_category, "company_size": company_size, "offer_type": offer_type}
        filtered: list[Document] = []
        needle = (q or "").strip().lower()
        for doc in self.docs:
            if doc_type and doc.doc_type != doc_type:
                continue
            if not metadata_matches(doc.metadata, filters, allow_all=False):
                continue
            if needle and needle not in (doc.title + " " + doc.summary + " " + doc.body).lower():
                continue
            filtered.append(doc)
        page = filtered[offset: offset + limit]
        docs_out = []
        for d in page:
            card = d.to_card()
            card["chunk_count"] = len(self.chunks_by_doc.get(d.id, []))
            card["chunks"] = []
            docs_out.append(card)
        def values(key: str) -> list[str]:
            return sorted({d.metadata[key] for d in self.docs if d.metadata[key] not in ("all", "general")})
        return {
            "total": len(self.docs), "filtered": len(filtered), "limit": limit, "offset": offset,
            "facets": {
                "doc_types": sorted({d.doc_type for d in self.docs}),
                "industries": values("industry"), "spend_categories": values("spend_category"),
                "offer_types": values("offer_type"), "company_sizes": values("company_size"),
            },
            "documents": docs_out,
        }

    def corpus_detail(self, doc_id: str) -> dict | None:
        doc = self.doc_by_id.get(doc_id)
        if doc is None:
            return None
        fixed_by_doc: dict[str, list] = {}
        for c in self.fixed_chunks:
            fixed_by_doc.setdefault(c.doc_id, []).append(c)
        return {
            "document": {
                "id": doc.id, "title": doc.title, "doc_type": doc.doc_type, "metadata": doc.metadata,
                "summary": doc.summary, "body": doc.body, "word_count": doc.word_count,
                "sections": [{"heading": h, "body": b} for h, b in doc.sections],
            },
            "chunks_semantic": [{"chunk_id": c.chunk_id, "heading": c.heading, "text": c.text, "tokens": c.tokens} for c in self.chunks_by_doc.get(doc_id, [])],
            "chunks_fixed": [{"chunk_id": c.chunk_id, "heading": c.heading, "text": c.text, "tokens": c.tokens} for c in fixed_by_doc.get(doc_id, [])],
        }

    # ------------------------------------------------------------------ metrics
    def get_metrics(self) -> dict:
        if self.metrics is None:
            return {"available": False, "message": "No evaluation results yet. Run: python -m src.evaluate", "model_metrics": self._read_json(config.RESULTS_DIR / "model_metrics.json")}
        return {**self.metrics, "available": True}

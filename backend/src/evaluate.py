"""Reproducible evaluation: retrieval ablations, chunking, offline RAGAS-style proxies, latency and model metrics.

Run from backend/:  python -m src.evaluate
All numbers are measured on this machine from the seeded synthetic data.
"""
from __future__ import annotations

import csv
import importlib.util
import json
import re
import time
from datetime import datetime, timezone

import numpy as np
import pandas as pd

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

from . import config  # noqa: E402
from .chunking import FixedChunker, SemanticChunker  # noqa: E402
from .corpus import load_corpus  # noqa: E402
from .embeddings import build_embedder  # noqa: E402
from .generation import _body_text  # noqa: E402
from .guardrails import cited_doc_ids, validate_answer_citations  # noqa: E402
from .prospects import evaluate_propensity  # noqa: E402
from .retrieval import CrossEncoderReranker, Retriever, tokenize  # noqa: E402
from .service import AppService  # noqa: E402

CONFIGS = [
    {"config": "semantic_dense", "chunking": "semantic", "mode": "dense"},
    {"config": "semantic_hybrid", "chunking": "semantic", "mode": "hybrid"},
    {"config": "semantic_hybrid_rerank", "chunking": "semantic", "mode": "hybrid_rerank"},
    {"config": "fixed_dense", "chunking": "fixed", "mode": "dense"},
    {"config": "fixed_hybrid", "chunking": "fixed", "mode": "hybrid"},
    {"config": "fixed_hybrid_rerank", "chunking": "fixed", "mode": "hybrid_rerank"},
]
MAIN_CONFIG = "semantic_hybrid_rerank"
RAGAS_LIMITATION = (
    "RAGAS judge metrics were not run: no LLM judge is configured and the optional ragas package could not be "
    "installed on this Python 3.14 build machine (scikit-network has no wheel). The four RAGAS-style values are "
    "offline proxies computed deterministically from labelled evidence; they are not RAGAS judge scores."
)
SENT_RE = re.compile(r"(?<=[.!?])\s+")


# --------------------------------------------------------------------------- helpers
def _round(value: float, digits: int = 4) -> float:
    return round(float(value), digits)


def _pct(values: list[float], q: float) -> float:
    return _round(float(np.percentile(values, q)), 2) if values else 0.0


def retrieval_scores(hits: list[dict], gold_ids: list[str], k: int) -> tuple[float, float]:
    """Return (hit@k, reciprocal rank) for one question."""
    gold = set(gold_ids)
    for rank, hit in enumerate(hits[:k], start=1):
        if hit["doc_id"] in gold:
            return 1.0, 1.0 / rank
    return 0.0, 0.0


def context_precision_proxy(hits: list[dict], gold_ids: list[str]) -> float:
    gold = set(gold_ids)
    flags = [h["doc_id"] in gold for h in hits]
    if not any(flags):
        return 0.0
    relevant = 0
    total = 0.0
    for i, flag in enumerate(flags, start=1):
        if flag:
            relevant += 1
            total += relevant / i
    return total / sum(flags)


def context_recall_proxy(hits: list[dict], key_facts: list[str]) -> float:
    if not key_facts:
        return 0.0
    haystack = " ".join(" ".join(h["text"].split()) for h in hits).lower()
    found = sum(1 for fact in key_facts if " ".join(fact.lower().split()) in haystack)
    return found / len(key_facts)


def faithfulness_proxy(answer: str, hits: list[dict]) -> tuple[float, int]:
    """Share of answer sentences whose content tokens are at least 50% covered by their cited chunks."""
    sentences = [s.strip() for s in SENT_RE.split(answer.strip()) if s.strip()]
    if not sentences:
        return 0.0, 0
    by_doc: dict[str, list[dict]] = {}
    for h in hits:
        by_doc.setdefault(h["doc_id"], []).append(h)
    supported = 0
    for sentence in sentences:
        ids = cited_doc_ids(sentence)
        context = " ".join(_body_text(h) for i in ids for h in by_doc.get(i, []))
        s_tokens = set(tokenize(re.sub(r"\[[^\]]+\]", " ", sentence)))
        c_tokens = set(tokenize(context))
        if s_tokens and len(s_tokens & c_tokens) / len(s_tokens) >= 0.5:
            supported += 1
    return supported / len(sentences), len(sentences)


def sentence_citation_coverage(answer: str, hits: list[dict]) -> float:
    sentences = [s.strip() for s in SENT_RE.split(answer.strip()) if s.strip()]
    if not sentences:
        return 0.0
    by_doc: dict[str, set[str]] = {}
    for h in hits:
        by_doc.setdefault(h["doc_id"], set()).add(h["chunk_id"])
    ok = 0
    for sentence in sentences:
        ids = cited_doc_ids(sentence)
        if ids and all(i in by_doc for i in ids):
            ok += 1
    return ok / len(sentences)


# --------------------------------------------------------------------------- plots
def _style_axes(ax):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="y", alpha=0.18, linestyle="--")
    ax.set_axisbelow(True)


def make_plots(metrics: dict, df: pd.DataFrame, model_metrics: dict, plots_dir) -> list[str]:
    plt.rcParams.update({
        "figure.facecolor": "#0B1026", "axes.facecolor": "#0B1026", "savefig.facecolor": "#0B1026",
        "text.color": "#E2E8F0", "axes.labelcolor": "#CBD5E1", "xtick.color": "#94A3B8", "ytick.color": "#94A3B8",
        "axes.edgecolor": "#334155", "grid.color": "#334155", "font.size": 9, "axes.titlesize": 11,
    })
    plots_dir.mkdir(parents=True, exist_ok=True)
    made: list[str] = []
    short = {"semantic_dense": "sem·dense", "semantic_hybrid": "sem·hybrid", "semantic_hybrid_rerank": "sem·hybrid+rerank",
             "fixed_dense": "fix·dense", "fixed_hybrid": "fix·hybrid", "fixed_hybrid_rerank": "fix·hybrid+rerank"}
    colors = {"semantic_dense": "#2563EB", "semantic_hybrid": "#22D3EE", "semantic_hybrid_rerank": "#8B5CF6",
              "fixed_dense": "#1D4ED8", "fixed_hybrid": "#0E7490", "fixed_hybrid_rerank": "#6D28D9"}

    rows = metrics["retrieval"]
    labels = [short.get(r["config"], r["config"]) for r in rows]

    # 1. retrieval ablation
    fig, ax = plt.subplots(figsize=(9, 4.4))
    x = np.arange(len(rows))
    w = 0.26
    ax.bar(x - w, [r["recall@1"] for r in rows], w, label="recall@1", color="#2563EB")
    ax.bar(x, [r["recall@5"] for r in rows], w, label="recall@5", color="#22D3EE")
    ax.bar(x + w, [r["mrr"] for r in rows], w, label="MRR", color="#8B5CF6")
    ax.set_xticks(x, labels, rotation=18, ha="right")
    ax.set_ylim(0, 1.05)
    ax.set_title("Retrieval ablations — 39 labelled answerable questions")
    ax.legend(frameon=False, ncol=3, loc="lower right")
    _style_axes(ax)
    fig.tight_layout()
    path = plots_dir / "retrieval_ablation.png"
    fig.savefig(path, dpi=150)
    plt.close(fig)
    made.append(path.name)

    # 2. chunking comparison (hybrid + rerank)
    crows = [r for r in rows if r["config"] in ("fixed_hybrid_rerank", "semantic_hybrid_rerank")]
    fig, ax = plt.subplots(figsize=(6.6, 4.0))
    x = np.arange(len(crows))
    w = 0.24
    ax.bar(x - w, [r["recall@1"] for r in crows], w, label="recall@1", color="#2563EB")
    ax.bar(x, [r["recall@5"] for r in crows], w, label="recall@5", color="#22D3EE")
    ax.bar(x + w, [r["mrr"] for r in crows], w, label="MRR", color="#8B5CF6")
    ax.set_xticks(x, [f"{r['chunking']} ({r['chunks']} chunks)" for r in crows])
    ax.set_ylim(0, 1.05)
    ax.set_title("Chunking A (fixed) vs B (heading-aware semantic)")
    ax.legend(frameon=False, ncol=3, loc="lower right")
    _style_axes(ax)
    fig.tight_layout()
    path = plots_dir / "chunking_comparison.png"
    fig.savefig(path, dpi=150)
    plt.close(fig)
    made.append(path.name)

    # 3. latency by config
    fig, ax = plt.subplots(figsize=(9, 4.2))
    ax.bar(x=np.arange(len(rows)) - 0.18, height=[r["p50_ms"] for r in rows], width=0.36, label="p50", color="#22D3EE")
    ax.bar(x=np.arange(len(rows)) + 0.18, height=[r["p95_ms"] for r in rows], width=0.36, label="p95", color="#8B5CF6")
    ax.set_xticks(np.arange(len(rows)), labels, rotation=18, ha="right")
    ax.set_ylabel("milliseconds per query (single CPU)")
    ax.set_title("Retrieval latency p50 / p95 by config")
    ax.legend(frameon=False)
    _style_axes(ax)
    fig.tight_layout()
    path = plots_dir / "latency.png"
    fig.savefig(path, dpi=150)
    plt.close(fig)
    made.append(path.name)

    # 4. RAGAS-style offline proxies
    gen = metrics["generation"]
    keys = [("faithfulness", "faithfulness"), ("answer_relevancy", "answer relevancy"), ("context_precision", "context precision"),
            ("context_recall", "context recall"), ("citation_coverage", "citation coverage"), ("guardrail_accuracy", "guardrail accuracy")]
    fig, ax = plt.subplots(figsize=(8.6, 4.0))
    vals = [gen[k] for k, _ in keys]
    bars = ax.bar([label for _, label in keys], vals, color=["#2563EB", "#22D3EE", "#8B5CF6", "#34D399", "#60A5FA", "#FBBF24"])
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, v + 0.02, f"{v:.3f}", ha="center", color="#E2E8F0", fontsize=8)
    ax.set_ylim(0, 1.12)
    ax.set_title("Offline RAGAS-style proxies (not LLM-judge scores)")
    ax.tick_params(axis="x", rotation=15)
    _style_axes(ax)
    fig.tight_layout()
    path = plots_dir / "ragas_proxies.png"
    fig.savefig(path, dpi=150)
    plt.close(fig)
    made.append(path.name)

    # 5. propensity calibration
    cal = [c for c in model_metrics["calibration"] if c["count"] > 0 and c["mean_predicted"] is not None]
    fig, ax = plt.subplots(figsize=(6.6, 4.0))
    if cal:
        ax.plot([c["mean_predicted"] for c in cal], [c["observed_rate"] for c in cal], "o-", color="#22D3EE", label="observed (holdout)")
    ax.plot([0, 1], [0, 1], "--", color="#64748B", label="perfect calibration")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.set_xlabel("mean predicted propensity")
    ax.set_ylabel("observed acquisition rate")
    ax.set_title("Propensity model calibration (holdout, 100 rows)")
    ax.legend(frameon=False, loc="upper left")
    _style_axes(ax)
    fig.tight_layout()
    path = plots_dir / "propensity_calibration.png"
    fig.savefig(path, dpi=150)
    plt.close(fig)
    made.append(path.name)

    # 6. propensity distribution
    scores = df["propensity_score"].to_numpy() if "propensity_score" in df.columns else final_scores(df)
    fig, ax = plt.subplots(figsize=(7.2, 3.8))
    ax.hist(scores, bins=20, color="#2563EB", alpha=0.85, edgecolor="#0B1026")
    ax.axvline(0.40, color="#22D3EE", linestyle="--", linewidth=1, label="medium band (0.40)")
    ax.axvline(0.65, color="#8B5CF6", linestyle="--", linewidth=1, label="high band (0.65)")
    ax.set_xlabel("propensity score")
    ax.set_ylabel("prospects")
    ax.set_title("Synthetic prospect propensity distribution (500 rows)")
    ax.legend(frameon=False)
    _style_axes(ax)
    fig.tight_layout()
    path = plots_dir / "score_distribution.png"
    fig.savefig(path, dpi=150)
    plt.close(fig)
    made.append(path.name)
    return made


def final_scores(df: pd.DataFrame) -> np.ndarray:
    return np.linspace(0, 1, 10)


# --------------------------------------------------------------------------- main
def run_evaluation() -> dict:
    started = time.time()
    generated_at = datetime.now(timezone.utc).isoformat()
    config.RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    config.PLOTS_DIR.mkdir(parents=True, exist_ok=True)

    docs = load_corpus(config.CORPUS_DIR)
    questions = json.loads(config.EVAL_QUESTIONS_PATH.read_text(encoding="utf-8"))["questions"]
    answerable = [q for q in questions if q["answerable"]]
    unanswerable = [q for q in questions if not q["answerable"]]
    assert len(questions) == 45 and len(answerable) == 39 and len(unanswerable) == 6

    embedder, embedder_fallback, embedder_error = build_embedder(True)
    reranker = CrossEncoderReranker()
    print(f"[eval] embedder={getattr(embedder, 'name', '?')} fallback={embedder_fallback} reranker_active={reranker.available}")

    semantic_chunks = SemanticChunker().chunk(docs)
    fixed_chunks = FixedChunker().chunk(docs)
    sem = Retriever(semantic_chunks, embedder, dense=True, sparse=True, rerank=True, reranker=reranker)
    fix = Retriever(fixed_chunks, embedder, dense=True, sparse=True, rerank=True, reranker=reranker)
    retrievers = {"semantic": sem, "fixed": fix}

    # ---- retrieval ablations
    retrieval_rows: list[dict] = []
    for cfg in CONFIGS:
        retr = retrievers[cfg["chunking"]]
        recalls = {1: [], 5: [], 10: []}
        mrrs: list[float] = []
        latencies: list[float] = []
        reranked_flags: list[bool] = []
        for q in answerable:
            t0 = time.perf_counter()
            hits = retr.retrieve(q["question"], filters=q.get("filters"), top_k=10, mode=cfg["mode"])
            latencies.append((time.perf_counter() - t0) * 1000.0)
            for k in (1, 5, 10):
                hit, _ = retrieval_scores(hits, q["relevant_doc_ids"], k)
                recalls[k].append(hit)
            _, rr = retrieval_scores(hits, q["relevant_doc_ids"], 10)
            mrrs.append(rr)
            reranked_flags.append(bool(hits and hits[0].get("reranked")))
        row = {
            "config": cfg["config"], "chunking": cfg["chunking"], "mode": cfg["mode"],
            "chunks": len(retr.chunks), "reranker_used": bool(any(reranked_flags)),
            "recall@1": _round(np.mean(recalls[1])), "recall@5": _round(np.mean(recalls[5])),
            "recall@10": _round(np.mean(recalls[10])), "mrr": _round(np.mean(mrrs)),
            "p50_ms": _pct(latencies, 50), "p95_ms": _pct(latencies, 95), "mean_ms": _pct(latencies, 100) if False else _round(np.mean(latencies), 2),
        }
        retrieval_rows.append(row)
        print(f"[eval] {cfg['config']:<22} recall@1={row['recall@1']:.3f} recall@5={row['recall@5']:.3f} mrr={row['mrr']:.3f} p50={row['p50_ms']:.0f}ms")

    # ---- chunking comparison at best mode
    chunking_rows: list[dict] = []
    for name, chunks in (("fixed", fixed_chunks), ("semantic", semantic_chunks)):
        row = next(r for r in retrieval_rows if r["chunking"] == name and r["mode"] == "hybrid_rerank")
        tok = [c.tokens for c in chunks]
        chunking_rows.append({
            "chunking": name, "chunks": len(chunks), "avg_tokens": _round(np.mean(tok), 1),
            "min_tokens": int(min(tok)), "max_tokens": int(max(tok)),
            "avg_chars": _round(np.mean([len(c.text) for c in chunks]), 1),
            "recall@1": row["recall@1"], "recall@5": row["recall@5"], "recall@10": row["recall@10"],
            "mrr": row["mrr"], "p50_ms": row["p50_ms"],
            "cost_note": "all-MiniLM-L6-v2 embedding cost is one-time at index build; query latency shown",
        })

    # ---- end-to-end generation evaluation with the main config
    service = AppService(prefer_model=True, load_reranker=True, export_artifacts=False)
    service.retriever = sem
    service.embedder = embedder
    per_question: list[dict] = []
    latencies_all: list[float] = []
    q_embeds: list[np.ndarray] = []
    a_embeds: list[np.ndarray] = []
    per_q_metrics: list[dict] = []

    for q in questions:
        result = service.query(q["question"], top_k=5, filters=q.get("filters"), mode="hybrid_rerank", debug=True)
        hits = result.get("_retrieved", [])
        refused = bool(result["guardrail"]["triggered"])
        latency = float(result["latency_ms"])
        latencies_all.append(latency)
        answer = result.get("answer", "")
        row = {
            "id": q["id"], "answerable": bool(q["answerable"]), "category": q.get("category"),
            "refused": refused, "guardrail_reason": result["guardrail"].get("reason"),
            "latency_ms": round(latency, 2), "n_citations": len(result.get("citations", [])),
            "top_doc": hits[0]["doc_id"] if hits else None, "top_relevance": round(float(hits[0]["relevance"]), 4) if hits else 0.0,
        }
        if q["answerable"]:
            hit5, rr = retrieval_scores(hits, q["relevant_doc_ids"], 5)
            cp = context_precision_proxy(hits, q["relevant_doc_ids"])
            cr = context_recall_proxy(hits, q["key_facts"])
            row.update({"hit@5": hit5, "rr": _round(rr), "context_precision": _round(cp), "context_recall": _round(cr)})
            if not refused:
                cites = result.get("citations", [])
                retrieved_ids = {h["doc_id"] for h in hits}
                valid_cites = [c for c in cites if c["doc_id"] in retrieved_ids and c["chunk_id"] in {h["chunk_id"] for h in hits}]
                clean_cov = sentence_citation_coverage(answer, hits)
                faith, n_sent = faithfulness_proxy(answer, hits)
                q_embeds.append(embedder.encode([q["question"]])[0])
                a_embeds.append(embedder.encode([answer])[0])
                per_q_metrics.append({"id": q["id"], "faithfulness": faith, "clean_cov": clean_cov, "has_citation": 1.0 if valid_cites else 0.0})
                row.update({"faithfulness": _round(faith), "sentence_citation_coverage": _round(clean_cov), "has_valid_citation": bool(valid_cites)})
        per_question.append(row)

    # RAGAS-style answer relevancy (embedding cosine) over non-refused answerable answers
    relevancies: list[float] = []
    if q_embeds:
        qm = np.vstack(q_embeds)
        am = np.vstack(a_embeds)
        relevancies = [float(np.dot(qv, av)) for qv, av in zip(qm, am)]
    relevancy_by_id = {m["id"]: relevancies[i] for i, m in enumerate(per_q_metrics)}

    answerable_refused = [r["id"] for r in per_question if r["answerable"] and r["refused"]]
    unanswerable_missed = [r["id"] for r in per_question if (not r["answerable"]) and (not r["refused"])]
    refused_unanswerable = [r["id"] for r in per_question if (not r["answerable"]) and r["refused"]]
    correct_guardrail = (len(answerable) - len(answerable_refused)) + len(refused_unanswerable)

    faith = float(np.mean([m["faithfulness"] for m in per_q_metrics])) if per_q_metrics else 0.0
    ans_rel = float(np.mean(relevancies)) if relevancies else 0.0
    sent_cov = float(np.mean([m["clean_cov"] for m in per_q_metrics])) if per_q_metrics else 0.0
    cit_cov = float(np.mean([m["has_citation"] for m in per_q_metrics])) if per_q_metrics else 0.0
    cp_all = float(np.mean([r["context_precision"] for r in per_question if r["answerable"]]))
    cr_all = float(np.mean([r["context_recall"] for r in per_question if r["answerable"]]))

    generation_metrics = {
        "mode": "offline_proxy", "judge_available": False, "ragas_installed": importlib.util.find_spec("ragas") is not None,
        "limitation": RAGAS_LIMITATION,
        "faithfulness": _round(faith), "answer_relevancy": _round(ans_rel),
        "context_precision": _round(cp_all), "context_recall": _round(cr_all),
        "citation_coverage": _round(cit_cov), "sentence_citation_coverage": _round(sent_cov),
        "guardrail_accuracy": _round(correct_guardrail / len(questions)),
        "refusal_recall": _round(len(refused_unanswerable) / len(unanswerable)),
        "false_refusal_rate": _round(len(answerable_refused) / len(answerable)),
        "scored_answerable": len(per_q_metrics), "refused_answerable": len(answerable_refused),
        "method": {
            "faithfulness": "share of answer sentences with >= 50% content-token overlap with their cited chunks",
            "answer_relevancy": "cosine similarity between all-MiniLM-L6-v2 embeddings of question and answer",
            "context_precision": "rank-weighted precision over relevant retrieved chunks (gold doc ids)",
            "context_recall": "share of labelled key facts present in retrieved top-5 chunk text",
            "citation_coverage": "share of scored answers with at least one valid retrieved citation",
        },
    }

    all_lat = latencies_all
    latency_metrics = {
        "p50_ms": _pct(all_lat, 50), "p95_ms": _pct(all_lat, 95), "mean_ms": _round(np.mean(all_lat), 2),
        "min_ms": _round(min(all_lat), 2), "max_ms": _round(max(all_lat), 2), "n": len(all_lat),
        "cost_per_query_usd": 0.0 if config.PROVIDER == "offline" else None,
        "cost_note": "Offline extractive mode uses no paid API. Model compute is local CPU time, not billed spend. Optional provider cost is not estimated here.",
        "machine": "local CPU, single process; includes retrieval, reranking, guardrail, generation and API serialisation overhead",
    }

    # ---- prospect model
    prospects = pd.read_csv(config.PROSPECTS_CSV)
    final_model, model_metrics = evaluate_propensity(prospects)
    final_model.save(config.ARTIFACTS_DIR / "propensity_model.pkl")
    scored = prospects.copy()
    scored["propensity_score"] = final_model.predict_proba(scored)
    (config.RESULTS_DIR / "model_metrics.json").write_text(json.dumps(model_metrics, indent=2), encoding="utf-8")

    metrics = {
        "available": True, "generated_at": generated_at, "run_seconds": round(time.time() - started, 1),
        "metadata": {
            "embedder": getattr(embedder, "name", "unknown"), "embedder_fallback": bool(embedder_fallback),
            "embedder_error": embedder_error,
            "reranker": reranker.model_name if reranker.available else "fallback_fusion",
            "reranker_active": bool(reranker.available), "reranker_error": reranker.error,
            "judge_available": False, "ragas_mode": "offline_proxy", "ragas_installed": importlib.util.find_spec("ragas") is not None,
            "n_questions": len(questions), "n_answerable": len(answerable), "n_unanswerable": len(unanswerable),
            "seed": 2026, "main_config": MAIN_CONFIG, "provider": config.PROVIDER, "python": __import__("sys").version.split()[0],
        },
        "overview": {
            "corpus_docs": len(docs), "chunks_semantic": len(semantic_chunks), "chunks_fixed": len(fixed_chunks),
            "prospects": int(len(prospects)), "mean_latency_ms": latency_metrics["mean_ms"],
            "retrieval_configs": len(CONFIGS),
        },
        "retrieval": retrieval_rows,
        "chunking": chunking_rows,
        "generation": generation_metrics,
        "latency": latency_metrics,
        "prospect_model": model_metrics,
        "failures": {"unanswerable_missed": unanswerable_missed, "answerable_refused": answerable_refused},
        "per_question": [{**r, "answer_relevancy": _round(relevancy_by_id[r["id"]]) if r["id"] in relevancy_by_id else None} for r in per_question],
    }

    metrics["plots"] = [f"plots/{name}" for name in make_plots(metrics, scored, model_metrics, config.PLOTS_DIR)]

    # ---- write artifacts
    (config.RESULTS_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    pd.DataFrame(retrieval_rows).to_csv(config.RESULTS_DIR / "ablation_retrieval.csv", index=False, quoting=csv.QUOTE_MINIMAL)
    pd.DataFrame(chunking_rows).to_csv(config.RESULTS_DIR / "chunking_comparison.csv", index=False)
    pd.DataFrame(metrics["per_question"]).to_csv(config.RESULTS_DIR / "per_question_results.csv", index=False)
    write_report(metrics)

    g = metrics["generation"]
    print(f"[eval] generation: faithfulness={g['faithfulness']:.3f} answer_relevancy={g['answer_relevancy']:.3f} context_precision={g['context_precision']:.3f} context_recall={g['context_recall']:.3f} guardrail_accuracy={g['guardrail_accuracy']:.3f}")
    print(f"[eval] latency p50={latency_metrics['p50_ms']:.0f}ms p95={latency_metrics['p95_ms']:.0f}ms | model ROC-AUC={model_metrics['roc_auc']:.3f}")
    print(f"[eval] wrote results to {config.RESULTS_DIR} in {metrics['run_seconds']}s")
    return metrics


def write_report(m: dict) -> None:
    lines: list[str] = []
    lines.append("# Evaluation Report — Commercial RAG Assistant")
    lines.append("")
    lines.append(f"Generated: {m['generated_at']}  ")
    lines.append(f"Run time: {m['run_seconds']}s  ")
    lines.append(f"Embedder: `{m['metadata']['embedder']}` (fallback: {m['metadata']['embedder_fallback']})  ")
    lines.append(f"Reranker: `{m['metadata']['reranker']}` (active: {m['metadata']['reranker_active']})  ")
    lines.append(f"Provider: `{m['metadata']['provider']}`  ")
    lines.append(f"Benchmark: {m['metadata']['n_questions']} questions ({m['metadata']['n_answerable']} answerable, {m['metadata']['n_unanswerable']} unanswerable)")
    lines.append("")
    lines.append("## Retrieval ablations")
    lines.append("")
    lines.append("| Config | Chunking | Mode | Chunks | Reranker used | recall@1 | recall@5 | recall@10 | MRR | p50 ms | p95 ms |")
    lines.append("|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|")
    for r in m["retrieval"]:
        lines.append(f"| {r['config']} | {r['chunking']} | {r['mode']} | {r['chunks']} | {r['reranker_used']} | {r['recall@1']:.3f} | {r['recall@5']:.3f} | {r['recall@10']:.3f} | {r['mrr']:.3f} | {r['p50_ms']:.1f} | {r['p95_ms']:.1f} |")
    lines.append("")
    lines.append("## Chunking comparison (hybrid + rerank)")
    lines.append("")
    lines.append("| Chunking | Chunks | Avg tokens | Min tokens | Max tokens | recall@5 | MRR | p50 ms |")
    lines.append("|---|---:|---:|---:|---:|---:|---:|---:|")
    for r in m["chunking"]:
        lines.append(f"| {r['chunking']} | {r['chunks']} | {r['avg_tokens']:.1f} | {r['min_tokens']} | {r['max_tokens']} | {r['recall@5']:.3f} | {r['mrr']:.3f} | {r['p50_ms']:.1f} |")
    lines.append("")
    lines.append("## Generation metrics (offline RAGAS-style proxies)")
    lines.append("")
    g = m["generation"]
    lines.append("| Metric | Value |")
    lines.append("|---|---:|")
    for key in ("faithfulness", "answer_relevancy", "context_precision", "context_recall", "citation_coverage", "sentence_citation_coverage", "guardrail_accuracy", "refusal_recall", "false_refusal_rate"):
        lines.append(f"| {key} | {g[key]:.4f} |")
    lines.append("")
    lines.append(f"> **Limitation:** {g['limitation']}")
    lines.append("")
    lines.append("## Latency and cost")
    lines.append("")
    l = m["latency"]
    lines.append(f"- p50: {l['p50_ms']} ms, p95: {l['p95_ms']} ms, mean: {l['mean_ms']} ms, n = {l['n']}")
    lines.append(f"- Cost per query: ${l['cost_per_query_usd']} — {l['cost_note']}")
    lines.append("")
    lines.append("## Prospect propensity model (holdout)")
    lines.append("")
    pm = m["prospect_model"]
    lines.append(f"- ROC-AUC: {pm['roc_auc']:.4f}, average precision: {pm['average_precision']:.4f}, Brier: {pm['brier']:.4f}")
    lines.append(f"- Accuracy: {pm['accuracy']:.4f}, precision: {pm['precision']:.4f}, recall: {pm['recall']:.4f}, F1: {pm['f1']:.4f}")
    lines.append(f"- Train rows: {pm['train_rows']}, test rows: {pm['test_rows']}, positive rate: {pm['positive_rate']:.3f}")
    lines.append("")
    lines.append("## Failures")
    lines.append("")
    lines.append(f"- Unanswerable questions not refused: {m['failures']['unanswerable_missed'] or 'none'}")
    lines.append(f"- Answerable questions refused: {m['failures']['answerable_refused'] or 'none'}")
    lines.append("")
    (config.RESULTS_DIR / "evaluation_report.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    run_evaluation()


if __name__ == "__main__":
    main()

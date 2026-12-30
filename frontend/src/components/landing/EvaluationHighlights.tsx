import { ArrowRight, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { demoMetrics } from '../../lib/demo';
import { buttonVariants } from '../ui/Button';
import { AnimeCounter } from '../ui/CountUp';
import { TextReveal } from '../ui/Text';
import { Spotlights } from './SpotlightIcon';

const SHORT: Record<string, string> = {
  semantic_dense: 'sem·dense', semantic_hybrid: 'sem·hybrid', semantic_hybrid_rerank: 'sem·rerank',
  fixed_dense: 'fix·dense', fixed_hybrid: 'fix·hybrid', fixed_hybrid_rerank: 'fix·rerank',
};

const tooltipStyle = { backgroundColor: 'rgba(11,16,38,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 11.5, color: '#e2e8f0' };

export function EvaluationHighlights() {
  const gen = demoMetrics.generation;
  const latency = demoMetrics.latency;
  const rows = demoMetrics.retrieval ?? [];

  const quality = rows.map((row) => ({
    name: SHORT[row.config] ?? row.config,
    recall: row['recall@5'],
    mrr: row.mrr,
  }));
  const lat = rows.map((row) => ({
    name: SHORT[row.config] ?? row.config,
    p50: Math.round(row.p50_ms),
    p95: Math.round(row.p95_ms),
  }));

  const cards = [
    { label: 'Faithfulness', value: (gen?.faithfulness ?? 0) * 100, suffix: '%', note: 'sentences supported by cited chunks' },
    { label: 'Answer relevancy', value: (gen?.answer_relevancy ?? 0) * 100, suffix: '%', decimals: 1, note: 'embedding cosine, question ↔ answer' },
    { label: 'Context precision', value: (gen?.context_precision ?? 0) * 100, suffix: '%', decimals: 1, note: 'rank-weighted relevant retrieval' },
    { label: 'Guardrail accuracy', value: (gen?.guardrail_accuracy ?? 0) * 100, suffix: '%', note: '6 refusals + 39 answerable' },
  ];

  return (
    <section id="evaluation" aria-labelledby="evaluation-title" className="section-pad relative scroll-mt-24 overflow-hidden">
      <div className="container-x relative z-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="eyebrow">Evaluation highlights</p>
            <h2 id="evaluation-title" className="mt-4 text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
              <TextReveal text="Measured, not promised." highlight={['Measured,']} />
            </h2>
            <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-muted">
              These are real numbers from <span className="font-mono text-[12.5px] text-cyan-200">python -m src.evaluate</span> on this machine.
              Retrieval ablations run on 39 answerable questions; guardrail accuracy includes all 45.
            </p>
          </div>
          <Link to="/dashboard/evaluation" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Full evaluation dashboard <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="glass relative overflow-hidden p-5">
              <div aria-hidden="true" className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-cyan-400/10 blur-2xl" />
              <p className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">{card.label}</p>
              <p className="mt-3 font-mono text-[34px] leading-none tracking-[-0.04em] text-white">
                <AnimeCounter value={card.value} decimals={card.decimals ?? 0} suffix={card.suffix} duration={1500} />
              </p>
              <p className="mt-3 text-[13.5px] leading-snug text-muted">{card.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="glass p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Retrieval quality by config</h3>
                <p className="mt-0.5 font-mono text-[12.5px] text-muted">recall@5 and MRR · higher is better</p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[12.5px] text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-cyan-400" aria-hidden="true" /> recall@5</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-violet-400" aria-hidden="true" /> MRR</span>
              </div>
            </div>
            <div className="h-[260px] w-full" role="img" aria-label="Bar chart comparing recall at 5 and MRR across six retrieval configurations. Semantic dense has the highest MRR at 0.968; all configs reach recall at 5 of 1.0.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quality} margin={{ top: 6, right: 4, left: -22, bottom: 0 }} barGap={3}>
                  <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#94A3B8', fontSize: 11.5 }} interval={0} />
                  <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value: number, name: string) => [Number(value).toFixed(3), name === 'recall' ? 'recall@5' : 'MRR']} />
                  <Bar dataKey="recall" fill="#22D3EE" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="mrr" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Retrieval latency p50 / p95</h3>
                <p className="mt-0.5 font-mono text-[12.5px] text-muted">milliseconds per question · local CPU · reranker dominates</p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[12.5px] text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-blue-500" aria-hidden="true" /> p50</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-violet-400" aria-hidden="true" /> p95</span>
              </div>
            </div>
            <div className="h-[260px] w-full" role="img" aria-label="Bar chart of retrieval latency p50 and p95. Semantic dense and hybrid run around 32 to 50 milliseconds; configs with the cross-encoder reranker run around 489 to 1744 milliseconds.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lat} margin={{ top: 6, right: 4, left: -8, bottom: 0 }} barGap={3}>
                  <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#94A3B8', fontSize: 11.5 }} interval={0} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} unit="ms" width={58} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value: number, name: string) => [`${value} ms`, name === 'p50' ? 'p50' : 'p95']} />
                  <Bar dataKey="p50" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="p95" fill="#A78BFA" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-400/15 bg-amber-400/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-warning/85">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <span>
              RAGAS judge metrics need an LLM judge. No judge is configured here, so the four RAGAS-style values are deterministic offline proxies — not RAGAS judge scores.
              End-to-end p50 is <span className="font-mono text-warning">{Math.round(latency?.p50_ms ?? 0)} ms</span> and provider cost is <span className="font-mono text-warning">$0/query</span>.
            </span>
          </p>
          <span className="shrink-0 font-mono text-[12px] uppercase tracking-[0.14em] text-warning/70">mode: {gen?.mode ?? 'offline_proxy'}</span>
        </div>
      </div>
      <Spotlights />
    </section>
  );
}

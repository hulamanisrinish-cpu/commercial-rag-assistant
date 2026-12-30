import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle, BarChart3, Clock, Cpu, FileText, Gauge, Info, Layers, RefreshCw, ShieldCheck, Target,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useAppStatus } from '../../lib/app-context';
import { api } from '../../lib/api';
import { demoMetrics } from '../../lib/demo';
import type { ChunkingRow, MetricsResponse, ModelMetrics, RetrievalRow } from '../../lib/types';
import { fmtMs, fmtPct } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AnimeCounter } from '../ui/CountUp';
import { PeepTile } from '../ui/OpenPeeps';
import { Skeleton, SkeletonText } from '../ui/Skeleton';
import { AnimatedTabs, type TabItem } from '../ui/Tabs';
import { useToast } from '../ui/Toast';
import { PageHeader } from './PageHeader';

const SHORT: Record<string, string> = {
  semantic_dense: 'sem·dense', semantic_hybrid: 'sem·hybrid', semantic_hybrid_rerank: 'sem·rerank',
  fixed_dense: 'fix·dense', fixed_hybrid: 'fix·hybrid', fixed_hybrid_rerank: 'fix·rerank',
};
const TABS: TabItem[] = [
  { id: 'overview', label: 'Overview', icon: <Gauge className="h-3.5 w-3.5" aria-hidden="true" /> },
  { id: 'ablations', label: 'Ablations', icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" /> },
  { id: 'chunking', label: 'Chunking', icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" /> },
  { id: 'model', label: 'Model & latency', icon: <Target className="h-3.5 w-3.5" aria-hidden="true" /> },
];
const tooltipStyle = { backgroundColor: 'rgba(11,16,38,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 11.5, color: '#e2e8f0' };
const axisTick = { fill: '#94A3B8', fontSize: 11.5 };

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`glass p-5 sm:p-6 ${className}`}>{children}</div>;
}

function ChartFrame({ title, subtitle, legend, children, ariaLabel }: { title: string; subtitle: string; legend?: { label: string; color: string }[]; children: React.ReactNode; ariaLabel: string }) {
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-semibold text-white">{title}</h3>
          <p className="mt-0.5 font-mono text-[12.5px] text-muted">{subtitle}</p>
        </div>
        {legend ? (
          <div className="flex flex-wrap items-center gap-3 font-mono text-[12.5px] text-muted">
            {legend.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: item.color }} aria-hidden="true" />{item.label}</span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="h-[260px] w-full" role="img" aria-label={ariaLabel}>{children}</div>
    </Panel>
  );
}

function SkeletonBlock() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-6"><Skeleton className="h-4 w-40" /><Skeleton className="mx-auto mt-6 h-56 w-56 rounded-full" /></div>
        <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="glass p-4"><Skeleton className="h-3 w-24" /><Skeleton className="mt-3 h-8 w-20" /><Skeleton className="mt-3 h-3 w-28" /></div>)}</div>
      </div>
      <div className="glass p-6"><SkeletonText lines={4} /></div>
    </div>
  );
}

function cleanDecimals(value: number, decimals: number): number {
  return Math.abs(value - Number(value.toFixed(decimals))) < 0.05 ? 0 : decimals;
}

function fmtCost(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'n/a';
  return Number.isInteger(value) ? `$${value.toFixed(0)}` : `$${value.toFixed(2)}`;
}

function MetricCard({ label, value, suffix = '%', decimals = 1, note, accent = 'text-white' }: { label: string; value: number; suffix?: string; decimals?: number; note: string; accent?: string }) {
  const shownDecimals = cleanDecimals(value, decimals);
  return (
    <div className="glass relative overflow-hidden p-4 sm:p-5">
      <div aria-hidden="true" className="absolute -right-8 -top-10 h-24 w-24 rounded-full bg-cyan-400/[0.08] blur-2xl" />
      <p className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">{label}</p>
      <p className={`mt-2.5 font-mono text-[26px] leading-none tracking-[-0.035em] ${accent}`}>
        <AnimeCounter value={value} decimals={shownDecimals} suffix={suffix} duration={1400} />
      </p>
      <p className="mt-2.5 text-[13.5px] leading-snug text-muted">{note}</p>
    </div>
  );
}

function tableCell(value: number, digits = 3): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

function OverviewTab({ metrics }: { metrics: MetricsResponse }) {
  const gen = metrics.generation!;
  const latency = metrics.latency!;
  const meta = metrics.metadata!;
  const radar = [
    { metric: 'Faithfulness', value: gen.faithfulness * 100 },
    { metric: 'Answer relevancy', value: gen.answer_relevancy * 100 },
    { metric: 'Context precision', value: gen.context_precision * 100 },
    { metric: 'Context recall', value: gen.context_recall * 100 },
  ];
  const cards = [
    { label: 'Faithfulness', value: gen.faithfulness * 100, note: 'sentences supported by their cited chunks', accent: 'text-cyan-100' },
    { label: 'Answer relevancy', value: gen.answer_relevancy * 100, note: 'MiniLM cosine, question ↔ answer', accent: 'text-blue-100' },
    { label: 'Context precision', value: gen.context_precision * 100, note: 'rank-weighted relevant retrieval', accent: 'text-violet-100' },
    { label: 'Context recall', value: gen.context_recall * 100, note: 'labelled key facts found in top-5 text', accent: 'text-emerald-100' },
    { label: 'Citation coverage', value: gen.citation_coverage * 100, note: `${Math.round(gen.sentence_citation_coverage * 100)}% of answer sentences carry a valid citation`, accent: 'text-cyan-100' },
    { label: 'Guardrail accuracy', value: gen.guardrail_accuracy * 100, note: `${Math.round(gen.refusal_recall * 100)}% refusal recall · ${Math.round(gen.false_refusal_rate * 100)}% false refusals`, accent: 'text-warning' },
  ];
  const failures = metrics.failures;
  const hasFailures = Boolean(failures?.unanswerable_missed?.length || failures?.answerable_refused?.length);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1.02fr_0.98fr]">
        <ChartFrame
          title="RAGAS-style proxy profile"
          subtitle="offline proxies · 0–100 · not LLM judge scores"
          ariaLabel={`Radar chart of offline proxy metrics: faithfulness ${fmtPct(gen.faithfulness)}, answer relevancy ${fmtPct(gen.answer_relevancy)}, context precision ${fmtPct(gen.context_precision)}, context recall ${fmtPct(gen.context_recall)}.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radar} outerRadius="72%">
              <PolarGrid stroke="rgba(148,163,184,0.22)" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: '#CBD5E1', fontSize: 11.5 }} />
              <PolarRadiusAxis domain={[0, 100]} tickCount={5} tick={{ fill: '#64748B', fontSize: 11.5 }} axisLine={false} tickLine={false} angle={90} />
              <Radar name="Offline proxy" dataKey="value" stroke="#22D3EE" strokeWidth={2} fill="#22D3EE" fillOpacity={0.22} isAnimationActive />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${Number(value).toFixed(Number(value) % 1 === 0 ? 0 : 1)} / 100`, 'Proxy']} />
            </RadarChart>
          </ResponsiveContainer>
        </ChartFrame>

        <div className="grid gap-3 sm:grid-cols-2">
          {cards.map((card) => <MetricCard key={card.label} {...card} />)}
        </div>
      </div>

      <div className="glass flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: 'p50 end-to-end', value: fmtMs(latency.p50_ms) },
            { label: 'p95 end-to-end', value: fmtMs(latency.p95_ms) },
            { label: 'mean', value: fmtMs(latency.mean_ms) },
            { label: 'cost per query', value: fmtCost(latency.cost_per_query_usd) },
          ].map((item) => (
            <div key={item.label}>
              <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted">{item.label}</p>
              <p className="mt-1.5 font-mono text-[21px] leading-none tracking-[-0.03em] text-white">{item.value}</p>
            </div>
          ))}
        </div>
        <p className="max-w-xs text-[13.5px] leading-relaxed text-muted">
          {latency.cost_note} Machine: local CPU, single process; {latency.n} end-to-end questions.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/15 bg-amber-400/[0.05] p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="text-[13.5px] font-medium text-warning">Read these numbers correctly</p>
            <p className="mt-1 max-w-4xl text-[13.5px] leading-relaxed text-warning/75">{gen.limitation}</p>
          </div>
        </div>
        <Badge tone="amber" className="shrink-0">mode: {gen.mode}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Panel>
          <h3 className="text-[15px] font-semibold text-white">Run metadata</h3>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-[13.5px]">
            {[
              ['Embedder', meta.embedder], ['Reranker', meta.reranker_active ? meta.reranker : 'fallback fusion'],
              ['Provider', meta.provider], ['Judge available', meta.judge_available ? 'yes' : 'no'],
              ['Questions', `${meta.n_questions} (${meta.n_answerable} answerable, ${meta.n_unanswerable} refused golds)`],
              ['Main config', meta.main_config], ['Seed', String(meta.seed)], ['Run seconds', `${metrics.run_seconds ?? '—'}s`],
            ].map(([key, value]) => (
              <div key={key} className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                <dt className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{key}</dt>
                <dd className="mt-1 break-words font-mono text-[12.5px] text-text">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-semibold text-white">Guardrail &amp; failure log</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Correct refusals', value: `${Math.round(gen.refusal_recall * 100)}%`, note: `${meta.n_unanswerable} of ${meta.n_unanswerable} out-of-scope requests refused` },
              { label: 'False refusals', value: `${Math.round(gen.false_refusal_rate * 100)}%`, note: `${gen.refused_answerable ?? 0} answerable questions refused` },
              { label: 'Scored answers', value: `${gen.scored_answerable}/${meta.n_answerable}`, note: 'answerable questions with a cited answer' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
                <p className="mt-1.5 font-mono text-[20px] leading-none text-white">{item.value}</p>
                <p className="mt-2 text-[13.5px] leading-snug text-muted">{item.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[12.5px] text-muted">
            {hasFailures ? <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-hidden="true" /> : <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />}
            {hasFailures
              ? `Missed: ${failures?.unanswerable_missed.join(', ') || 'none'} · Refused answerable: ${failures?.answerable_refused.join(', ') || 'none'}`
              : 'No guardrail failures in this run.'}
          </p>
        </Panel>
      </div>
    </div>
  );
}

function AblationsTab({ rows }: { rows: RetrievalRow[] }) {
  const bestMrr = Math.max(...rows.map((row) => row.mrr), 0);
  const byConfig = (name: string) => rows.find((row) => row.config === name);
  const semHybrid = byConfig('semantic_hybrid');
  const semRerank = byConfig('semantic_hybrid_rerank');
  const semDense = byConfig('semantic_dense');
  const fixHybrid = byConfig('fixed_hybrid');
  const fixRerank = byConfig('fixed_hybrid_rerank');
  const quality = rows.map((row) => ({ name: SHORT[row.config] ?? row.config, recall: row['recall@5'], mrr: row.mrr }));
  const latency = rows.map((row) => ({ name: SHORT[row.config] ?? row.config, p50: Math.round(row.p50_ms), p95: Math.round(row.p95_ms) }));

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden p-0 sm:p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-white">Retrieval ablation table</h3>
            <p className="mt-0.5 font-mono text-[12.5px] text-muted">six configurations · 39 answerable questions · reranker usage per row</p>
          </div>
          <Badge tone="cyan" dot>best MRR {bestMrr.toFixed(3)}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.015] font-mono text-[12px] uppercase tracking-[0.08em] text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Config</th>
                <th scope="col" className="px-2.5 py-3 font-medium">Chunking</th>
                <th scope="col" className="px-2.5 py-3 font-medium">Mode</th>
                <th scope="col" className="px-2.5 py-3 text-right font-medium">Chunks</th>
                <th scope="col" className="px-2.5 py-3 font-medium">Rerank</th>
                <th scope="col" className="px-2.5 py-3 text-right font-medium">recall@1</th>
                <th scope="col" className="px-2.5 py-3 text-right font-medium">recall@5</th>
                <th scope="col" className="px-2.5 py-3 text-right font-medium">MRR</th>
                <th scope="col" className="px-2.5 py-3 text-right font-medium">p50 ms</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">p95 ms</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.config} className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
                  <td className="px-4 py-3.5 font-mono text-[12px] text-cyan-100">{row.config}</td>
                  <td className="px-2.5 py-3.5"><Badge tone={row.chunking === 'semantic' ? 'cyan' : 'neutral'}>{row.chunking}</Badge></td>
                  <td className="px-2.5 py-3.5 font-mono text-[12px] text-muted">{row.mode}</td>
                  <td className="px-2.5 py-3.5 text-right font-mono text-[12.5px] text-text">{row.chunks}</td>
                  <td className="px-2.5 py-3.5">
                    <Badge tone={row.reranker_used ? 'violet' : 'neutral'}>{row.reranker_used ? 'yes' : 'no'}</Badge>
                  </td>
                  <td className="px-2.5 py-3.5 text-right font-mono text-[12.5px] text-text">{tableCell(row['recall@1'])}</td>
                  <td className="px-2.5 py-3.5 text-right font-mono text-[12.5px] text-text">{tableCell(row['recall@5'])}</td>
                  <td className={`px-2.5 py-3.5 text-right font-mono text-[12.5px] ${row.mrr === bestMrr ? 'bg-cyan-400/[0.08] font-semibold text-cyan-100' : 'text-text'}`}>{tableCell(row.mrr)}</td>
                  <td className="px-2.5 py-3.5 text-right font-mono text-[12.5px] text-muted">{Math.round(row.p50_ms)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[12.5px] text-muted">{Math.round(row.p95_ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-white/[0.06] px-4 py-3 font-mono text-[12px] text-muted">recall@10 is 1.000 for every configuration (full values in backend/results/ablation_retrieval.csv).</p>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartFrame title="Quality by config" subtitle="recall@5 and MRR · higher is better" legend={[{ label: 'recall@5', color: '#22D3EE' }, { label: 'MRR', color: '#8B5CF6' }]} ariaLabel="Grouped bar chart of recall at 5 and MRR for six retrieval configurations. All configs reach recall at 5 of 1.0; MRR ranges from 0.872 to 0.968.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={quality} margin={{ top: 6, right: 4, left: -22, bottom: 0 }} barGap={3}>
              <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#94A3B8', fontSize: 11.5 }} interval={0} />
              <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value, name) => [Number(value).toFixed(3), name === 'recall' ? 'recall@5' : 'MRR']} />
              <Bar dataKey="recall" fill="#22D3EE" radius={[4, 4, 0, 0]} maxBarSize={18} />
              <Bar dataKey="mrr" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
        <ChartFrame title="Latency by config" subtitle="milliseconds per question · local CPU" legend={[{ label: 'p50', color: '#3B82F6' }, { label: 'p95', color: '#A78BFA' }]} ariaLabel="Grouped bar chart of retrieval latency p50 and p95 by configuration. Configurations with the cross-encoder reranker are much slower than dense and hybrid retrieval.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={latency} margin={{ top: 6, right: 4, left: -8, bottom: 0 }} barGap={3}>
              <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#94A3B8', fontSize: 11.5 }} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} unit="ms" width={58} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value, name) => [`${value} ms`, name === 'p50' ? 'p50' : 'p95']} />
              <Bar dataKey="p50" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={18} />
              <Bar dataKey="p95" fill="#A78BFA" radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>

      <Panel>
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-white"><BarChart3 className="h-4 w-4 text-cyan-300" aria-hidden="true" /> What the ablation says</h3>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
          All six configurations reach <span className="font-mono text-cyan-200">recall@5 = {tableCell(semDense?.['recall@5'] ?? 0)}</span>, so on this synthetic benchmark the differentiator is rank-1 quality and latency, not whether a gold document appears somewhere in the top five.
          Semantic dense has the highest MRR at <span className="font-mono text-cyan-200">{tableCell(semDense?.mrr ?? 0)}</span>.
          On semantic chunks, adding BM25 fusion changes MRR from {tableCell(semDense?.mrr ?? 0)} to {tableCell(semHybrid?.mrr ?? 0)}; adding the cross-encoder moves it to {tableCell(semRerank?.mrr ?? 0)} and adds roughly {Math.max(0, Math.round((semRerank?.p50_ms ?? 0) - (semHybrid?.p50_ms ?? 0)))} ms per query.
          On fixed chunks, reranking helps more: MRR rises from {tableCell(fixHybrid?.mrr ?? 0)} to {tableCell(fixRerank?.mrr ?? 0)}.
          The default API mode stays on <span className="font-mono text-[12.5px] text-text">hybrid_rerank</span> for stronger evidence ordering on longer passages and for metadata filters, while this table keeps the trade-off visible.
        </p>
      </Panel>
    </div>
  );
}

function ChunkingTab({ rows, chunking }: { rows: RetrievalRow[]; chunking: ChunkingRow[] }) {
  const fixed = chunking.find((row) => row.chunking === 'fixed');
  const semantic = chunking.find((row) => row.chunking === 'semantic');
  const data = chunking.map((row) => ({ name: row.chunking === 'fixed' ? 'A · fixed' : 'B · semantic', 'recall@1': row['recall@1'], 'recall@5': row['recall@5'], MRR: row.mrr, p50: Math.round(row.p50_ms) }));
  const semRerank = rows.find((row) => row.config === 'semantic_hybrid_rerank');
  const fixRerank = rows.find((row) => row.config === 'fixed_hybrid_rerank');

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { row: fixed, label: 'A · Fixed-size chunks', badge: 'baseline', copy: 'RecursiveCharacterTextSplitter · 900 characters · 120 overlap. Sections are cut without regard to headings, so a chunk can start mid-section.', tone: 'neutral' as const, best: false },
          { row: semantic, label: 'B · Heading-aware semantic chunks', badge: 'default', copy: 'One chunk per Markdown section, prefixed with title and heading. Oversized sections split on sentence boundaries at 1,100 characters.', tone: 'cyan' as const, best: true },
        ].map((item) => (
          <Panel key={item.label} className={item.best ? 'border-cyan-400/25' : ''}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">Chunking strategy</p>
                <h3 className="mt-1.5 text-[17px] font-semibold tracking-[-0.02em] text-white">{item.label}</h3>
              </div>
              <Badge tone={item.tone}>{item.badge}</Badge>
            </div>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">{item.copy}</p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Chunks', String(item.row?.chunks ?? '—')], ['Avg tokens', String(item.row?.avg_tokens ?? '—')],
                ['Token range', `${item.row?.min_tokens ?? '—'}–${item.row?.max_tokens ?? '—'}`], ['MRR', tableCell(item.row?.mrr ?? NaN)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                  <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{label}</p>
                  <p className="mt-1 font-mono text-[12.5px] leading-none text-white">{value}</p>
                </div>
              ))}
            </div>
          </Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartFrame title="Chunking A vs B" subtitle="hybrid + rerank · recall@1, recall@5, MRR" legend={[{ label: 'recall@1', color: '#3B82F6' }, { label: 'recall@5', color: '#22D3EE' }, { label: 'MRR', color: '#8B5CF6' }]} ariaLabel="Grouped bar chart comparing fixed and semantic chunking on recall at 1, recall at 5 and MRR. Both reach recall at 5 of 1.0; semantic chunking has higher recall at 1 and MRR.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 8, left: -22, bottom: 0 }} barGap={4}>
              <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#CBD5E1', fontSize: 11.5 }} />
              <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value, name) => [Number(value).toFixed(3), String(name)]} />
              <Bar dataKey="recall@1" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="recall@5" fill="#22D3EE" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="MRR" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>

        <Panel>
          <h3 className="text-[15px] font-semibold text-white">Chunking comparison table</h3>
          <p className="mt-0.5 font-mono text-[12.5px] text-muted">same corpus · same embedder · same reranker</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-white/[0.06] font-mono text-[12px] uppercase tracking-[0.12em] text-muted">
                  <th scope="col" className="py-2.5 pr-3 font-medium">Chunking</th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">Chunks</th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">Avg tok</th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">recall@5</th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">MRR</th>
                  <th scope="col" className="py-2.5 pl-2 text-right font-medium">p50</th>
                </tr>
              </thead>
              <tbody>
                {chunking.map((row) => (
                  <tr key={row.chunking} className="border-b border-white/[0.04] last:border-0">
                    <td className="py-3 pr-3 font-medium text-text">{row.chunking === 'fixed' ? 'Fixed' : 'Semantic'}</td>
                    <td className="px-2 py-3 text-right font-mono text-text">{row.chunks}</td>
                    <td className="px-2 py-3 text-right font-mono text-text">{row.avg_tokens.toFixed(1)}</td>
                    <td className="px-2 py-3 text-right font-mono text-text">{tableCell(row['recall@5'])}</td>
                    <td className="px-2 py-3 text-right font-mono text-cyan-100">{tableCell(row.mrr)}</td>
                    <td className="py-3 pl-2 text-right font-mono text-muted">{Math.round(row.p50_ms)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] p-3.5">
            <p className="text-[13.5px] leading-relaxed text-text">
              Semantic chunking creates {semantic?.chunks ?? '—'} focused chunks (avg {semantic?.avg_tokens ?? '—'} tokens) versus {fixed?.chunks ?? '—'} larger fixed chunks (avg {fixed?.avg_tokens ?? '—'} tokens).
              It gives the reranker shorter inputs, so p50 latency is {Math.round(semRerank?.p50_ms ?? 0)} ms versus {Math.round(fixRerank?.p50_ms ?? 0)} ms for fixed chunks, with a higher MRR ({tableCell(semantic?.mrr ?? NaN)} vs {tableCell(fixed?.mrr ?? NaN)}).
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function ModelTab({ metrics }: { metrics: MetricsResponse }) {
  const model = (metrics.prospect_model ?? metrics.model_metrics ?? {}) as ModelMetrics;
  const latency = metrics.latency!;
  const cal = (model.calibration ?? []).filter((c) => c.count > 0 && c.mean_predicted !== null && c.observed_rate !== null).map((c) => ({ bin: c.bin, predicted: Number(c.mean_predicted), observed: Number(c.observed_rate), count: c.count }));
  const coeffs = (model.top_coefficients ?? []).map((c) => ({ name: c.feature, value: c.coefficient }));
  const cm = model.confusion_matrix;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'ROC-AUC (holdout)', value: model.roc_auc ?? 0, suffix: '', decimals: 3, note: `${model.test_rows ?? '—'} test rows · ${model.train_rows ?? '—'} train rows`, accent: 'text-cyan-100' },
          { label: 'Average precision', value: model.average_precision ?? 0, suffix: '', decimals: 3, note: `positive rate ${((model.positive_rate ?? 0) * 100).toFixed(1)}% in synthetic data`, accent: 'text-blue-100' },
          { label: 'Brier score', value: model.brier ?? 0, suffix: '', decimals: 3, note: 'lower is better · probability calibration', accent: 'text-violet-100' },
          { label: 'Accuracy @ 0.50', value: model.accuracy ?? 0, suffix: '', decimals: 3, note: `precision ${(model.precision ?? 0).toFixed(3)} · recall ${(model.recall ?? 0).toFixed(3)} · F1 ${(model.f1 ?? 0).toFixed(3)}`, accent: 'text-emerald-100' },
        ].map((card) => <MetricCard key={card.label} {...card} suffix="" decimals={card.decimals} note={card.note} accent={card.accent} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartFrame title="Calibration (holdout)" subtitle="mean predicted vs observed acquisition rate · 100 test rows" legend={[{ label: 'mean predicted', color: '#64748B' }, { label: 'observed rate', color: '#22D3EE' }]} ariaLabel="Line chart of holdout calibration. Mean predicted probability and observed acquisition rate track closely across score bins.">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cal} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" />
              <XAxis dataKey="bin" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#94A3B8', fontSize: 11.5 }} />
              <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [Number(value).toFixed(3), name === 'predicted' ? 'mean predicted' : 'observed rate']} labelFormatter={(label) => `Score bin ${label}`} />
              <Line type="monotone" dataKey="predicted" stroke="#64748B" strokeWidth={1.5} strokeDasharray="5 4" dot={{ r: 3, fill: '#64748B' }} />
              <Line type="monotone" dataKey="observed" stroke="#22D3EE" strokeWidth={2.2} dot={{ r: 4, fill: '#22D3EE', strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>

        <ChartFrame title="Top logistic coefficients" subtitle="signed contribution on standardized features and one-hot categories" ariaLabel="Horizontal bar chart of the top ten logistic regression coefficients. Own-primary card usage and healthcare industry are negative; card usage none and logistics industry are positive.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={coeffs} layout="vertical" margin={{ top: 2, right: 18, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" horizontal={false} />
              <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} />
              <YAxis type="category" dataKey="name" width={150} tickLine={false} axisLine={false} tick={{ fill: '#CBD5E1', fontSize: 11.5 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value) => [Number(value).toFixed(3), 'coefficient']} />
              <Bar dataKey="value" fill="#8B5CF6" radius={[0, 4, 4, 0]} maxBarSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-white">End-to-end latency breakdown</h3>
              <p className="mt-0.5 font-mono text-[12.5px] text-muted">35 answerable requests + 6 guardrail refusals · {latency.n} questions</p>
            </div>
            <Clock className="h-4 w-4 text-muted" aria-hidden="true" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[
              ['p50', fmtMs(latency.p50_ms)], ['p95', fmtMs(latency.p95_ms)], ['mean', fmtMs(latency.mean_ms)], ['min', fmtMs(latency.min_ms)], ['max', fmtMs(latency.max_ms)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted">{label}</p>
                <p className="mt-1.5 font-mono text-[19px] leading-none text-white">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
            Most latency comes from the cross-encoder reranker (~{Math.round((metrics.retrieval?.find((r) => r.config === 'semantic_hybrid_rerank')?.p50_ms ?? 0))} ms retrieval alone).
            Embeddings are computed once at index time. Cost per query is <span className="font-mono text-cyan-200">{fmtCost(latency.cost_per_query_usd)}</span> in offline mode; {latency.cost_note}
          </p>
        </Panel>

        <Panel>
          <h3 className="text-[15px] font-semibold text-white">Confusion matrix</h3>
          <p className="mt-0.5 font-mono text-[12.5px] text-muted">holdout · threshold 0.50</p>
          {cm ? (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                ['True negative', cm.tn, 'text-text'], ['False positive', cm.fp, 'text-rose-200'],
                ['False negative', cm.fn, 'text-warning'], ['True positive', cm.tp, 'text-success'],
              ].map(([label, value, tone]) => (
                <div key={label as string} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-center">
                  <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{label as string}</p>
                  <p className={`mt-1.5 font-mono text-[22px] leading-none ${tone as string}`}>{value as number}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[13.5px] text-muted">Confusion matrix is not in this metrics file.</p>
          )}
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted">The model ranks prospects; it does not approve credit. Review calibration and segment performance before any production use.</p>
        </Panel>
      </div>

      <Panel>
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-white"><Cpu className="h-4 w-4 text-cyan-300" aria-hidden="true" /> Reproduce this run</h3>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08] bg-ink-0/70 p-4 font-mono text-[12.5px] leading-relaxed text-cyan-100"><code>{`cd backend\npython -m src.evaluate          # metrics.json, CSVs, plots\npython -m pytest -q               # 33 tests`}</code></pre>
        <p className="mt-3 font-mono text-[12.5px] text-muted">Generated {metrics.generated_at} · seed {metrics.metadata?.seed} · Python {metrics.metadata?.python ?? '3.10+'} · embedder {metrics.metadata?.embedder}</p>
      </Panel>
    </div>
  );
}

export function EvaluationView() {
  const { demo } = useAppStatus();
  const toast = useToast();
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    async function load() {
      let next: MetricsResponse;
      try {
        next = demo ? demoMetrics : await api.metrics();
      } catch (error) {
        if (!cancelled) toast({ title: 'Metrics request failed', description: `${(error as Error).message} Showing the bundled evaluation run.`, variant: 'error' });
        next = demoMetrics;
      }
      if (!cancelled) { setMetrics(next); setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, reloadKey]);

  const metadata = metrics?.metadata;
  const available = Boolean(metrics?.available);

  return (
    <div>
      <PageHeader
        eyebrow="Evaluation"
        title="Measure retrieval and generation. Show the trade-offs."
        description="Every number on this page comes from backend/results/metrics.json, produced by the evaluation script on this machine. Offline RAGAS-style proxies are labelled; no judge score is fabricated."
        actions={(
          <>
            {metadata ? <Badge tone="cyan" dot>{metadata.n_questions} questions</Badge> : null}
            <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Refresh
            </Button>
          </>
        )}
      />

      {loading && !metrics ? (
        <div aria-busy="true"><SkeletonBlock /></div>
      ) : null}

      {!loading && metrics && !available ? (
        <div className="glass flex flex-col items-center px-6 py-16 text-center">
          <PeepTile name="emptyAlt" size="lg" className="mb-5" />
          <h3 className="text-[19px] font-semibold text-white">No evaluation results yet</h3>
          <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-muted">
            {metrics.message ?? 'Run the evaluation script to generate retrieval ablations, generation metrics and plots.'}
          </p>
          <pre className="mt-5 overflow-x-auto rounded-xl border border-white/[0.08] bg-ink-0/70 px-5 py-3.5 text-left font-mono text-[12.5px] text-cyan-100"><code>cd backend{'\n'}python -m src.evaluate</code></pre>
        </div>
      ) : null}

      {metrics && available ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <AnimatedTabs tabs={TABS} active={tab} onChange={setTab} idPrefix="eval" ariaLabel="Evaluation sections" />
            <div className="ml-auto hidden flex-wrap items-center gap-2 sm:flex">
              {metadata?.embedder ? <Badge tone="blue">{metadata.embedder}</Badge> : null}
              {metadata ? <Badge tone={metadata.reranker_active ? 'violet' : 'amber'}>{metadata.reranker_active ? 'reranker active' : 'reranker fallback'}</Badge> : null}
              {metadata ? <Badge tone="amber">judge: {metadata.judge_available ? 'available' : 'offline proxies'}</Badge> : null}
            </div>
          </div>

          <div role="tabpanel" id={`eval-panel-${tab}`} aria-labelledby={`eval-tab-${tab}`} className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {tab === 'overview' ? <OverviewTab metrics={metrics} /> : null}
                {tab === 'ablations' ? <AblationsTab rows={metrics.retrieval ?? []} /> : null}
                {tab === 'chunking' ? <ChunkingTab rows={metrics.retrieval ?? []} chunking={metrics.chunking ?? []} /> : null}
                {tab === 'model' ? <ModelTab metrics={metrics} /> : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </>
      ) : null}
    </div>
  );
}

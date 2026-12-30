import { animated, useTrail } from '@react-spring/web';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import {
  ArrowRight, ArrowUpRight, BarChart3, FileText, Gauge, ShieldCheck, Sparkles, Target,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppStatus } from '../../lib/app-context';
import { api } from '../../lib/api';
import { demoMetrics } from '../../lib/demo';
import { getRecentQueries, type RecentQuery } from '../../lib/recent';
import type { MetricsResponse } from '../../lib/types';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { buttonVariants } from '../ui/Button';
import { GsapCounter } from '../ui/CountUp';
import { PeepTile } from '../ui/OpenPeeps';

const SHORT: Record<string, string> = {
  semantic_dense: 'sem·dense', semantic_hybrid: 'sem·hybrid', semantic_hybrid_rerank: 'sem·rerank',
  fixed_dense: 'fix·dense', fixed_hybrid: 'fix·hybrid', fixed_hybrid_rerank: 'fix·rerank',
};
const tooltipStyle = { backgroundColor: 'rgba(11,16,38,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 11.5, color: '#e2e8f0' };

function relativeTime(at: number): string {
  const mins = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

interface Kpi {
  label: string;
  value: number;
  decimals: number;
  suffix: string;
  sub: string;
  icon: ReactNode;
  tone: string;
}

function KpiCard({ kpi }: { kpi: Kpi }) {
  return (
    <div className="glass relative overflow-hidden p-5">
      <div aria-hidden="true" className="absolute -right-10 -top-12 h-32 w-32 rounded-full bg-cyan-400/[0.08] blur-2xl" />
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">{kpi.label}</p>
        <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl border', kpi.tone)}>{kpi.icon}</span>
      </div>
      <p className="mt-3 font-mono text-[32px] leading-none tracking-[-0.04em] text-white">
        <GsapCounter value={kpi.value} decimals={kpi.decimals} suffix={kpi.suffix} duration={1.5} />
      </p>
      <p className="mt-3 text-[14px] leading-snug text-muted">{kpi.sub}</p>
    </div>
  );
}

export function Overview() {
  const { demo, health } = useAppStatus();
  const [metrics, setMetrics] = useState<MetricsResponse>(demoMetrics);
  const [recent, setRecent] = useState<RecentQuery[]>(() => getRecentQueries());
  const [recentRef] = useAutoAnimate<HTMLTableSectionElement>({ duration: 200 });

  useEffect(() => {
    setRecent(getRecentQueries());
    if (demo) { setMetrics(demoMetrics); return; }
    let cancelled = false;
    api.metrics().then((next) => { if (!cancelled && next.available) setMetrics(next); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [demo]);

  const overview = metrics.overview;
  const relevant = metrics.retrieval?.find((row) => row.config === (metrics.metadata?.main_config ?? 'semantic_hybrid_rerank'));
  const gen = metrics.generation;
  const latency = metrics.latency;
  const rows = metrics.retrieval ?? [];
  const model = metrics.prospect_model ?? metrics.model_metrics;
  const quality = rows.map((row) => ({ name: SHORT[row.config] ?? row.config, recall: row['recall@5'], mrr: row.mrr }));
  const lat = rows.map((row) => ({ name: SHORT[row.config] ?? row.config, p50: Math.round(row.p50_ms), p95: Math.round(row.p95_ms) }));

  const kpis: Kpi[] = [
    {
      label: 'Documents indexed', value: health?.corpus_docs ?? overview?.corpus_docs ?? 100, decimals: 0, suffix: '',
      sub: `${overview?.chunks_semantic ?? '—'} semantic chunks · ${overview?.chunks_fixed ?? '—'} fixed chunks`,
      icon: <FileText className="h-4 w-4" aria-hidden="true" />, tone: 'border-blue-400/25 bg-blue-500/10 text-blue-200',
    },
    {
      label: 'Recall@5', value: (relevant?.['recall@5'] ?? 0) * 100, decimals: 0, suffix: '%',
      sub: `semantic hybrid + rerank · MRR ${(relevant?.mrr ?? 0).toFixed(3)}`,
      icon: <Target className="h-4 w-4" aria-hidden="true" />, tone: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-200',
    },
    {
      label: 'Faithfulness (proxy)', value: (gen?.faithfulness ?? 0) * 100, decimals: Number.isInteger(Math.round((gen?.faithfulness ?? 0) * 1000) / 10) ? 0 : 1, suffix: '%',
      sub: `${gen?.citation_coverage ? Math.round(gen.citation_coverage * 100) : 0}% citation coverage · offline proxy`,
      icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />, tone: 'border-emerald-400/25 bg-emerald-400/10 text-success',
    },
    {
      label: 'p50 latency', value: latency?.p50_ms ?? 0, decimals: 0, suffix: ' ms',
      sub: `p95 ${Math.round(latency?.p95_ms ?? 0)} ms · $${Number.isInteger(latency?.cost_per_query_usd ?? 0) ? 0 : (latency?.cost_per_query_usd ?? 0).toFixed(2)} / query`,
      icon: <Gauge className="h-4 w-4" aria-hidden="true" />, tone: 'border-violet-400/25 bg-violet-400/10 text-violet-200',
    },
  ];
  const trail = useTrail(kpis.length, { from: { opacity: 0, y: 26 }, to: { opacity: 1, y: 0 }, config: { mass: 1, tension: 210, friction: 26 } });
  const bestMrr = Math.max(...rows.map((row) => row.mrr), 0);

  return (
    <div>
      <div className="glass relative mb-5 flex flex-col justify-between gap-5 overflow-hidden p-5 sm:flex-row sm:items-center sm:p-6">
        <div aria-hidden="true" className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-electric/20 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <PeepTile name="welcome" size="md" className="h-20 w-20" />
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-cyan-300/80">Commercial intelligence workspace</p>
            <h2 className="mt-1.5 text-[clamp(1.3rem,2.4vw,1.7rem)] font-semibold tracking-[-0.025em] text-white">Good to see you, analyst.</h2>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-muted">
              Ask a cited offer question, score a prospect or inspect the latest retrieval ablations. Everything here runs on synthetic data
              {demo ? ' and bundled demo samples' : ` with ${health?.embedder ?? 'all-MiniLM-L6-v2'} embeddings`}.
            </p>
          </div>
        </div>
        <div className="relative flex flex-wrap gap-2">
          <Link to="/dashboard/assistant" className={buttonVariants({ size: 'sm' })}>
            Ask Assistant <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link to="/dashboard/recommender" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Recommend offers
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, index) => (
          <animated.div key={kpi.label} style={trail[index]}>
            <KpiCard kpi={kpi} />
          </animated.div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="glass p-5 sm:p-6 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-white">Retrieval quality</h3>
              <p className="mt-0.5 font-mono text-[12.5px] text-muted">recall@5 and MRR · 39 answerable questions</p>
            </div>
            <Link to="/dashboard/evaluation" className="focus-ring inline-flex items-center gap-1 rounded-lg text-[13.5px] font-medium text-cyan-300 transition hover:text-cyan-200">
              Full evaluation <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="h-[250px] w-full" role="img" aria-label="Bar chart of recall at 5 and MRR by retrieval configuration. All six configurations reach recall at 5 of 1.0; semantic dense has the highest MRR.">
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

        <div className="space-y-4">
          <div className="glass p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Latency by config</h3>
                <p className="mt-0.5 font-mono text-[12.5px] text-muted">p50 / p95 ms · local CPU</p>
              </div>
              <BarChart3 className="h-4 w-4 text-muted" aria-hidden="true" />
            </div>
            <div className="h-[120px] w-full" role="img" aria-label="Bar chart of retrieval latency p50 and p95. Reranked configurations take longer than dense or hybrid.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lat} margin={{ top: 0, right: 0, left: -26, bottom: 0 }} barGap={2}>
                  <XAxis dataKey="name" hide />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} width={48} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value: number, name: string) => [`${value} ms`, name === 'p50' ? 'p50' : 'p95']} />
                  <Bar dataKey="p50" fill="#3B82F6" radius={[3, 3, 0, 0]} maxBarSize={12} />
                  <Bar dataKey="p95" fill="#A78BFA" radius={[3, 3, 0, 0]} maxBarSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="glass p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Propensity model</p>
                <p className="mt-1.5 font-mono text-[26px] leading-none tracking-[-0.03em] text-white">{model?.roc_auc ? model.roc_auc.toFixed(3) : '—'}</p>
                <p className="mt-1.5 font-mono text-[12.5px] text-muted">holdout ROC-AUC · Brier {model?.brier?.toFixed(3) ?? '—'}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10 text-violet-200"><Target className="h-4.5 w-4.5" aria-hidden="true" /></span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass mt-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-white">Recent queries</h3>
            <p className="mt-0.5 font-mono text-[12.5px] text-muted">latest assistant requests in this session · seeded with sample runs</p>
          </div>
          <Link to="/dashboard/assistant" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-8 px-3 text-cyan-200')}>
            New question <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-white/[0.06] font-mono text-[12px] uppercase tracking-[0.14em] text-muted">
                <th scope="col" className="px-5 py-3 font-medium">Query</th>
                <th scope="col" className="px-4 py-3 font-medium">Top source</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Citations</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Latency</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">When</th>
              </tr>
            </thead>
            <tbody ref={recentRef}>
              {recent.map((item) => (
                <tr key={item.id} className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
                  <td className="max-w-[380px] px-5 py-3.5"><p className="truncate text-text" title={item.question}>{item.question}</p></td>
                  <td className="px-4 py-3.5 font-mono text-[12.5px] text-cyan-200/85">{item.topDoc ?? '—'}</td>
                  <td className="px-4 py-3.5">
                    {item.guardrail
                      ? <Badge tone="amber" dot>Refused</Badge>
                      : <Badge tone={item.confidence === 'high' ? 'emerald' : item.confidence === 'medium' ? 'cyan' : 'neutral'} dot>{item.confidence} confidence</Badge>}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-[12.5px] text-text">{item.citations}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[12.5px] text-text">{item.latencyMs.toFixed(0)} ms</td>
                  <td className="px-5 py-3.5 text-right font-mono text-[12.5px] text-muted">{relativeTime(item.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 font-mono text-[12.5px] text-muted">
        Best MRR in the latest run: {bestMrr.toFixed(3)} · {metrics.metadata?.n_questions ?? 45} labelled questions · offline provider: {metrics.metadata?.provider ?? 'offline'}
      </p>
    </div>
  );
}

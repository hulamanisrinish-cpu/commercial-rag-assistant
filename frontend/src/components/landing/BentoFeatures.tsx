import { motion } from 'motion/react';
import {
  ArrowRight, BarChart3, Gauge, Layers, Search, ShieldCheck, SlidersHorizontal, Sparkles, Target,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { demoMetrics } from '../../lib/demo';
import { Spotlights } from './SpotlightIcon';
import { SpotlightCard } from '../ui/Card';
import { TextReveal } from '../ui/Text';

interface Feature {
  icon: ReactNode;
  title: string;
  copy: string;
  metric: string;
  className: string;
  visual: ReactNode;
  tone: string;
}

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className={feature.className}
    >
      <SpotlightCard glow={feature.tone} className="flex h-full flex-col p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.02] text-cyan-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            {feature.icon}
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[12.5px] text-text">{feature.metric}</span>
        </div>
        <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.02em] text-white">{feature.title}</h3>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">{feature.copy}</p>
        <div className="mt-6">{feature.visual}</div>
      </SpotlightCard>
    </motion.div>
  );
}

export function BentoFeatures() {
  const m = demoMetrics;
  const gen = m.generation;
  const latency = m.latency;
  const model = m.prospect_model ?? m.model_metrics;
  const overview = m.overview;

  const features: Feature[] = [
    {
      icon: <Search className="h-5 w-5" aria-hidden="true" />,
      title: 'Hybrid Retrieval',
      copy: 'Dense FAISS search for meaning and BM25 for exact names and numbers. Reciprocal rank fusion combines both lists, then metadata filters run before ranking.',
      metric: `recall@5 ${(m.retrieval?.[0]?.['recall@5'] ?? 1).toFixed(3)}`,
      className: 'lg:col-span-2',
      tone: 'rgba(34,211,238,0.16)',
      visual: (
        <div className="flex flex-wrap items-center gap-2 font-mono text-[12.5px]">
          {['FAISS · k=20', 'BM25 · k=20', 'RRF · k=60', 'top 12'].map((step, i) => (
            <span key={step} className="flex items-center gap-2">
              <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-text">{step}</span>
              {i < 3 ? <ArrowRight className="h-3 w-3 text-muted" aria-hidden="true" /> : null}
            </span>
          ))}
        </div>
      ),
    },
    {
      icon: <Layers className="h-5 w-5" aria-hidden="true" />,
      title: 'Cross-Encoder Reranking',
      copy: 'ms-marco MiniLM rescores the fused candidates by query–passage relevance. If weights are unavailable, score fusion takes over and the response says so.',
      metric: `p50 ${Math.round(latency?.p50_ms ?? 0)} ms`,
      className: '',
      tone: 'rgba(139,92,246,0.16)',
      visual: (
        <div className="space-y-2 font-mono text-[12.5px]">
          {[{ d: 'offer-001', v: 0.99 }, { d: 'industry-001', v: 0.84 }, { d: 'campaign-001', v: 0.61 }].map((row) => (
            <div key={row.d} className="flex items-center gap-2.5">
              <span className="w-20 shrink-0 text-muted">{row.d}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <span className="block h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${row.v * 100}%` }} />
              </span>
              <span className="w-8 text-right text-text">{row.v.toFixed(2)}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
      title: 'Citations & Guardrails',
      copy: 'Every factual sentence carries a [doc_id] citation that maps to a retrieved chunk. Out-of-scope questions and weak evidence get a clear refusal, not a guess.',
      metric: 'guardrail 1.000',
      className: '',
      tone: 'rgba(52,211,153,0.14)',
      visual: (
        <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] p-3">
          <p className="text-[13.5px] leading-relaxed text-text">“Every factual sentence must carry a citation.” <span className="font-mono text-[12.5px] text-success">[policy-003]</span></p>
          <p className="mt-1.5 font-mono text-[12.5px] text-muted">citation validation drops unsupported sentences</p>
        </div>
      ),
    },
    {
      icon: <Target className="h-5 w-5" aria-hidden="true" />,
      title: 'Prospect Scoring',
      copy: 'A calibrated logistic model scores 500 synthetic prospects, shows the top positive drivers per account and exports the filtered view to CSV.',
      metric: `ROC-AUC ${(model?.roc_auc ?? 0).toFixed(3)}`,
      className: '',
      tone: 'rgba(37,99,235,0.18)',
      visual: (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-electric via-cyan-400 to-success" />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[12.5px] text-muted"><span>low</span><span>medium</span><span>high</span></div>
          </div>
          <span className="font-mono text-sm text-cyan-200">0.78</span>
        </div>
      ),
    },
    {
      icon: <Gauge className="h-5 w-5" aria-hidden="true" />,
      title: 'RAGAS Evaluation',
      copy: '45 labelled questions, six retrieval configurations, chunking A/B, real latency and RAGAS-style proxies. Judge scores are omitted when no judge is configured; proxies are always labelled.',
      metric: '45 questions · 6 configs',
      className: 'lg:col-span-2',
      tone: 'rgba(34,211,238,0.14)',
      visual: (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            ['Faithfulness', gen?.faithfulness ?? 0, 'text-cyan-200'],
            ['Answer relevancy', gen?.answer_relevancy ?? 0, 'text-blue-200'],
            ['Context precision', gen?.context_precision ?? 0, 'text-violet-200'],
            ['Context recall', gen?.context_recall ?? 0, 'text-success'],
          ].map(([label, value, tone]) => (
            <div key={label as string} className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
              <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{label as string}</p>
              <p className={`mt-1.5 font-mono text-lg ${tone as string}`}>{Number(value).toFixed(3)}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />,
      title: 'Metadata Filtering',
      copy: 'Narrow retrieval before ranking by industry, spend category, company size or offer type. Filters also drive eligibility checks in answers.',
      metric: `${overview?.chunks_semantic ?? '—'} semantic chunks`,
      className: '',
      tone: 'rgba(251,191,36,0.12)',
      visual: (
        <div className="flex flex-wrap gap-1.5 font-mono text-[12.5px]">
          {['logistics', 'fuel', 'small', 'offer-001'].map((tag) => (
            <span key={tag} className="rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-2.5 py-1 text-cyan-100">{tag}</span>
          ))}
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-muted">+ filters</span>
        </div>
      ),
    },
  ];

  return (
    <section id="features" aria-labelledby="features-title" className="section-pad relative scroll-mt-24">
      <Spotlights />
      <div className="container-x relative z-10">
        <div className="max-w-3xl">
          <p className="eyebrow">Capabilities</p>
          <h2 id="features-title" className="mt-4 text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            <TextReveal text="Everything a commercial analyst needs, grounded in evidence." highlight={['grounded', 'evidence.']} />
          </h2>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-muted">
            Six connected capabilities take a question from raw corpus to a cited answer, an eligible offer shortlist and a measured quality signal.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => <FeatureCard key={feature.title} feature={feature} index={index} />)}
        </div>
      </div>
    </section>
  );
}

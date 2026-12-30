import { animate, stagger } from 'animejs';
import { ArrowRight, BookOpenText, ShieldCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { demoMetrics } from '../../lib/demo';
import { prefersReducedMotion } from '../../lib/utils';
import { AuroraBackground, Particles } from '../ui/Backgrounds';
import { buttonVariants, MagnetButton } from '../ui/Button';
import { GsapCounter } from '../ui/CountUp';
import { ShinyText, TextEffect } from '../ui/Text';
import { DashboardPreview } from './DashboardPreview';

export function Hero() {
  const svgRef = useRef<SVGSVGElement>(null);
  const gen = demoMetrics.generation;
  const latency = demoMetrics.latency;
  const overview = demoMetrics.overview;
  const relevant = demoMetrics.retrieval?.find((r) => r.config === (demoMetrics.metadata?.main_config ?? 'semantic_hybrid_rerank'));

  const stats = [
    { label: 'Documents indexed', value: overview?.corpus_docs ?? 100, decimals: 0, suffix: '', mono: 'semantic chunks ' + (overview?.chunks_semantic ?? '—') },
    { label: 'Recall@5', value: (relevant?.['recall@5'] ?? 1) * 100, decimals: 0, suffix: '%', mono: 'semantic · hybrid · rerank' },
    { label: 'Faithfulness proxy', value: (gen?.faithfulness ?? 1) * 100, decimals: 0, suffix: '%', mono: 'offline, cited sentences' },
    { label: 'p50 latency', value: Math.round(latency?.p50_ms ?? 579), decimals: 0, suffix: ' ms', mono: '$0 / query · local CPU' },
  ];

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || prefersReducedMotion()) return;
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('.hero-beam'));
    if (!paths.length) return;
    const animation = animate(paths, {
      strokeDashoffset: [1200, 0],
      duration: 2300,
      delay: stagger(180),
      ease: 'inOutSine',
    });
    return () => { animation.pause(); };
  }, []);

  return (
    <section className="relative overflow-hidden pb-16 pt-32 sm:pt-36 lg:pb-24 lg:pt-44" aria-labelledby="hero-title">
      <AuroraBackground />
      <Particles className="opacity-70" density={36} />
      <svg ref={svgRef} className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full opacity-70" viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="heroBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2563EB" stopOpacity="0" />
            <stop offset="0.3" stopColor="#2563EB" stopOpacity="0.85" />
            <stop offset="0.62" stopColor="#22D3EE" stopOpacity="0.95" />
            <stop offset="1" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="hero-beam" d="M-40 132 C 190 40, 330 164, 560 104 S 910 34, 1240 116" fill="none" stroke="url(#heroBeam)" strokeWidth="1.6" strokeDasharray="1200" strokeDashoffset="1200" />
        <path className="hero-beam" d="M-40 164 C 230 94, 420 188, 690 138 S 980 86, 1240 152" fill="none" stroke="url(#heroBeam)" strokeWidth="1.1" strokeDasharray="1200" strokeDashoffset="1200" opacity="0.65" />
        <path className="hero-beam" d="M-40 92 C 210 22, 390 112, 640 64 S 940 6, 1240 70" fill="none" stroke="url(#heroBeam)" strokeWidth="0.9" strokeDasharray="1200" strokeDashoffset="1200" opacity="0.45" />
      </svg>

      <div className="container-x relative z-10">
        <div className="grid min-w-0 grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-10">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.045] px-3.5 py-1.5 backdrop-blur-xl">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
              </span>
              <ShinyText className="font-mono text-[12px] font-medium uppercase tracking-[0.18em]">
                Gen AI · commercial offers · prospect intelligence
              </ShinyText>
            </div>

            <h1 id="hero-title" className="mt-6 text-[clamp(2.3rem,6.1vw,4.5rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text">
              <span className="block"><TextEffect text="Offer intelligence," per="word" /></span>
              <span className="mt-1 block"><TextEffect text="with receipts." per="word" delay={0.22} className="text-gradient" /></span>
            </h1>

            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-text/90 sm:text-[17px]">
              Ask offer questions, rank prospects and draft personalised pitches — with every claim cited back to a retrieved source chunk.
              No invented rates. No hallucinated terms. Built offline-first on a synthetic commercial corpus.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <MagnetButton>
                <Link to="/dashboard" className={buttonVariants({ size: 'lg' })}>
                  Launch Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </MagnetButton>
              <a href="#evaluation" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
                <BookOpenText className="h-4 w-4" aria-hidden="true" />
                See the evaluation
              </a>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[12.5px] text-muted">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Guardrail refusal tested</span>
              <span>100% synthetic data</span>
              <span>no paid API key required</span>
            </p>

            <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat, index) => (
                <div key={stat.label} className="glass relative flex flex-col overflow-hidden p-4">
                  <div aria-hidden="true" className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
                  <dt className="min-h-[2.4em] font-mono text-[12px] uppercase leading-snug tracking-[0.12em] text-muted">{stat.label}</dt>
                  <dd className="mt-2 font-mono text-[26px] leading-none tracking-[-0.03em] text-white">
                    <GsapCounter value={stat.value} decimals={stat.decimals} suffix={stat.suffix} duration={1.5 + index * 0.15} />
                  </dd>
                  <p className="mt-2 font-mono text-[12.5px] text-muted">{stat.mono}</p>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative min-w-0">
            <DashboardPreview />
          </div>
        </div>
      </div>
    </section>
  );
}

import { animate, stagger } from 'animejs';
import { BarChart3, Cpu, Database, Layers, Scissors, Search, Sparkles } from 'lucide-react';
import { createRef, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '../../lib/utils';
import { AnimatedBeam } from '../ui/AnimatedBeam';
import { TextReveal } from '../ui/Text';
import { Spotlights } from './SpotlightIcon';

const STEPS: { title: string; sub: string; icon: ReactNode; tone: string }[] = [
  { title: 'Ingest', sub: '100 synthetic Markdown docs', icon: <Database className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-blue-200 border-blue-400/25 bg-blue-500/10' },
  { title: 'Chunk', sub: 'Heading-aware sections', icon: <Scissors className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-cyan-200 border-cyan-400/25 bg-cyan-400/10' },
  { title: 'Embed', sub: 'all-MiniLM-L6-v2 · 384-d', icon: <Cpu className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-sky-200 border-sky-400/25 bg-sky-400/10' },
  { title: 'FAISS + BM25', sub: 'Dense + lexical indexes', icon: <Search className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-violet-200 border-violet-400/25 bg-violet-400/10' },
  { title: 'Rerank', sub: 'RRF k=60, cross-encoder', icon: <Layers className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-fuchsia-200 border-fuchsia-400/25 bg-fuchsia-400/10' },
  { title: 'LLM + Citations', sub: 'Extractive or provider', icon: <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-warning border-amber-400/25 bg-amber-400/10' },
  { title: 'Evaluation', sub: 'Metrics, ablations, plots', icon: <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />, tone: 'text-success border-emerald-400/25 bg-emerald-400/10' },
];

export function ArchitectureSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useMemo(() => STEPS.map(() => createRef<HTMLDivElement>()), []);
  const played = useRef(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = prefersReducedMotion();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const paths = section.querySelectorAll<SVGPathElement>('.arch-beam-base');
        if (reduced) {
          paths.forEach((path) => { path.style.strokeDashoffset = '0'; });
          played.current = true;
          return;
        }
        if (played.current || !paths.length) return;
        played.current = true;
        const animation = animate(Array.from(paths), {
          strokeDashoffset: [2000, 0],
          duration: 1500,
          delay: stagger(130),
          ease: 'inOutSine',
        });
        window.setTimeout(() => { animation.pause(); }, 3200);
      });
    }, { threshold: 0.25 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="architecture" ref={sectionRef} aria-labelledby="architecture-title" className="section-pad relative scroll-mt-24 overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/3 h-[420px] bg-gradient-to-r from-electric/10 via-transparent to-violet-500/10 blur-3xl" />
      <div className="container-x relative z-10">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">System architecture</p>
          <h2 id="architecture-title" className="mt-4 text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            <TextReveal text="From document to citation in seven deliberate steps." highlight={['citation']} />
          </h2>
          <p className="mt-5 text-[15.5px] leading-relaxed text-muted">
            The same pipeline runs in the API, the evaluation script and this page. Solid nodes are always on; beams show the retrieval path and draw once on scroll.
          </p>
        </div>

        <div className="glass relative mt-12 overflow-hidden p-4 sm:p-6 lg:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[12.5px] text-muted">
            <span>data flow →</span>
            <span>synthetic corpus · offline provider by default</span>
          </div>
          <div ref={containerRef} className="relative grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
            <div className="absolute inset-0 z-0 hidden xl:block" aria-hidden="true">
              {STEPS.slice(0, -1).map((_, i) => (
                <AnimatedBeam
                  key={i}
                  containerRef={containerRef}
                  fromRef={nodeRefs[i]}
                  toRef={nodeRefs[i + 1]}
                  delay={i * 0.22}
                  duration={2.6}
                />
              ))}
            </div>
            {STEPS.map((step, i) => (
              <div
                key={step.title}
                ref={nodeRefs[i]}
                className="group relative z-10 rounded-2xl border border-white/10 bg-ink-1/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/30"
              >
                <div className="flex items-center justify-between">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${step.tone}`}>{step.icon}</span>
                  <span className="font-mono text-[12.5px] text-muted">0{i + 1}</span>
                </div>
                <p className="mt-4 text-[14px] font-semibold tracking-[-0.01em] text-white">{step.title}</p>
                <p className="mt-1 text-[13.5px] leading-snug text-muted">{step.sub}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 border-t border-white/[0.07] pt-5 sm:grid-cols-3">
            {[
              ['Guardrail stage', 'Scope classifier runs before retrieval. Evidence threshold runs before generation.'],
              ['Provider fallback', 'Offline extractive composer by default; OpenAI or Gemini only when a key is configured.'],
              ['Artifacts', 'FAISS + BM25 indexes, chunks and model are rebuilt from scripts and ignored by git.'],
            ].map(([title, copy]) => (
              <div key={title} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-cyan-300/80">{title}</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Spotlights />
    </section>
  );
}

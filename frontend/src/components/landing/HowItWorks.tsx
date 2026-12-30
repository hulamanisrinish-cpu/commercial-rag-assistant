import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MessageSquare, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TextReveal } from '../ui/Text';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

const STEPS: { kicker: string; title: string; copy: string; bullets: string[]; icon: ReactNode; accent: string }[] = [
  {
    kicker: 'Step 01 · Ask',
    title: 'Ask in plain language.',
    copy: 'A question, optional metadata filters and a retrieval mode. The scope guardrail checks the request before any search runs.',
    bullets: ['filters: logistics · fuel · small', 'mode: hybrid_rerank', 'top_k = 5'],
    icon: <MessageSquare className="h-5 w-5" aria-hidden="true" />,
    accent: 'from-blue-500/25 to-blue-500/[0.02] text-blue-200',
  },
  {
    kicker: 'Step 02 · Retrieve',
    title: 'Retrieve, fuse, rerank.',
    copy: 'FAISS and BM25 each return candidates. Reciprocal rank fusion combines the ranked lists, then the cross-encoder reorders the top 12. Metadata filters apply before ranking.',
    bullets: ['FAISS k=20 + BM25 k=20', 'RRF with k=60', 'cross-encoder on top 12'],
    icon: <Search className="h-5 w-5" aria-hidden="true" />,
    accent: 'from-cyan-400/25 to-cyan-400/[0.02] text-cyan-200',
  },
  {
    kicker: 'Step 03 · Answer',
    title: 'Compose with citations, or refuse.',
    copy: 'The offline composer extracts sentences from the top chunk and places [doc_id] before each period. If the best evidence is below threshold, the assistant refuses instead of guessing.',
    bullets: ['[offer-001] on every factual sentence', 'confidence: high · medium · low', 'refusal when evidence is weak'],
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    accent: 'from-emerald-400/25 to-emerald-400/[0.02] text-success',
  },
];

function StepPanel({ index }: { index: number }) {
  const step = STEPS[index];
  return (
    <div className="grid gap-5">
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br ${step.accent}`}>{step.icon}</span>
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-cyan-300/80">{step.kicker}</p>
        <h3 className="mt-2 text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.03em] text-white">{step.title}</h3>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted">{step.copy}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {step.bullets.map((bullet) => (
          <span key={bullet} className="rounded-full border border-white/10 bg-white/[0.045] px-3 py-1.5 font-mono text-[12.5px] text-text">{bullet}</span>
        ))}
      </div>
    </div>
  );
}

export function HowItWorks() {
  const reduce = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduce || !wrapperRef.current) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const trigger = ScrollTrigger.create({
        trigger: wrapperRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => setActive(Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length))),
      });
      return () => trigger.kill();
    });
    return () => mm.revert();
  }, [reduce]);

  return (
    <section id="how-it-works" aria-labelledby="how-title" className="relative scroll-mt-24">
      <div className="container-x pt-20 sm:pt-24 lg:pt-32">
        <div className="max-w-3xl">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title" className="mt-4 text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            <TextReveal text="Three steps from question to cited answer." highlight={['cited']} />
          </h2>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-muted">
            On desktop, this section pins while you scroll through the steps. On mobile and with reduced motion, the steps stack as cards.
          </p>
        </div>
      </div>

      {!reduce ? (
        <div ref={wrapperRef} className="relative hidden lg:block lg:h-[260vh]">
          <div className="sticky top-0 flex h-screen items-center">
            <div className="container-x grid w-full grid-cols-[0.8fr_1.2fr] items-center gap-12">
              <div>
                <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted">Scroll progress</p>
                <p className="mt-3 font-mono text-[clamp(5rem,11vw,9rem)] leading-none tracking-[-0.06em] text-gradient" aria-hidden="true">
                  0{active + 1}
                </p>
                <div className="mt-4 flex gap-2" aria-hidden="true">
                  {STEPS.map((step, i) => (
                    <span key={step.title} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? 'w-12 bg-cyan-300' : 'w-6 bg-white/10'}`} />
                  ))}
                </div>
                <ul className="mt-8 space-y-2.5">
                  {STEPS.map((step, i) => (
                    <li key={step.title} className={`flex items-center gap-3 text-[14px] transition-colors duration-300 ${i === active ? 'text-white' : 'text-muted'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${i === active ? 'bg-cyan-300' : 'bg-ink-2'}`} aria-hidden="true" />
                      {step.kicker}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="glass-strong relative min-h-[360px] overflow-hidden p-8 sm:p-10">
                <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-electric/20 blur-3xl" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -18, filter: 'blur(6px)' }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="relative"
                  >
                    <StepPanel index={active} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className={`container-x mt-10 grid gap-4 pb-20 sm:pb-24 lg:pb-32 ${!reduce ? 'lg:hidden' : ''}`}>
        {STEPS.map((step, index) => (
          <motion.div
            key={step.title}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="glass p-6 sm:p-8"
          >
            <StepPanel index={index} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

import { animated, to, useSpring } from '@react-spring/web';
import { motion } from 'motion/react';
import { ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import type { PointerEvent } from 'react';

const BARS = [42, 58, 51, 74, 66, 86, 78, 94, 81, 99, 90, 104];

/** Hero dashboard mockup with React Spring 3D hover tilt. Decorative product preview. */
export function DashboardPreview() {
  const [styles, api] = useSpring(() => ({ rx: 2, ry: -4, sc: 1, config: { mass: 1, tension: 200, friction: 24 } }));
  const transform = to([styles.rx, styles.ry, styles.sc], (rx, ry, sc) => `perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    void api.start({ rx: (0.5 - py) * 8, ry: (px - 0.5) * 12, sc: 1.01 });
  };
  const onLeave = () => { void api.start({ rx: 2, ry: -4, sc: 1 }); };

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-[600px]" style={{ perspective: '1400px' }}>
      <div aria-hidden="true" className="absolute -inset-8 rounded-[40px] bg-gradient-to-tr from-electric/20 via-cyan-400/[0.08] to-violet-500/20 blur-3xl" />
      <animated.div
        role="img"
        aria-label="Preview of the Commercial RAG Assistant dashboard showing cited answers, KPIs and retrieval charts"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ transform, transformStyle: 'preserve-3d', willChange: 'transform' }}
        className="relative rounded-[26px] border border-white/[0.14] bg-ink-1/90 p-2.5 shadow-[0_50px_120px_-36px_rgba(37,99,235,0.55)] backdrop-blur-2xl"
      >
        <div className="overflow-hidden rounded-[20px] border border-white/[0.08] bg-gradient-to-b from-ink-2/80 to-ink-0/95">
          {/* window chrome */}
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-rose-400/80" />
              <span className="h-2 w-2 rounded-full bg-warning/80" />
              <span className="h-2 w-2 rounded-full bg-success/80" />
            </div>
            <div className="flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[12px] text-muted">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
              <span className="truncate">app.commercial-rag.local</span>
            </div>
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-[1.05fr_0.95fr]">
            <div className="min-w-0 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">Recall@5</p>
                  <p className="mt-1 font-mono text-xl text-text">1.000</p>
                  <p className="mt-1 text-[12px] leading-snug text-success">39 answerable questions</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">p50 latency</p>
                  <p className="mt-1 font-mono text-xl text-text">579<span className="ml-1 font-sans text-[13px] text-muted">ms</span></p>
                  <p className="mt-1 text-[12px] leading-snug text-cyan-300">local CPU · $0 / query</p>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">MRR by config</p>
                  <span className="shrink-0 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 font-mono text-[12px] text-cyan-200">live eval</span>
                </div>
                <div className="flex h-24 items-end gap-1.5" aria-hidden="true">
                  {BARS.map((h, i) => (
                    <motion.div
                      key={i}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${h}%` }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.25 + i * 0.04, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="flex-1 rounded-t-[4px] bg-gradient-to-t from-electric/70 via-cyan-400/70 to-cyan-300"
                      style={{ opacity: 0.55 + i * 0.035 }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex justify-between font-mono text-[12px] text-muted">
                  <span>semantic</span><span>fixed</span>
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2.5">
              <div className="rounded-xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.09] to-blue-500/[0.04] p-3">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-electric to-cyan-400 text-[#FFFFFF]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <p className="text-[12px] font-semibold text-text">Ask Assistant</p>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                  The card earns <span className="text-text">4% cashback on fuel up to $40,000/month</span> and carries a $0 annual fee.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {['offer-001', 'elig-003', 'campaign-001'].map((id) => (
                    <span key={id} className="rounded-md border border-cyan-400/20 bg-cyan-400/[0.08] px-2 py-0.5 font-mono text-[12px] text-cyan-200">{id}</span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 text-success">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-text">Guardrail: grounded</p>
                  <p className="font-mono text-[12px] leading-snug text-muted">accuracy 1.000 · 6/6 refusals</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/25 bg-violet-400/10 text-violet-300">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-text">Propensity model</p>
                  <p className="font-mono text-[12px] leading-snug text-muted">ROC-AUC 0.777 · 500 prospects</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </animated.div>
    </div>
  );
}

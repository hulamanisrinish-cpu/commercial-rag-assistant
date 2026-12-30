import { useRef, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export function GlassCard({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('glass', className)} {...props}>
      {children}
    </div>
  );
}

function trackPointer(event: PointerEvent<HTMLDivElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
  el.style.setProperty('--my', `${event.clientY - rect.top}px`);
}

/** React Bits style spotlight card with a pointer-tracked glow and border highlight. */
export function SpotlightCard({
  className, children, glow = 'rgba(34,211,238,0.14)', ...props
}: HTMLAttributes<HTMLDivElement> & { glow?: string }) {
  return (
    <div
      onPointerMove={trackPointer}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] backdrop-blur-xl transition-colors duration-300 hover:border-white/20',
        className,
      )}
      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)' }}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), ${glow}, transparent 65%)` }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/** Aceternity/Aura style glowing card with an animated gradient border. */
export function GlowingCard({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('moving-border rounded-2xl p-[1px]', className)} {...props}>
      <div className="relative h-full overflow-hidden rounded-[15px] bg-ink-1/95">{children}</div>
    </div>
  );
}

export function BorderBeam({ className, duration = 7, delay = 0 }: { className?: string; duration?: number; delay?: number }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]', className)}>
      <div
        className="absolute inset-[-1px] rounded-[inherit]"
        style={{
          padding: 1,
          background: 'conic-gradient(from var(--beam-angle), transparent 0deg, transparent 250deg, #22D3EE 300deg, #8B5CF6 330deg, transparent 360deg)',
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          animation: `beamRotate ${duration}s linear infinite`,
          animationDelay: `${delay}s`,
        }}
      />
      <style>{`@property --beam-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; } @keyframes beamRotate { to { --beam-angle: 360deg; } }`}</style>
    </div>
  );
}

/** Aceternity style background beams. Paths draw once on scroll, then stay visible. */
export function BackgroundBeams({ className, children }: { className?: string; children?: ReactNode }) {
  const paths = [
    'M-40 120 C 180 20, 320 220, 540 110 S 900 40, 1180 160',
    'M-40 240 C 200 140, 360 320, 620 210 S 940 150, 1220 280',
    'M-40 360 C 220 260, 420 440, 700 320 S 980 280, 1220 400',
  ];
  return (
    <div className={cn('relative overflow-hidden', className)}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1180 520" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="beamStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2563EB" stopOpacity="0" />
            <stop offset="0.35" stopColor="#2563EB" stopOpacity="0.55" />
            <stop offset="0.65" stopColor="#22D3EE" stopOpacity="0.6" />
            <stop offset="1" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {paths.map((d, i) => (
          <g key={d}>
            <path d={d} fill="none" stroke="url(#beamStroke)" strokeWidth={1.2} opacity={0.5} />
            <path d={d} fill="none" stroke="#67E8F9" strokeWidth={1.4} className="beam-flow" style={{ animationDelay: `${i * 0.9}s`, animationDuration: `${4 + i}s` }} />
          </g>
        ))}
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function MovingBorderPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('moving-border rounded-3xl p-[1px]', className)}>
      <div className="h-full rounded-[23px] bg-ink-1/90">{children}</div>
    </div>
  );
}

/** Decorative section divider. */
export function Divider() {
  return <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />;
}

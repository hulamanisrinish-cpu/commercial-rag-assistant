import { cn } from '../../lib/utils';

/** Magic UI style infinite marquee. Pauses on hover and stops for reduced-motion users. */
export function Marquee({ items, className, speed = 32 }: { items: string[]; className?: string; speed?: number }) {
  return (
    <div className={cn('marquee-mask group relative flex overflow-hidden', className)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-ink-0 to-transparent sm:w-28" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-ink-0 to-transparent sm:w-28" />
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]" style={{ animationDuration: `${speed}s` }}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex items-center gap-3 pr-3" aria-hidden={copy === 1}>
            {items.map((item) => (
              <li key={`${copy}-${item}`} className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 font-mono text-xs text-text backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-violet-400" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

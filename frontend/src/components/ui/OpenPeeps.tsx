import { cn } from '../../lib/utils';

const PEEP_FILES = {
  analyst: 'peep5.svg',
  strategist: 'peep9.svg',
  scientist: 'peep12.svg',
  welcome: 'peep18.svg',
  empty: 'peep24.svg',
  emptyAlt: 'peep30.svg',
  demo: 'peep1.svg',
} as const;

export type PeepName = keyof typeof PEEP_FILES;

/** Open Peeps illustrations by Pablo Stanley (CC0). Bundled in public/openpeeps. */
export function OpenPeeps({ name, className, alt = '' }: { name: PeepName; className?: string; alt?: string }) {
  return (
    <img
      src={`/openpeeps/${PEEP_FILES[name]}`}
      alt={alt}
      loading="lazy"
      draggable={false}
      className={cn('select-none object-contain', className)}
    />
  );
}

/** Illustration on a light hand-drawn paper tile so the black line art reads on the dark theme. */
export function PeepTile({ name, size = 'md', className, alt = '' }: { name: PeepName; size?: 'sm' | 'md' | 'lg'; className?: string; alt?: string }) {
  const box = size === 'sm' ? 'h-16 w-16 p-1.5' : size === 'lg' ? 'h-32 w-32 p-3' : 'h-24 w-24 p-2';
  return (
    <span className={cn('inline-flex shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-[#F8FAFC] via-[#FFFFFF] to-[#E2E8F0] shadow-[0_16px_40px_-20px_rgba(34,211,238,0.5)]', box, className)}>
      <OpenPeeps name={name} alt={alt} className="h-full w-full" />
    </span>
  );
}

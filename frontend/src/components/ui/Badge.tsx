import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[12px] font-medium uppercase tracking-[0.08em]',
  {
    variants: {
      tone: {
        neutral: 'border-white/10 bg-white/[0.05] text-text',
        cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-200',
        blue: 'border-blue-400/25 bg-blue-500/10 text-blue-200',
        violet: 'border-violet-400/25 bg-violet-500/10 text-violet-200',
        emerald: 'border-emerald-400/25 bg-emerald-400/10 text-success',
        amber: 'border-amber-400/25 bg-amber-400/10 text-warning',
        rose: 'border-rose-400/25 bg-rose-400/10 text-rose-200',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({ className, tone, dot = false, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

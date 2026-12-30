import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
}

/** Motion Primitives style animated tabs with a shared layout underline/pill. */
export function AnimatedTabs({
  tabs, active, onChange, className, idPrefix = 'tabs', ariaLabel,
}: { tabs: TabItem[]; active: string; onChange: (id: string) => void; className?: string; idPrefix?: string; ariaLabel?: string }) {
  const reduce = useReducedMotion();
  return (
    <div role="tablist" aria-label={ariaLabel ?? 'Section tabs'} className={cn('inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-white/10 bg-white/[0.035] p-1 backdrop-blur-xl', className)}>
      {tabs.map((tab) => {
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            id={`${idPrefix}-tab-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={cn(
              'focus-ring relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-200',
              selected ? 'text-white' : 'text-muted hover:text-text',
            )}
          >
            {selected ? (
              <motion.span
                layoutId={`${idPrefix}-active`}
                className="absolute inset-0 rounded-xl border border-cyan-400/25 bg-gradient-to-r from-blue-500/25 via-cyan-400/15 to-violet-500/25"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                aria-hidden="true"
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5">{tab.icon}{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

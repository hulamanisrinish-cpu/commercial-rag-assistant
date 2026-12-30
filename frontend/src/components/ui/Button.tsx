import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, useRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export const buttonVariants = cva(
  'btn-shimmer focus-ring inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary: 'bg-gradient-to-r from-electric to-blue-700 text-[#FFFFFF] shadow-[0_10px_32px_-14px_rgba(37,99,235,0.9)] hover:from-blue-600 hover:to-electric hover:shadow-[0_14px_40px_-12px_rgba(34,211,238,0.55)]',
        secondary: 'border border-white/10 bg-white/[0.05] text-text backdrop-blur-xl hover:border-white/20 hover:bg-white/[0.09] hover:shadow-[0_12px_32px_-18px_rgba(139,92,246,0.6)]',
        ghost: 'text-muted hover:bg-white/[0.06] hover:text-text',
        outline: 'border border-cyan-400/30 bg-cyan-400/[0.06] text-cyan-100 hover:border-cyan-300/50 hover:bg-cyan-400/10',
        danger: 'bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
      },
      size: {
        sm: 'h-9 px-3.5 text-[13.5px]',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-6 text-[15px]',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className, variant, size, type = 'button', ...props }, ref) {
  return <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});

/** React Bits style magnet button: children follow the pointer up to 6px with a soft spring back. */
export function MagnetButton({ children, className, strength = 6 }: { children: ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * strength * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * strength * 2;
    setOffset({ x, y });
  };
  return (
    <div
      ref={ref}
      className={cn('inline-flex will-change-transform', className)}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`, transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      onPointerMove={onMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
    >
      {children}
    </div>
  );
}

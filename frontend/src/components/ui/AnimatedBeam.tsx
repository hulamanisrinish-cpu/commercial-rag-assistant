import { useEffect, useId, useState, type RefObject } from 'react';
import { cn } from '../../lib/utils';

interface AnimatedBeamProps {
  containerRef: RefObject<HTMLDivElement>;
  fromRef: RefObject<HTMLDivElement>;
  toRef: RefObject<HTMLDivElement>;
  curvature?: number;
  delay?: number;
  duration?: number;
  className?: string;
  gradient?: [string, string, string];
}

/** Magic UI style animated beam between two elements. The base path is drawn by Anime.js in the parent section. */
export function AnimatedBeam({
  containerRef, fromRef, toRef, curvature = 0, delay = 0, duration = 3, className, gradient = ['#2563EB', '#22D3EE', '#8B5CF6'],
}: AnimatedBeamProps) {
  const rawId = useId();
  const id = `beam-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [path, setPath] = useState('');
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const update = () => {
      const container = containerRef.current;
      const from = fromRef.current;
      const to = toRef.current;
      if (!container || !from || !to) return;
      const cr = container.getBoundingClientRect();
      const fr = from.getBoundingClientRect();
      const tr = to.getBoundingClientRect();
      if (cr.width === 0 || cr.height === 0) return;
      const x1 = fr.left + fr.width / 2 - cr.left;
      const y1 = fr.top + fr.height / 2 - cr.top;
      const x2 = tr.left + tr.width / 2 - cr.left;
      const y2 = tr.top + tr.height / 2 - cr.top;
      const dx = x2 - x1;
      const c1x = x1 + dx * 0.42;
      const c2x = x1 + dx * 0.58;
      setPath(`M ${x1} ${y1} C ${c1x} ${y1 - curvature}, ${c2x} ${y2 - curvature}, ${x2} ${y2}`);
      setSize({ w: cr.width, h: cr.height });
    };
    update();
    const observer = new ResizeObserver(update);
    if (containerRef.current) observer.observe(containerRef.current);
    if (fromRef.current) observer.observe(fromRef.current);
    if (toRef.current) observer.observe(toRef.current);
    window.addEventListener('resize', update);
    return () => { observer.disconnect(); window.removeEventListener('resize', update); };
  }, [containerRef, fromRef, toRef, curvature]);

  if (!path || size.w === 0) return null;
  return (
    <svg
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible', className)}
      viewBox={`0 0 ${size.w} ${size.h}`}
      fill="none"
    >
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={gradient[0]} />
          <stop offset="50%" stopColor={gradient[1]} />
          <stop offset="100%" stopColor={gradient[2]} />
        </linearGradient>
      </defs>
      <path className="arch-beam-base" d={path} stroke={`url(#${id})`} strokeWidth={1.4} strokeLinecap="round" style={{ strokeDasharray: 2000, strokeDashoffset: 2000 }} />
      <path className="beam-flow" d={path} stroke={`url(#${id})`} strokeWidth={2.2} strokeLinecap="round" style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }} />
      <circle r={3} fill={gradient[1]}>
        <animateMotion dur={`${duration}s`} repeatCount="indefinite" begin={`${delay}s`} path={path} />
      </circle>
    </svg>
  );
}

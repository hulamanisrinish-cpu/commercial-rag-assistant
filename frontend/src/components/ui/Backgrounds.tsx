import { useEffect, useRef } from 'react';
import { cn, prefersReducedMotion } from '../../lib/utils';

/** React Bits / Aura style aurora background: layered blurred gradients over a subtle grid and noise. */
export function AuroraBackground({ className, grid = true, noise = true }: { className?: string; grid?: boolean; noise?: boolean }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute -left-[12%] -top-[20%] h-[520px] w-[520px] rounded-full bg-electric/[0.18] blur-[130px] animate-aurora" />
      <div className="absolute right-[-8%] top-[2%] h-[460px] w-[460px] rounded-full bg-cyan-400/[0.11] blur-[130px] animate-aurora" style={{ animationDelay: '-8s', animationDuration: '26s' }} />
      <div className="absolute bottom-[-28%] left-[28%] h-[500px] w-[620px] rounded-full bg-violet-500/[0.15] blur-[150px] animate-aurora" style={{ animationDelay: '-14s', animationDuration: '30s' }} />
      {grid ? <div className="absolute inset-0 grid-overlay" /> : null}
      {noise ? <div className="noise-overlay absolute inset-0" /> : null}
    </div>
  );
}

/** Magic UI style particle field drawn on canvas. Stops animation for reduced-motion users. */
export function Particles({ className, density = 54, interactive = true }: { className?: string; density?: number; interactive?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reduced = prefersReducedMotion();
    const pointer = { x: -9999, y: -9999 };
    const palette = ['#22D3EE', '#60A5FA', '#A78BFA', '#E5E7EB'];
    type Particle = { x: number; y: number; vx: number; vy: number; r: number; c: string; a: number };
    let particles: Particle[] = [];

    const build = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(density, Math.max(18, (width * height) / 19000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: 0.7 + Math.random() * 1.7,
        c: palette[Math.floor(Math.random() * palette.length)],
        a: 0.25 + Math.random() * 0.5,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!reduced) {
          if (interactive) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist2 = dx * dx + dy * dy;
            if (dist2 < 14000 && dist2 > 0.01) {
              const force = (1 - dist2 / 14000) * 0.35;
              p.x += (dx / Math.sqrt(dist2)) * force;
              p.y += (dy / Math.sqrt(dist2)) * force;
            }
          }
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = p.a;
        ctx.fill();
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const ddx = p.x - q.x;
          const ddy = p.y - q.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < 9000) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = '#60A5FA';
            ctx.globalAlpha = (1 - d2 / 9000) * 0.13;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = window.requestAnimationFrame(draw);
    };

    const onPointer = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onLeave = () => { pointer.x = -9999; pointer.y = -9999; };

    build();
    draw();
    const observer = new ResizeObserver(() => { build(); if (reduced) draw(); });
    observer.observe(wrap);
    if (interactive) {
      wrap.addEventListener('pointermove', onPointer);
      wrap.addEventListener('pointerleave', onLeave);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      wrap.removeEventListener('pointermove', onPointer);
      wrap.removeEventListener('pointerleave', onLeave);
    };
  }, [density, interactive]);

  return (
    <div ref={wrapRef} aria-hidden="true" className={cn('pointer-events-none absolute inset-0', className)}>
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}

/** Motion Primitives style cursor spotlight that follows the pointer on desktop only. */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return;
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let tx = window.innerWidth / 2;
    let ty = 180;
    let x = tx;
    let y = ty;
    const onMove = (event: PointerEvent) => { tx = event.clientX; ty = event.clientY; el.style.opacity = '1'; };
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      raf = window.requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    raf = window.requestAnimationFrame(tick);
    return () => { window.removeEventListener('pointermove', onMove); window.cancelAnimationFrame(raf); };
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[1] hidden h-[520px] w-[520px] rounded-full opacity-0 transition-opacity duration-500 md:block"
      style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.075), transparent 62%)' }}
    />
  );
}

export function GridBackground({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 grid-overlay', className)} />;
}

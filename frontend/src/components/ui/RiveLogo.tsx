import { useRive } from '@rive-app/react-canvas';
import { useEffect, useRef } from 'react';
import { cn, prefersReducedMotion } from '../../lib/utils';

function RiveCanvas({ src, className }: { src: string; className?: string }) {
  const { RiveComponent } = useRive({ src, autoplay: true, stateMachines: 'State Machine 1' });
  return <RiveComponent className={className} aria-hidden="true" />;
}

/** Canvas fallback used when no .riv file is configured. Draws an animated orbital mark at 60fps. */
function FallbackCanvas({ size, className }: { size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    const reduced = prefersReducedMotion();
    let raf = 0;
    const draw = (timeMs: number) => {
      const t = reduced ? 0.8 : timeMs / 1000;
      ctx.clearRect(0, 0, size, size);
      const c = size / 2;
      const r = size * 0.43;
      // rounded background tile
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, 'rgba(37,99,235,0.28)');
      bg.addColorStop(0.55, 'rgba(34,211,238,0.14)');
      bg.addColorStop(1, 'rgba(139,92,246,0.3)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(1, 1, size - 2, size - 2, size * 0.28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // orbiting arcs
      const arcColors = ['#22D3EE', '#60A5FA', '#A78BFA'];
      arcColors.forEach((color, i) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.4, size * 0.045);
        ctx.lineCap = 'round';
        const start = t * (0.9 + i * 0.35) + i * 2.1;
        ctx.arc(c, c, r - i * size * 0.085, start, start + Math.PI * (0.55 + i * 0.08));
        ctx.stroke();
      });
      // signal dot
      const angle = t * 1.4;
      ctx.beginPath();
      ctx.fillStyle = '#F8FAFC';
      ctx.arc(c + Math.cos(angle) * r, c + Math.sin(angle) * r, Math.max(1.6, size * 0.045), 0, Math.PI * 2);
      ctx.fill();
      // waveform bars
      ctx.strokeStyle = 'rgba(248,250,252,0.95)';
      ctx.lineWidth = Math.max(1.6, size * 0.055);
      ctx.lineCap = 'round';
      const bars = 3;
      for (let i = 0; i < bars; i += 1) {
        const amp = Math.sin(t * 2.2 + i * 1.3) * size * 0.035;
        const bx = c - size * 0.16 + i * size * 0.16;
        ctx.beginPath();
        ctx.moveTo(bx, c - size * 0.07 - amp);
        ctx.lineTo(bx, c + size * 0.07 + amp);
        ctx.stroke();
      }
      if (!reduced) raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [size]);
  return <canvas ref={ref} style={{ width: size, height: size }} className={cn('shrink-0', className)} aria-hidden="true" />;
}

/**
 * Animated brand mark.
 *
 * To use a real Rive asset, set VITE_RIVE_LOGO_SRC=/rive/your-logo.riv in frontend/.env.
 * The component then mounts the @rive-app/react-canvas runtime with state machine "State Machine 1".
 * Without an asset it renders the bundled canvas fallback above.
 */
export function RiveLogo({ size = 36, className, label = 'Commercial RAG Assistant' }: { size?: number; className?: string; label?: string }) {
  const src = (import.meta.env.VITE_RIVE_LOGO_SRC as string | undefined)?.trim();
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center', className)} role="img" aria-label={label}>
      {src ? <RiveCanvas src={src} className="h-full w-full" /> : <FallbackCanvas size={size} />}
    </span>
  );
}

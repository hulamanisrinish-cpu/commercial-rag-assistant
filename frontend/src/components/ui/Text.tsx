import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';

export function ShinyText({ children, className, speed = 3.6 }: { children: React.ReactNode; className?: string; speed?: number }) {
  return (
    <span
      className={cn('inline-block bg-clip-text text-transparent', className)}
      style={{
        backgroundImage: 'linear-gradient(110deg, #94a3b8 20%, #f8fafc 40%, #67e8f9 52%, #94a3b8 75%)',
        backgroundSize: '200% auto',
        animation: `shimmerBg ${speed}s linear infinite`,
      }}
    >
      {children}
    </span>
  );
}

export function GradientText({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn('text-gradient', className)}>{children}</span>;
}

/** Motion Primitives style per-word / per-character reveal. */
export function TextEffect({
  text, per = 'word', className, delay = 0, once = true,
}: { text: string; per?: 'word' | 'char'; className?: string; delay?: number; once?: boolean }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  const parts = per === 'word' ? text.split(' ') : Array.from(text);
  return (
    <motion.span
      className="inline-block"
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount: 0.35 }}
      transition={{ staggerChildren: per === 'word' ? 0.055 : 0.022, delayChildren: delay }}
      aria-label={text}
    >
      {parts.map((part, i) => (
        <motion.span
          key={`${part}-${i}`}
          aria-hidden="true"
          className={cn('inline-block will-change-transform', className)}
          variants={{
            hidden: { opacity: 0, y: '0.45em', filter: 'blur(8px)' },
            show: { opacity: 1, y: '0em', filter: 'blur(0px)', transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] } },
          }}
        >
          {part}
          {per === 'word' && i < parts.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </motion.span>
  );
}

/** Magic UI style text reveal for section headings. */
export function TextReveal({ text, className, highlight = [] }: { text: string; className?: string; highlight?: string[] }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  if (reduce) {
    return (
      <span className={className}>
        {words.map((w, i) => (
          <span key={`${w}-${i}`} className={highlight.some((h) => w.toLowerCase().includes(h.toLowerCase())) ? 'text-gradient' : undefined}>{w}{' '}</span>
        ))}
      </span>
    );
  }
  return (
    <motion.span
      className={cn('inline-block', className)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
      transition={{ staggerChildren: 0.045 }}
    >
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          className={cn('inline-block', highlight.some((h) => word.toLowerCase().includes(h.toLowerCase())) && 'text-gradient')}
          variants={{
            hidden: { opacity: 0, y: 18 },
            show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
          }}
        >
          {word}
          {i < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </motion.span>
  );
}

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&';
const SCRAMBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@';

/** React Bits style decrypt text: characters resolve from random glyphs on mount. */
export function DecryptText({ text, className, speed = 28, as: Tag = 'span' }: { text: string; className?: string; speed?: number; as?: 'span' | 'p' }) {
  const reduce = useReducedMotion();
  const [output, setOutput] = useState(() => (reduce ? text : text.replace(/[^\s]/g, '·')));

  useEffect(() => {
    if (reduce) { setOutput(text); return; }
    let frame = 0;
    const total = text.length + 14;
    const timer = window.setInterval(() => {
      frame += 1;
      const resolved = Math.max(0, Math.floor(((frame - 8) / Math.max(1, total - 8)) * text.length));
      const next = Array.from(text).map((ch, i) => {
        if (ch === ' ') return ' ';
        if (i < resolved) return ch;
        return i < resolved + 6 || frame < 8 ? SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }).join('');
      setOutput(next);
      if (frame >= total) { setOutput(text); window.clearInterval(timer); }
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, speed, reduce]);

  return <Tag className={className} aria-label={text}>{output}</Tag>;
}

import { animate } from 'animejs';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/utils';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

function formatValue(value: number, decimals: number, prefix: string, suffix: string): string {
  return `${prefix}${value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
}

interface CounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
  useScroll?: boolean;
  label?: string;
}

/** GSAP-driven number counter. With useScroll it starts once when scrolled into view. */
export function GsapCounter({ value, decimals = 0, prefix = '', suffix = '', duration = 1.6, className, useScroll = false, label }: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = formatValue(value, decimals, prefix, suffix);
      return;
    }
    const state = { val: 0 };
    el.textContent = formatValue(0, decimals, prefix, suffix);
    const ctx = gsap.context(() => {
      gsap.to(state, {
        val: value,
        duration,
        ease: 'power3.out',
        delay: useScroll ? 0.1 : 0,
        onUpdate: () => { el.textContent = formatValue(state.val, decimals, prefix, suffix); },
        scrollTrigger: useScroll ? { trigger: el, start: 'top 88%', once: true } : undefined,
      });
    });
    return () => ctx.revert();
  }, [value, decimals, prefix, suffix, duration, useScroll]);
  return <span ref={ref} className={className} aria-label={label ?? formatValue(value, decimals, prefix, suffix)}>{formatValue(value, decimals, prefix, suffix)}</span>;
}

/** Anime.js-driven number counter used for stat tiles and evaluation highlights. */
export function AnimeCounter({ value, decimals = 0, prefix = '', suffix = '', duration = 1600, className, label }: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = formatValue(value, decimals, prefix, suffix);
      return;
    }
    const state = { val: 0 };
    el.textContent = formatValue(0, decimals, prefix, suffix);
    const animation = animate(state, {
      val: value,
      duration,
      ease: 'outExpo',
      onUpdate: () => { el.textContent = formatValue(state.val, decimals, prefix, suffix); },
    });
    return () => { animation.pause(); };
  }, [value, decimals, prefix, suffix, duration]);
  return <span ref={ref} className={className} aria-label={label ?? formatValue(value, decimals, prefix, suffix)}>{formatValue(value, decimals, prefix, suffix)}</span>;
}

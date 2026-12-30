import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { ArchitectureSection } from '../components/landing/ArchitectureSection';
import { BentoFeatures } from '../components/landing/BentoFeatures';
import { CTAFooter } from '../components/landing/CTAFooter';
import { EvaluationHighlights } from '../components/landing/EvaluationHighlights';
import { Hero } from '../components/landing/Hero';
import { HowItWorks } from '../components/landing/HowItWorks';
import { MarqueeStrip } from '../components/landing/MarqueeStrip';
import { Navbar } from '../components/landing/Navbar';
import { UseCases } from '../components/landing/UseCases';
import { CursorGlow } from '../components/ui/Backgrounds';
import { prefersReducedMotion } from '../lib/utils';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

export default function Landing() {
  useEffect(() => {
    window.scrollTo(0, 0);
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 700);

    return () => {
      window.clearTimeout(refreshTimer);
      gsap.ticker.remove(raf);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-xl focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink-0">
        Skip to content
      </a>
      <CursorGlow />
      <Navbar />
      <main id="main-content">
        <Hero />
        <MarqueeStrip />
        <BentoFeatures />
        <ArchitectureSection />
        <EvaluationHighlights />
        <HowItWorks />
        <UseCases />
        <CTAFooter />
      </main>
    </div>
  );
}

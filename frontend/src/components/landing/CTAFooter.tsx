import { ArrowRight, ArrowUpRight, BookOpenText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants, MagnetButton } from '../ui/Button';
import { BackgroundBeams, MovingBorderPanel } from '../ui/Card';
import { PeepTile } from '../ui/OpenPeeps';
import { RiveLogo } from '../ui/RiveLogo';

const FOOTER_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Evaluation', href: '#evaluation' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Use cases', href: '#use-cases' },
];

export function CTAFooter() {
  return (
    <>
      <section aria-labelledby="cta-title" className="relative pb-20 pt-4 sm:pb-28">
        <div className="container-x">
          <MovingBorderPanel className="relative overflow-hidden">
            <BackgroundBeams className="relative px-6 py-14 sm:px-12 sm:py-20">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
              <div className="relative z-10 flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="eyebrow">Open the workspace</p>
                  <h2 id="cta-title" className="mt-4 text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white">
                    Put cited offer intelligence <span className="text-gradient">in front of your analysts.</span>
                  </h2>
                  <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-text/85">
                    Explore the six dashboard views with live data, or let the bundled demo mode carry the experience when the API is offline.
                    No sign-up. No paid API key. No real customer data.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <MagnetButton>
                      <Link to="/dashboard" className={buttonVariants({ size: 'lg' })}>
                        Launch Dashboard
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </MagnetButton>
                    <a href="http://127.0.0.1:8000/docs" target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
                      <BookOpenText className="h-4 w-4" aria-hidden="true" />
                      API reference
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="mt-4 font-mono text-[12.5px] text-muted">API docs open at 127.0.0.1:8000/docs when the backend is running.</p>
                </div>
                <div className="hidden shrink-0 items-end gap-3 sm:flex">
                  <PeepTile name="analyst" size="lg" className="rotate-[-4deg]" />
                  <PeepTile name="scientist" size="lg" className="translate-y-4 rotate-[3deg]" />
                </div>
              </div>
            </BackgroundBeams>
          </MovingBorderPanel>
        </div>
      </section>

      <footer className="border-t border-white/[0.07] bg-ink-0/70">
        <div className="container-x py-12">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr_0.8fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <RiveLogo size={34} />
                <div>
                  <p className="text-sm font-semibold text-white">Commercial RAG Assistant</p>
                  <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-muted">Offers · prospects · evaluation</p>
                </div>
              </div>
              <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-muted">
                A research-grade Gen AI portfolio project for commercial card marketing: hybrid retrieval, cited generation, prospect propensity and reproducible evaluation.
              </p>
              <p className="mt-4 inline-flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-[13.5px] leading-relaxed text-warning/85">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                Synthetic data. Not affiliated with American Express.
              </p>
            </div>
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-muted">Explore</p>
              <ul className="mt-4 space-y-2.5">
                {FOOTER_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="focus-ring rounded-md text-[13.5px] text-text transition hover:text-white">{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-muted">Workspace</p>
              <ul className="mt-4 space-y-2.5 text-[13.5px]">
                <li><Link to="/dashboard" className="focus-ring rounded-md text-text transition hover:text-white">Overview</Link></li>
                <li><Link to="/dashboard/assistant" className="focus-ring rounded-md text-text transition hover:text-white">Ask Assistant</Link></li>
                <li><Link to="/dashboard/recommender" className="focus-ring rounded-md text-text transition hover:text-white">Offer Recommender</Link></li>
                <li><Link to="/dashboard/prospects" className="focus-ring rounded-md text-text transition hover:text-white">Prospects</Link></li>
                <li><Link to="/dashboard/evaluation" className="focus-ring rounded-md text-text transition hover:text-white">Evaluation</Link></li>
                <li><Link to="/dashboard/corpus" className="focus-ring rounded-md text-text transition hover:text-white">Corpus Explorer</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center">
            <p className="font-mono text-[12.5px] text-muted">© 2026 Commercial RAG Assistant · MIT License · built for a Data Science (Gen AI) portfolio</p>
            <p className="font-mono text-[12.5px] text-muted">
              Illustrations: <a href="https://www.openpeeps.com" target="_blank" rel="noreferrer" className="underline decoration-muted/50 underline-offset-2 transition hover:text-text">Open Peeps</a> by Pablo Stanley (CC0)
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

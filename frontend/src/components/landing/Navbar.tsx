import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '../ui/Button';
import { RiveLogo } from '../ui/RiveLogo';
import { cn, prefersReducedMotion } from '../../lib/utils';

const LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Evaluation', href: '#evaluation' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Use cases', href: '#use-cases' },
];

function scrollToId(href: string) {
  const el = document.querySelector(href);
  if (el) el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <motion.nav
        aria-label="Primary"
        animate={{ height: scrolled ? 58 : 68 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className={cn(
          'container-x flex items-center justify-between rounded-2xl border px-2 backdrop-blur-2xl transition-colors duration-300 sm:px-8',
          scrolled ? 'border-white/[0.12] bg-ink-0/80 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)]' : 'border-white/[0.07] bg-ink-0/45',
        )}
      >
        <Link to="/" className="focus-ring flex items-center gap-2.5 rounded-xl" aria-label="Commercial RAG Assistant home" onClick={() => setOpen(false)}>
          <RiveLogo size={34} />
          <span className="flex flex-col leading-none">
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-white">Commercial RAG</span>
            <span className="mt-0.5 font-mono text-[12px] uppercase tracking-[0.2em] text-muted">Assistant</span>
          </span>
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={(event) => { event.preventDefault(); scrollToId(link.href); }}
                className="focus-ring rounded-lg px-3 py-2 text-[13.5px] font-medium text-text transition hover:bg-white/[0.06] hover:text-white"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link to="/dashboard" className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'hidden sm:inline-flex')}>
            Launch Dashboard
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-text lg:hidden"
          >
            {open ? <X className="h-4.5 w-4.5" aria-hidden="true" /> : <Menu className="h-4.5 w-4.5" aria-hidden="true" />}
          </button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="container-x mx-auto mt-2 rounded-2xl border border-white/10 bg-ink-1/95 p-3 shadow-2xl backdrop-blur-2xl lg:hidden"
          >
            <ul className="flex flex-col">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(event) => { event.preventDefault(); setOpen(false); scrollToId(link.href); }}
                    className="focus-ring block rounded-xl px-4 py-3 text-sm font-medium text-text transition hover:bg-white/[0.06]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <Link to="/dashboard" onClick={() => setOpen(false)} className={cn(buttonVariants({ size: 'md' }), 'mt-3 w-full')}>
              Launch Dashboard
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

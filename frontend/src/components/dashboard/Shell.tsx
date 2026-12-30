import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft, BarChart3, FileText, LayoutDashboard, Menu, MessageSquare, RefreshCw, Sparkles, Users, WifiOff, X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppStatus } from '../../lib/app-context';
import { cn } from '../../lib/utils';
import { buttonVariants } from '../ui/Button';
import { RiveLogo } from '../ui/RiveLogo';
import { PeepTile } from '../ui/OpenPeeps';

const NAV: { to: string; label: string; icon: ReactNode; end?: boolean; hint: string }[] = [
  { to: '/dashboard', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />, end: true, hint: 'KPIs and recent activity' },
  { to: '/dashboard/assistant', label: 'Ask Assistant', icon: <MessageSquare className="h-4 w-4" aria-hidden="true" />, hint: 'Cited answers' },
  { to: '/dashboard/recommender', label: 'Offer Recommender', icon: <Sparkles className="h-4 w-4" aria-hidden="true" />, hint: 'Ranked offers and pitch' },
  { to: '/dashboard/prospects', label: 'Prospects', icon: <Users className="h-4 w-4" aria-hidden="true" />, hint: 'Propensity scoring' },
  { to: '/dashboard/evaluation', label: 'Evaluation', icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />, hint: 'RAGAS proxies and ablations' },
  { to: '/dashboard/corpus', label: 'Corpus Explorer', icon: <FileText className="h-4 w-4" aria-hidden="true" />, hint: 'Documents and chunks' },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { health, demo } = useAppStatus();
  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="focus-ring flex items-center gap-2.5 rounded-xl px-2 py-1" aria-label="Back to landing page">
        <RiveLogo size={36} />
        <span className="flex flex-col leading-none">
          <span className="text-[14px] font-semibold tracking-[-0.01em] text-white">Commercial RAG</span>
          <span className="mt-1 font-mono text-[12px] uppercase tracking-[0.2em] text-muted">Assistant</span>
        </span>
      </Link>

      <p className="mt-8 px-3 font-mono text-[12px] uppercase tracking-[0.18em] text-muted">Workspace</p>
      <nav aria-label="Dashboard" className="mt-2 flex-1 space-y-1">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => cn(
              'focus-ring group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
              isActive ? 'text-white' : 'text-muted hover:bg-white/[0.04] hover:text-text',
            )}
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-xl border border-cyan-400/20 bg-gradient-to-r from-blue-500/20 via-cyan-400/10 to-transparent"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    aria-hidden="true"
                  />
                ) : null}
                <span className={cn('relative z-10 transition-colors', isActive ? 'text-cyan-300' : 'text-muted group-hover:text-text')}>{item.icon}</span>
                <span className="relative z-10 flex-1">{item.label}</span>
                {isActive ? <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-cyan-300" aria-hidden="true" /> : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 space-y-3">
        <div className={cn('rounded-2xl border p-3.5', demo ? 'border-amber-400/20 bg-amber-400/[0.06]' : 'border-emerald-400/20 bg-emerald-400/[0.05]')}>
          <p className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-text">
            <span className={cn('h-1.5 w-1.5 rounded-full', demo ? 'bg-amber-300' : 'bg-emerald-300')} aria-hidden="true" />
            {demo ? 'Demo mode' : 'Live API'}
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            {demo ? 'Backend offline. Bundled sample data is shown.' : `Local · ${health?.embedder ?? 'MiniLM'}`}
          </p>
          {!demo ? <p className="mt-1.5 truncate font-mono text-[12.5px] text-muted">{health?.reranker_fallback ? 'reranker: fallback fusion' : 'reranker: MiniLM L-6'}</p> : null}
        </div>
        <Link to="/" onClick={onNavigate} className="focus-ring flex items-center gap-2 rounded-xl px-3 py-2 text-[13.5px] text-muted transition hover:bg-white/[0.04] hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to landing page
        </Link>
        <p className="px-3 pb-1 font-mono text-[12.5px] leading-relaxed text-muted">Synthetic data. Not affiliated with American Express.</p>
      </div>
    </div>
  );
}

export function Shell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { demo, checking, refresh } = useAppStatus();

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const current = NAV.find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))) ?? NAV[0];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink-0">
      <a href="#dashboard-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-xl focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink-0">
        Skip to dashboard content
      </a>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -left-40 top-0 h-[420px] w-[420px] rounded-full bg-electric/10 blur-[130px]" />
        <div className="absolute right-0 top-1/3 h-[380px] w-[380px] rounded-full bg-violet-500/10 blur-[130px]" />
        <div className="absolute inset-0 grid-overlay opacity-50" />
        <div className="noise-overlay absolute inset-0" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-white/[0.07] bg-ink-1/65 px-4 py-5 backdrop-blur-2xl lg:block">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-ink-0/75 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: -290 }} animate={{ x: 0 }} exit={{ x: -290 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-white/10 bg-ink-1 px-4 py-5 shadow-2xl lg:hidden"
            >
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu" className="focus-ring absolute right-3 top-4 rounded-xl border border-white/10 bg-white/[0.05] p-2 text-text">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="relative z-10 min-w-0 lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.07] bg-ink-0/75 px-4 backdrop-blur-2xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="focus-ring inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-text lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-muted">Dashboard / {current.label}</p>
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-white">{current.hint}</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[13.5px] uppercase tracking-[0.1em]',
              demo ? 'border-amber-400/25 bg-amber-400/10 text-warning' : 'border-emerald-400/25 bg-emerald-400/10 text-success',
            )}>
              <span className={cn('h-1.5 w-1.5 rounded-full', demo ? 'bg-amber-300' : 'bg-emerald-300')} aria-hidden="true" />
              {demo ? 'Demo' : 'Live'}
            </span>
            {demo ? (
              <button type="button" onClick={() => void refresh()} className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'h-8 px-3')} disabled={checking}>
                <RefreshCw className={cn('h-3.5 w-3.5', checking && 'animate-spin')} aria-hidden="true" />
                <span className="hidden sm:inline">{checking ? 'Checking' : 'Retry backend'}</span>
              </button>
            ) : null}
          </div>
        </header>

        <AnimatePresence initial={false}>
          {demo ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-b border-amber-400/15 bg-amber-400/[0.055]"
            >
              <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                <div className="flex items-center gap-3">
                  <PeepTile name="demo" size="sm" className="h-11 w-11 rounded-xl p-1" />
                  <div>
                    <p className="flex items-center gap-2 text-[13.5px] font-medium text-warning">
                      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" /> Demo mode — backend is offline
                    </p>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-warning/70">
                      Showing bundled sample data from the last evaluation run. Chat and recommendations use labelled demo responses.
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => void refresh()} className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'shrink-0 border-amber-300/25 bg-amber-300/10 text-warning hover:bg-amber-300/20')} disabled={checking}>
                  <RefreshCw className={cn('h-3.5 w-3.5', checking && 'animate-spin')} aria-hidden="true" />
                  {checking ? 'Checking backend' : 'Retry connection'}
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <main id="dashboard-main" className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

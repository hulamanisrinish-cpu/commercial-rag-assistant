import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AskAssistant } from './components/dashboard/AskAssistant';
import { CorpusExplorer } from './components/dashboard/CorpusExplorer';
import { EvaluationView } from './components/dashboard/EvaluationView';
import { OfferRecommender } from './components/dashboard/OfferRecommender';
import { Overview } from './components/dashboard/Overview';
import { ProspectsView } from './components/dashboard/ProspectsView';
import { buttonVariants } from './components/ui/Button';
import { ToastProvider } from './components/ui/Toast';
import { AppStatusProvider } from './lib/app-context';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-cyan-300">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white">This page is outside the corpus.</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">The page you asked for does not exist. Go back to the landing page or open the dashboard.</p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className={buttonVariants({ size: 'md' })}>Landing page</Link>
        <Link to="/dashboard" className={buttonVariants({ variant: 'secondary', size: 'md' })}>Open dashboard</Link>
      </div>
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<Landing />} />
          <Route path="/dashboard" element={<Dashboard />}>
            <Route index element={<Overview />} />
            <Route path="assistant" element={<AskAssistant />} />
            <Route path="recommender" element={<OfferRecommender />} />
            <Route path="prospects" element={<ProspectsView />} />
            <Route path="evaluation" element={<EvaluationView />} />
            <Route path="corpus" element={<CorpusExplorer />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AppStatusProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AppStatusProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

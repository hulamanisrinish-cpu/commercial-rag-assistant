import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from './api';
import type { Health } from './types';

interface AppStatus {
  health: Health | null;
  demo: boolean;
  checking: boolean;
  refresh: () => Promise<void>;
}

const AppStatusContext = createContext<AppStatus>({ health: null, demo: false, checking: true, refresh: async () => undefined });

export function AppStatusProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [demo, setDemo] = useState(false);
  const [checking, setChecking] = useState(true);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const next = await api.health();
      if (!alive.current) return;
      setHealth(next);
      setDemo(false);
    } catch {
      if (!alive.current) return;
      setHealth(null);
      setDemo(true);
    } finally {
      if (alive.current) setChecking(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 45000);
    return () => { alive.current = false; window.clearInterval(timer); };
  }, [refresh]);

  const value = useMemo(() => ({ health, demo, checking, refresh }), [health, demo, checking, refresh]);
  return <AppStatusContext.Provider value={value}>{children}</AppStatusContext.Provider>;
}

export function useAppStatus(): AppStatus {
  return useContext(AppStatusContext);
}

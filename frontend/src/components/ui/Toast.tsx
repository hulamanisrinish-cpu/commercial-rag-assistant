import { useAutoAnimate } from '@formkit/auto-animate/react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface ToastOptions {
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'info';
}

interface ToastItem extends Required<Pick<ToastOptions, 'title' | 'variant'>> {
  id: number;
  description?: string;
}

const ToastContext = createContext<(options: ToastOptions) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' });
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const push = useCallback((options: ToastOptions) => {
    counter.current += 1;
    const id = counter.current;
    setToasts((items) => [...items.slice(-3), { id, title: options.title, description: options.description, variant: options.variant ?? 'info' }]);
    window.setTimeout(() => dismiss(id), 4600);
  }, [dismiss]);

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div ref={listRef} className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2.5" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const Icon = toast.variant === 'success' ? CheckCircle2 : toast.variant === 'error' ? AlertTriangle : Info;
          const tone = toast.variant === 'success' ? 'text-success' : toast.variant === 'error' ? 'text-rose-300' : 'text-cyan-300';
          return (
            <div key={toast.id} role="status" className="glass-strong pointer-events-auto flex items-start gap-3 p-4 shadow-2xl">
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">{toast.title}</p>
                {toast.description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p> : null}
              </div>
              <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss notification" className="focus-ring rounded-md p-1 text-muted transition hover:bg-white/10 hover:text-white">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

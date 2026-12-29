'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { cn, uid } from '@/lib/utils';

type Tone = 'success' | 'error' | 'info';
interface ToastItem {
  id: string;
  message: string;
  tone: Tone;
  action?: { label: string; onClick: () => void };
}

interface ToastApi {
  show: (message: string, opts?: { tone?: Tone; action?: ToastItem['action']; duration?: number }) => void;
}

const Ctx = createContext<ToastApi | null>(null);

const TONES: Record<Tone, { box: string; Icon: typeof Info }> = {
  success: { box: 'bg-success-bg text-success-fg border-success-fg/25', Icon: CheckCircle2 },
  error: { box: 'bg-danger-bg text-danger-fg border-danger-fg/25', Icon: AlertCircle },
  info: { box: 'bg-info-bg text-info-fg border-info-fg/25', Icon: Info },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: string) => {
    setItems((list) => list.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const show = useCallback<ToastApi['show']>(
    (message, opts = {}) => {
      const id = uid('toast');
      setItems((list) => [...list.slice(-2), { id, message, tone: opts.tone ?? 'success', action: opts.action }]);
      timers.current.set(id, setTimeout(() => dismiss(id), opts.duration ?? 5000));
    },
    [dismiss],
  );

  const api = useMemo(() => ({ show }), [show]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 px-4 pb-[calc(var(--safe-bottom)+84px)] md:pb-6 lg:items-end lg:px-6"
      >
        {items.map((t) => {
          const { box, Icon } = TONES[t.tone];
          return (
            <div
              key={t.id}
              role="status"
              className={cn('pointer-events-auto flex w-full max-w-md animate-pop items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg', box)}
            >
              <Icon size={18} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0 flex-1">{t.message}</span>
              {t.action && (
                <button
                  type="button"
                  className="shrink-0 rounded-md px-2 py-1 font-bold underline underline-offset-2 hover:bg-black/5"
                  onClick={() => {
                    t.action?.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button type="button" aria-label="Dismiss" className="shrink-0 rounded-md p-1 hover:bg-black/5" onClick={() => dismiss(t.id)}>
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

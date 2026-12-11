import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { errorTitle } from '../lib/api.js';

const ToastContext = createContext(() => {});

/**
 * toast('Saved')                         success message
 * toast(error, 'error')                  headline and message from an ApiError
 * toast(error, 'error', { title })       custom headline
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (input, tone = 'success', { title } = {}) => {
      const id = Math.random().toString(36).slice(2);
      const isError = input instanceof Error;
      const entry = {
        id,
        tone,
        title: title ?? (isError ? errorTitle(input) : null),
        message: isError ? input.message : String(input),
        requestId: isError ? input.requestId : undefined,
      };
      setToasts((list) => [...list.slice(-2), entry]);
      setTimeout(() => dismiss(id), tone === 'error' ? 8000 : 3500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[min(380px,calc(100vw-40px))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-lg border border-line-strong bg-card py-3 pl-4 pr-3 text-sm"
          >
            <span className={`absolute inset-y-0 left-0 w-[3px] ${t.tone === 'error' ? 'bg-red-400' : 'bg-emerald-400'}`} aria-hidden />
            {t.tone === 'error' ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-400" aria-hidden />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              {t.title && <p className="font-medium text-zinc-100">{t.title}</p>}
              <p className="leading-5 text-zinc-300">{t.message}</p>
              {t.requestId && <p className="mt-1 font-mono text-[11px] text-zinc-500">Reference: {t.requestId}</p>}
            </div>
            <button onClick={() => dismiss(t.id)} className="flex size-7 items-center justify-center rounded text-zinc-500 hover:bg-white/5 hover:text-zinc-200" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

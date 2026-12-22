import type { ReactNode } from 'react';
import { CheckCircle2, AlertCircle, X, Info, AlertTriangle } from 'lucide-react';
import { createStore, useStore } from '../utils/store';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

const TOAST_DURATION = 4000;
const toastStore = createStore<ToastMessage[]>([]);
const timers = new Map<string, number>();
let lastId = 0;

function dismiss(id: string) {
  window.clearTimeout(timers.get(id));
  timers.delete(id);
  if (toastStore.get().some((t) => t.id === id)) {
    toastStore.set((toasts) => toasts.filter((t) => t.id !== id));
  }
}

function show(message: string, type: ToastType) {
  // A counter, not crypto.randomUUID(): that only exists in secure contexts, and the dev server is also opened over LAN http.
  const id = `toast-${++lastId}`;
  toastStore.set((toasts) => [...toasts, { id, type, message }]);
  timers.set(id, window.setTimeout(() => dismiss(id), TOAST_DURATION));
}

export const toast = {
  success: (message: string) => show(message, 'success'),
  error: (message: string) => show(message, 'error'),
  warning: (message: string) => show(message, 'warning'),
  info: (message: string) => show(message, 'info'),
  dismiss,
};

const toastStyles: Record<ToastType, { container: string; icon: ReactNode }> = {
  success: {
    container: 'border-l-4 border-l-accent bg-canvas',
    icon: <CheckCircle2 className="text-accent shrink-0" aria-hidden="true" />,
  },
  error: {
    container: 'border-l-4 border-l-danger-500 bg-danger-50',
    icon: <AlertCircle className="text-danger-500 shrink-0" aria-hidden="true" />,
  },
  warning: {
    container: 'border-l-4 border-l-warning-500 bg-warning-50',
    icon: <AlertTriangle className="text-warning-500 shrink-0" aria-hidden="true" />,
  },
  info: {
    container: 'border-l-4 border-l-info-500 bg-info-50',
    icon: <Info className="text-info-500 shrink-0" aria-hidden="true" />,
  },
};

function Toast({ id, type, message }: ToastMessage) {
  const style = toastStyles[type];

  return (
    <div
      className={`border border-border shadow-lg rounded-control p-4 flex items-center gap-3 min-w-[min(18.75rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] pointer-events-auto transition duration-300 starting:opacity-0 starting:translate-x-8 motion-reduce:transition-none ${style.container}`}
    >
      {style.icon}
      <span className="text-sm font-medium text-ink flex-1">{message}</span>
      <button
        type="button"
        onClick={() => dismiss(id)}
        className="-m-1 rounded-small p-1 text-muted hover:text-ink transition-colors cursor-pointer"
        aria-label="Close"
      >
        <X className="size-[1em]" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Render once near the app root; `toast.*` can be called from anywhere. */
export function ToastContainer() {
  const toasts = useStore(toastStore);

  // Always mounted: screen readers only announce changes inside a live region that already exists.
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed inset-x-4 top-4 tab:top-auto tab:left-auto tab:right-4 tab:bottom-4 z-100 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => (
        <Toast key={t.id} {...t} />
      ))}
    </div>
  );
}

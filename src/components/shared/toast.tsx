import { useSyncExternalStore, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { CheckCircle2, AlertCircle, X, Info, AlertTriangle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

type ToastListener = () => void;

class ToastStore {
  private toasts: ToastMessage[] = [];
  private listeners = new Set<ToastListener>();
  private timeouts = new Map<string, number>();

  subscribe = (listener: ToastListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ToastMessage[] => {
    return this.toasts;
  };

  getServerSnapshot = (): ToastMessage[] => {
    return [];
  };

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  show(message: string, type: ToastType) {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = { id, type, message };

    this.toasts = [...this.toasts, newToast];
    this.notify();

    if (typeof window !== 'undefined') {
      const timeoutId = window.setTimeout(() => {
        this.dismiss(id);
      }, 4000);
      this.timeouts.set(id, timeoutId);
    }
  }

  dismiss = (id: string) => {
    const timeoutId = this.timeouts.get(id);
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      this.timeouts.delete(id);
    }

    if (this.toasts.some((t) => t.id === id)) {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.notify();
    }
  };
}

const toastStore = new ToastStore();

const toastStyles: Record<ToastType, { container: string; icon: ReactNode }> = {
  success: {
    container: 'border-l-4 border-l-gold bg-[#F4F1E6]',
    icon: <CheckCircle2 className="text-gold shrink-0" size={20} />,
  },
  error: {
    container: 'border-l-4 border-l-red-500 bg-red-50',
    icon: <AlertCircle className="text-red-500 shrink-0" size={20} />,
  },
  warning: {
    container: 'border-l-4 border-l-amber-500 bg-amber-50',
    icon: <AlertTriangle className="text-amber-500 shrink-0" size={20} />,
  },
  info: {
    container: 'border-l-4 border-l-blue-500 bg-blue-50',
    icon: <Info className="text-blue-500 shrink-0" size={20} />,
  },
};

export function ToastContainer() {
  const toasts = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.getSnapshot,
    toastStore.getServerSnapshot,
  );

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => {
        const style = toastStyles[t.type];
        return (
          <div
            key={t.id}
            role="status"
            className={`border border-border shadow-lg rounded-xl p-4 flex items-center gap-3 min-w-[300px] pointer-events-auto transform transition-all duration-300 animate-in slide-in-from-right-8 ${style.container}`}
          >
            {style.icon}
            <span className="text-sm font-medium text-ink flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => toastStore.dismiss(t.id)}
              className="text-muted hover:text-ink transition-colors focus:outline-none cursor-pointer"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

let isMounted = false;

function mountContainer() {
  if (isMounted || typeof window === 'undefined') return;
  const div = document.createElement('div');
  div.id = 'tonora-toast-container';
  document.body.appendChild(div);
  const root = createRoot(div);
  root.render(<ToastContainer />);
  isMounted = true;
}

function show(message: string, type: ToastType) {
  mountContainer();
  toastStore.show(message, type);
}

export const toast = {
  success: (message: string) => show(message, 'success'),
  error: (message: string) => show(message, 'error'),
  warning: (message: string) => show(message, 'warning'),
  info: (message: string) => show(message, 'info'),
  dismiss: (id: string) => toastStore.dismiss(id),
};

import { useState, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { CheckCircle2, AlertCircle, X, Info, AlertTriangle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

// PubSub mechanism
type Listener = (toast: ToastMessage) => void;
let listeners: Listener[] = [];

function subscribe(listener: Listener) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function publish(toast: ToastMessage) {
  listeners.forEach((l) => l(toast));
}

const toastStyles: Record<ToastType, { container: string; icon: ReactNode }> = {
  success: {
    container: 'border-l-4 border-l-gold bg-[#F4F1E6]', // Using tonora-cream as tinted background
    icon: <CheckCircle2 className="text-gold" size={20} />,
  },
  error: {
    container: 'border-l-4 border-l-red-500 bg-red-50',
    icon: <AlertCircle className="text-red-500" size={20} />,
  },
  warning: {
    container: 'border-l-4 border-l-amber-500 bg-amber-50',
    icon: <AlertTriangle className="text-amber-500" size={20} />,
  },
  info: {
    container: 'border-l-4 border-l-blue-500 bg-blue-50',
    icon: <Info className="text-blue-500" size={20} />,
  },
};

// Internal Toast Container Component
function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const unsubscribe = subscribe((toast) => {
      setToasts((prev) => [...prev, toast]);

      // Auto-remove after 4 seconds for better readability
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 4000);
    });
    return unsubscribe;
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const style = toastStyles[t.type];
        return (
          <div
            key={t.id}
            className={`border border-border shadow-lg rounded-xl p-4 flex items-center gap-3 min-w-[300px] pointer-events-auto transform transition-all duration-300 animate-in slide-in-from-right-8 ${style.container}`}
          >
            {style.icon}
            <span className="text-sm font-medium text-ink flex-1">{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              className="text-muted hover:text-ink transition-colors focus:outline-none"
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

// Ensure the container is mounted once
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

// Public API
function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function show(message: string, type: ToastType) {
  mountContainer();
  publish({ id: generateId(), type, message });
}

export const toast = {
  success: (message: string) => show(message, 'success'),
  error: (message: string) => show(message, 'error'),
  warning: (message: string) => show(message, 'warning'),
  info: (message: string) => show(message, 'info'),
};

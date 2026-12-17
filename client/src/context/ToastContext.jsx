import { createContext, useCallback, useContext, useState } from 'react';
import { CloseInkIcon, CompletedIcon, HighPriorityIcon } from '../components/SpiderIcons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, type = 'success', actionLabel, onAction, duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type, actionLabel, onAction }]);

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className="toast">
            <div className="toast-left">
              {toast.type === 'error' ? (
                <span style={{ color: 'var(--danger)', display: 'grid' }}>
                  <HighPriorityIcon size={16} />
                </span>
              ) : (
                <span style={{ color: 'var(--success)', display: 'grid' }}>
                  <CompletedIcon size={16} />
                </span>
              )}
              <span>{toast.message}</span>
            </div>
            <div className="toast-actions">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  className="toast-undo"
                  onClick={() => {
                    toast.onAction();
                    dismissToast(toast.id);
                  }}
                >
                  {toast.actionLabel}
                </button>
              )}
              <button
                type="button"
                className="icon-btn"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
              >
                <CloseInkIcon size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

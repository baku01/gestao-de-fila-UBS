import { useCallback, useEffect, useRef, useState } from 'react';

/** Toast único (com ação opcional, ex.: "Desfazer"). */
export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(0);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast((current) => (current ? { ...current, leaving: true } : current));
    timer.current = setTimeout(() => setToast(null), 180);
  }, []);

  const show = useCallback((message, action) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), message, action });
    timer.current = setTimeout(hide, action ? 6000 : 3500);
  }, [hide]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, show, hide };
}

export function ToastRegion({ toast, onHide }) {
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toast ? (
        <div key={toast.id} className={`toast${toast.leaving ? ' toast--out' : ''}`}>
          <p className="toast__msg">{toast.message}</p>
          {toast.action ? (
            <button
              className="toast__action"
              type="button"
              onClick={() => { onHide(); toast.action.onClick(); }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

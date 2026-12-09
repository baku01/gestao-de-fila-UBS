import { useEffect, useRef } from 'react';

/**
 * Wrapper do <dialog> nativo (modal acessível: foco preso, Esc fecha,
 * foco volta ao botão de origem). Clique no fundo escurecido fecha.
 */
export function Dialog({ open, onClose, className = '', children, ...rest }) {
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.classList.add('has-dialog');
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    const handleClose = () => {
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('has-dialog');
      onCloseRef.current?.();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  useEffect(() => () => {
    if (ref.current?.open) ref.current.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`.trim()}
      onPointerDown={(event) => { pressedBackdrop.current = event.target === ref.current; }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === ref.current) onCloseRef.current?.();
        pressedBackdrop.current = false;
      }}
      {...rest}
    >
      {open ? children : null}
    </dialog>
  );
}

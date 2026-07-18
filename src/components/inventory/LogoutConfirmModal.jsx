import { useEffect, useId } from 'react';

export default function LogoutConfirmModal({ open, onClose, onConfirm }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="inv-modal" role="presentation">
      <button type="button" className="inv-modal__backdrop" aria-label="Cerrar" onClick={onClose} />
      <div
        className="inv-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId}>Cerrar sesión</h2>
        <p className="inv-modal__lead">
          ¿Seguro que quieres cerrar sesión? Tendrás que iniciar sesión de nuevo para entrar al
          inventario.
        </p>
        <div className="inv-modal__actions">
          <button type="button" className="inv-btn inv-btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="inv-btn inv-btn--danger" onClick={onConfirm}>
            Sí, cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}

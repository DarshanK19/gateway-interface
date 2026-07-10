import { createPortal } from 'react-dom';
import './BaseModal.scss';

export default function BaseModal({ title, show, onClose, children, scope = 'panel', className = '', footer = null }) {
  if (!show) return null;

  const isPanel = scope === 'panel';
  const overlayClassName = isPanel ? 'modal-overlay--panel' : 'modal-overlay--global';

  const modalContent = (
    <div className={overlayClassName} onClick={onClose} role="presentation">
      <div className={`modal active ${className}`.trim()} onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <span>{title}</span>
            <button type="button" onClick={onClose} className="close modal-close" aria-label="Close modal">
              &times;
            </button>
          </div>
          <div className="modal-body">
            <div className="inner-content">{children}</div>
          </div>
          {footer ? <div className="modal-footer">{footer}</div> : null}
        </div>
      </div>
    </div>
  );

  if (isPanel && typeof document !== 'undefined') {
    const panelRoot = document.querySelector('.main-section');
    if (panelRoot) return createPortal(modalContent, panelRoot);
  }

  return modalContent;
}

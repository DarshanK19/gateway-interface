import './ConfirmationModal.scss';

export default function ConfirmationModal({ 
  show, 
  onClose, 
  title, 
  message, 
  confirmText = 'Confirm', 
  cancelText = 'Close', 
  onConfirm 
}) {
  if (!show) return null;

  return (
    <>
      <div className="overlay message-overlay zindex-big" onClick={onClose} role="presentation" />
      <div className="dialog-popup active" id="confirmation-modal" style={{ display: 'flex' }}>
        <div className="confirmation-popup">
          <div className="confirmation-payment">
            <h5>{title}</h5>
            <p>{message}</p>
          </div>
          <div className="confirmation-popup-container">
            <div className="confirmation-btn-row">
              <div className="confirmation-btn-col">
                <button type="button" className="close-confirmation-link dialogClose" onClick={onClose}>
                  {cancelText}
                </button>
              </div>
              {onConfirm && (
                <div className="confirmation-btn-col">
                  <button
                    type="button"
                    className="btn btn-fill dialogClose pageTarget"
                    onClick={() => {
                      onConfirm();
                      onClose();
                    }}
                  >
                    {confirmText}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

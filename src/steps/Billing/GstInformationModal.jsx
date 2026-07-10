import { createPortal } from 'react-dom';
import { useState, useEffect } from 'react';
import { useLabels } from '../../hooks/useLabels';

export default function GstInformationModal({
  show,
  values,
  onClose,
  onSave,
}) {
  const { getLabel } = useLabels();
  const [localValues, setLocalValues] = useState(values);
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (show) {
      setLocalValues(values);
      setLocalErrors({});
    }
  }, [show, values]);

  if (!show) return null;

  const handleSave = () => {
    const errors = {};
    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const entityRegex = /^[\p{L}0-9\s.,&'-]+$/u;

    if (!localValues.gstNumber || !localValues.gstNumber.trim()) {
      errors.gstNumber = 'enter_gst_number';
    } else if (!gstRegex.test(localValues.gstNumber)) {
      errors.gstNumber = 'invalid_gst_number';
    }

    if (!localValues.legalEntityName || !localValues.legalEntityName.trim()) {
      errors.legalEntityName = 'enter_legal_entity_name';
    } else if (!/[\p{L}]/u.test(localValues.legalEntityName.trim()) || !entityRegex.test(localValues.legalEntityName.trim())) {
      errors.legalEntityName = 'invalid_legal_entity_name';
    }

    setLocalErrors(errors);

    if (Object.keys(errors).length === 0) {
      onSave({
        ...localValues,
        legalEntityName: localValues.legalEntityName.trim()
      });
    }
  };

  const modal = (
    <div className="modal-overlay--panel" onClick={onClose} role="presentation">
      <div
        className="modal gst-information-modal active"
        id="gst-information-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gst-information-modal-title"
      >
        <div className="modal-content">
          <div className="modal-header" id="gst-information-modal-title">
            {getLabel('gst_information')}
            <button
              type="button"
              className="close gstModalClose"
              onClick={onClose}
              aria-label="Close GST Information"
            >
              &#x2715;
            </button>
          </div>
          <div className="modal-body">
            <div className="shipping-content inner-content">
              <div className="container">
                <div className="row">
                  <div className="col col-12">
                    <div className={`form-group${localValues.gstNumber ? ' active' : ''}${localErrors.gstNumber ? ' invalid' : ''}`}>
                      <input
                        className="form-control"
                        type="text"
                        placeholder=" "
                        id="gstNumber"
                        maxLength={15}
                        value={localValues.gstNumber}
                        onChange={(event) => {
                          setLocalValues(prev => ({ ...prev, gstNumber: event.target.value.toUpperCase().replace(/\s/g, '') }));
                          if (localErrors.gstNumber) setLocalErrors(prev => ({ ...prev, gstNumber: '' }));
                        }}
                      />
                      <label className="control-label" htmlFor="gstNumber">{getLabel('gst_number')}</label>
                      {localErrors.gstNumber && <div className="control-error error-text">{getLabel(localErrors.gstNumber)}</div>}
                    </div>
                  </div>
                  <div className="col col-12">
                    <div className={`form-group${localValues.legalEntityName ? ' active' : ''}${localErrors.legalEntityName ? ' invalid' : ''}`}>
                      <input
                        className="form-control"
                        type="text"
                        placeholder=" "
                        id="legalEntityName"
                        value={localValues.legalEntityName}
                        onChange={(event) => {
                          setLocalValues(prev => ({ ...prev, legalEntityName: event.target.value }));
                          if (localErrors.legalEntityName) setLocalErrors(prev => ({ ...prev, legalEntityName: '' }));
                        }}
                      />
                      <label className="control-label" htmlFor="legalEntityName">{getLabel('legal_entity_name')}</label>
                      {localErrors.legalEntityName && <div className="control-error error-text">{getLabel(localErrors.legalEntityName)}</div>}
                    </div>
                  </div>

                  <div className="error-spacer">
                    &nbsp;
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-fill btn-block btn-loading-effect modalClose gstModalClose"
              onClick={handleSave}
            >
              {getLabel('save_gst_details')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    const panelRoot = document.querySelector('.main-section');
    if (panelRoot) return createPortal(modal, panelRoot);
  }

  return modal;
}

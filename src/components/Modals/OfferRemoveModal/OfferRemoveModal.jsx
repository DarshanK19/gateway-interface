import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { resolveAssetUrl } from '../../../utils/sessionConfigHelpers';
import { getCurrencySymbol } from '../../../utils/currencyFormatter';

export default function OfferRemoveModal({ scope = 'panel' }) {
  const store = useCheckoutStore();
  const appliedOffer = store((state) => state.appliedOffer);
  const closeModal = store((state) => state.closeModal);
  const removeOffer = store((state) => state.removeOffer);
  
  const [expanded, setExpanded] = useState(false);
  const currency = store((state) => state.sessionData?.currency || 'INR');

  if (!appliedOffer) return null;

  const handleRemove = () => {
    removeOffer();
    closeModal();
  };

  const modalHtml = (
    <div className={scope === 'panel' ? "modal-overlay--panel" : "modal-overlay--global"} role="presentation" onClick={closeModal}>
      <div className="modal offer-remove-modal active" style={{ display: 'block' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <div className="offer-panel-title">
              <span className="btn-icon">
                <img src={resolveAssetUrl(appliedOffer.bankIcon || '/svg/netbanking/HDFC.svg')} className="hdfc-icon" alt="Bank" />
              </span>
              <span className="apply-cop-text btn-text">{appliedOffer.label || appliedOffer.code}</span>
            </div>
            <span className="close modalClose" onClick={closeModal}>&#x2715;</span>
          </div>
          <div className="modal-body">
            <div className="offer-details-scroll">
              <div className="offer-details">
                <div className="coupon-data">
                  <div className="coupon-data-title">
                    <p>{appliedOffer.description || `Use code ${appliedOffer.code} to get a discount.`}</p>
                    <button
                      type="button"
                      className="show-coupon-info primary-link show-text"
                      onClick={() => setExpanded(!expanded)}
                    >
                      View T&C
                    </button>
                  </div>
                  {expanded && (
                    <div className="hidden-content" style={{ display: 'block' }}>
                      <div className="hidden-content-all-data">
                        <div className="coupon-terms-title">
                          <strong>Terms & Conditions</strong>
                          <button type="button" className="less-text" onClick={() => setExpanded(false)}>&times;</button>
                        </div>
                        <ul>
                          <li>Offer valid twice per user per month</li>
                          <li>Maximum available discount is {getCurrencySymbol(currency)}100</li>
                          <li>Offer valid till 31st August, 2026</li>
                          <li>Offer valid on minimum order amount of {getCurrencySymbol(currency)}500</li>
                        </ul>
                      </div>
                      <span className="add-card-btn-bg primary-bg" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <div className="remove-btn-group coupon-top-content">
              <button
                type="button"
                className="btn btn-fill btn-loading-effect apply-cbtn"
                style={{ display: 'none' }}
              >
                Apply Offers
              </button>
              <button
                type="button"
                className="btn btn-fill btn-loading-effect offeremove-back"
                onClick={handleRemove}
              >
                Remove Offer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    const targetSelector = scope === 'panel' ? '.main-section' : '.wrapper';
    const root = document.querySelector(targetSelector) || document.body;
    return createPortal(modalHtml, root);
  }

  return modalHtml;
}

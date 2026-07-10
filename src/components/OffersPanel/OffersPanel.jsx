import { useState, useMemo } from 'react';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { resolveAssetUrl, CCAVENUE_PAYMENT_OPTION_MAP } from '../../utils/sessionConfigHelpers';
import { replaceCurrencySymbol } from '../../utils/currencyFormatter';
import { applyDiscountCoupon } from '../../api/offers';
import { isOfferValidForCard } from '../../utils/offerValidationHelpers';
import { MODAL_TYPES } from '../Modals/modalTypes';
import { useOffers } from '../../hooks/useOffers';
import './OffersPanel.scss';

export default function OffersPanel({ contextTitle }) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';

  const appliedOffer = store((state) => state.appliedOffer);
  const applyOffer = store((state) => state.applyOffer);
  const selectedPaymentMethod = store((state) => state.selectedPaymentMethod);
  const setSelectedPaymentMethod = store((state) => state.setSelectedPaymentMethod);
  const setCurrentStep = store((state) => state.setCurrentStep);
  const activeCardDetails = store((state) => state.activeCardDetails);

  const openModal = store((state) => state.openModal);
  
  // States migrated from Card.jsx
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [activeTab, setActiveTab] = useState('offers');
  const [expandedOffer, setExpandedOffer] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  
  const { availableOffers, availableCoupons } = useOffers();



  const filteredOffers = useMemo(() => {
    let validOffers = availableOffers || [];
    if (contextTitle && contextTitle !== "Payment Options") {
      const targetMethod = contextTitle.toUpperCase();
      validOffers = validOffers.filter(offer => {
        if (!offer.applicablePaymentMethods || offer.applicablePaymentMethods.length === 0) return true;
        return offer.applicablePaymentMethods.some(method => {
          const mapped = CCAVENUE_PAYMENT_OPTION_MAP[method] || method.toUpperCase();
          return mapped === targetMethod || mapped.includes(targetMethod);
        });
      });
    }
    return validOffers;
  }, [availableOffers, contextTitle]);

  const filteredCoupons = useMemo(() => {
    let validCoupons = availableCoupons || [];
    if (contextTitle && contextTitle !== "Payment Options") {
      const targetMethod = contextTitle.toUpperCase();
      validCoupons = validCoupons.filter(offer => {
        if (!offer.applicablePaymentMethods || offer.applicablePaymentMethods.length === 0) return true;
        return offer.applicablePaymentMethods.some(method => {
          const mapped = CCAVENUE_PAYMENT_OPTION_MAP[method] || method.toUpperCase();
          return mapped === targetMethod || mapped.includes(targetMethod);
        });
      });
    }
    return validCoupons;
  }, [availableCoupons, contextTitle]);

  const totalOffersCount = filteredOffers.length + filteredCoupons.length;
  if (totalOffersCount === 0 && !appliedOffer) return null;

  const getBestOffer = () => {
    const validOffers = [...filteredOffers, ...filteredCoupons];
    if (validOffers.length === 0) return null;

    return validOffers.reduce((best, current) => {
      const currentDiscount = parseFloat(current.discount) || 0;
      const bestDiscount = parseFloat(best.discount) || 0;
      return currentDiscount > bestDiscount ? current : best;
    }, validOffers[0]);
  };

  const bestOffer = !appliedOffer ? getBestOffer() : null;

  const getBestOfferText = () => {
    if (!bestOffer) return "Apply Coupons / Offers";
    const action = bestOffer.discountType === 'CASHBACK' ? 'Cashback' : 'Save';
    if (bestOffer.discount) {
      return `${action} ${replaceCurrencySymbol('₹', currency)}${bestOffer.discount} with ${bestOffer.heading || bestOffer.code}`;
    }
    return bestOffer.heading || bestOffer.code;
  };

  const handleApplyOffer = async (offerOrCode) => {
    const offer = typeof offerOrCode === 'string' 
      ? { code: offerOrCode, label: `Discount applied`, bankIcon: '/svg/netbanking/HDFC.svg' }
      : offerOrCode;

    if (selectedPaymentMethod === 'CARD' && activeCardDetails) {
      if (!isOfferValidForCard(activeCardDetails, offer)) {
        setShowCouponModal(false);
        openModal(MODAL_TYPES.OFFER_NOT_APPLICABLE_MODAL);
        return;
      }
    }

    const result = await applyDiscountCoupon({ code: offer.code });
    if (result && result.success) {
      let methodToSelect = selectedPaymentMethod;
      if (offer.applicablePaymentMethods && offer.applicablePaymentMethods.length > 0) {
        const frontendMethods = new Set();
        offer.applicablePaymentMethods.forEach(method => {
          const mapped = CCAVENUE_PAYMENT_OPTION_MAP[method] || method.toUpperCase();
          if (mapped) frontendMethods.add(mapped);
        });
        const uniqueMethods = Array.from(frontendMethods);
        
        if (selectedPaymentMethod && frontendMethods.has(selectedPaymentMethod)) {
          methodToSelect = selectedPaymentMethod;
        } else if (uniqueMethods.length > 0) {
          methodToSelect = uniqueMethods[0];
        }
      }

      setSelectedPaymentMethod(methodToSelect);

      applyOffer({ ...offer, paymentMethod: methodToSelect || selectedPaymentMethod });
      setShowCouponModal(false);
      setCurrentStep('PAYMENT_SELECTION');
      openModal('APPLIED_OFFER_SUCCESS');
    }
  };


  return (
    <>
      <div className="offers-panel">
        {/* Main Banner (Left) */}
        {appliedOffer ? (
          <button 
            type="button" 
            className="offers-btn btn-group btn offer-panel-discount arrow-animation promo-bg-active"
            onClick={() => openModal('OFFER_REMOVE_MODAL', { scope: 'panel' })}
          >
            <div className="offer-panel-title btn-panel">
              <span className="btn-icon">
                <img src={resolveAssetUrl(appliedOffer.bankIcon || '/svg/netbanking/HDFC.svg')} className="hdfc-icon" alt="Bank" />
              </span>
              <span className="btn-text primary-link">{appliedOffer.label || appliedOffer.code || appliedOffer.heading}</span>
            </div>
            <span className="btn-light-bg card-btn-bg"></span>
            <span className="offer-badge">
              <svg viewBox="0 0 48.36 48.36" width="26" height="26" className="badge-check">
                <use xlinkHref="#promotion-badge-check"></use>
              </svg>
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="offers-btn btn-group btn primary-link offer-panel-discount"
            onClick={() => bestOffer ? handleApplyOffer(bestOffer) : setShowCouponModal(true)}
          >
            <div className="offer-panel-title btn-panel">
              <span className="btn-icon">
                <svg viewBox="0 0 30 30" width="26" height="26" aria-hidden="true" className="percent-icon">
                  <use xlinkHref="#percentage-icon" />
                </svg>
              </span>
              <span className="btn-text">{getBestOfferText()}</span>
            </div>
            <span className="btn-light-bg card-btn-bg" />
          </button>
        )}

        {/* View All Button (Right) */}
        <button
          type="button"
          className="offers-btn btn-group btn primary-link offer-view-all"
          onClick={() => setShowCouponModal(true)}
        >
          <span className="btn-text">+{totalOffersCount}</span>
          <span className="offer-view-all-btn">View All</span>
          <span className="btn-light-bg card-btn-bg"></span>
          <small className="offers-btn-border-add"></small>
        </button>
      </div>

      {/* Migrated Modals */}
      {showCouponModal && (
        <div className="modal coupon-modal full-modal active" style={{ display: 'flex' }}>
          <div className="modal-content">
            <div className="modal-header">
              Apply Coupon / Offers
              <span className="close modalClose" onClick={() => setShowCouponModal(false)}>&#x2715;</span>
            </div>
            <div className="modal-body">
              <div className="inner-content">
                <div className="container">
                  <div className="coupon-available">
                    <div className="coupon-field-main">
                      <div className="coupon-field">
                        <div className={`form-group${couponCode ? ' active' : ''}`}>
                          <input
                            className="form-control coupon-control"
                            type="text"
                            placeholder=" "
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                          />
                          <label className="control-label">Enter Coupon Code</label>
                          <button
                            className="apply-btn btn btn-link"
                            disabled={!couponCode}
                            onClick={() => handleApplyOffer(couponCode)}
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="coupon-tab-container">
                      <div className="coupon-tab-list">
                        <button
                          type="button"
                          className={`coupon-tab-link ${activeTab === 'offers' ? 'active' : ''}`}
                          onClick={() => setActiveTab('offers')}
                        >
                          Offers
                        </button>
                        <button
                          type="button"
                          className={`coupon-tab-link ${activeTab === 'coupons' ? 'active' : ''}`}
                          onClick={() => setActiveTab('coupons')}
                        >
                          Coupons
                        </button>
                      </div>
                      <div className="coupon-tab-data-all">
                        <div className={`coupon-content ${activeTab === 'offers' ? 'active' : ''}`}>
                          {(!filteredOffers || filteredOffers.length === 0) ? (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                              No offers are available.
                            </div>
                          ) : (
                            filteredOffers
                              .filter(offer => !couponCode || offer.code.toLowerCase().includes(couponCode.toLowerCase()))
                              .map((offer, index) => (
                            <div key={`offer-${offer.id || offer.code}-${index}`} className="coupon-all-info">
                              <div className="coupon-top-content">
                                <span className="coupon-top-icon"><img src={resolveAssetUrl(offer.bankIcon)} alt={offer.bankName} /></span>
                                <span className="coupon-code">
                                  {offer.code}
                                  <span className="coupon-code-bg" />
                                  <span className="coupon-code-border" />
                                </span>
                                <button type="button" className="btn btn-fill" onClick={() => handleApplyOffer(offer)}>Apply</button>
                              </div>
                              <div className="coupon-data">
                                <p className="coupon-heading"><strong>{replaceCurrencySymbol(offer.heading, currency)}</strong></p>
                                <p>{replaceCurrencySymbol(offer.description, currency)}</p>
                                <button
                                  type="button"
                                  className="show-coupon-info primary-link show-text"
                                  onClick={() => setExpandedOffer(expandedOffer === offer.id ? null : offer.id)}
                                >
                                  View T&C
                                </button>
                                {expandedOffer === offer.id && (
                                  <div className="hidden-content" style={{ display: 'block' }}>
                                    <div className="hidden-content-all-data">
                                      <div className="coupon-terms-title">
                                        <strong>Terms & Conditions</strong>
                                        <button type="button" className="less-text" onClick={() => setExpandedOffer(null)}>&times;</button>
                                      </div>
                                      <ul>
                                        {offer.terms.map((term, i) => <li key={i}>{replaceCurrencySymbol(term, currency)}</li>)}
                                      </ul>
                                    </div>
                                    <span className="add-card-btn-bg primary-bg" />
                                  </div>
                                )}
                              </div>
                            </div>
                            ))
                          )}
                        </div>
                        <div className={`coupon-content ${activeTab === 'coupons' ? 'active' : ''}`}>
                          {(!filteredCoupons || filteredCoupons.length === 0) ? (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                              No coupons available.
                            </div>
                          ) : (
                            filteredCoupons
                              .filter(coupon => !couponCode || coupon.code.toLowerCase().includes(couponCode.toLowerCase()))
                              .map((coupon, index) => (
                            <div key={`coupon-${coupon.id || coupon.code}-${index}`} className="coupon-all-info">
                              <div className="coupon-top-content">
                                <span className="coupon-top-icon"><img src={resolveAssetUrl(coupon.bankIcon)} alt={coupon.bankName} /></span>
                                <span className="coupon-code">
                                  {coupon.code}
                                  <span className="coupon-code-bg" />
                                  <span className="coupon-code-border" />
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-fill"
                                  onClick={() => handleApplyOffer(coupon)}
                                >
                                  Apply
                                </button>
                              </div>
                              <div className="coupon-data">
                                <p className="coupon-heading"><strong>{replaceCurrencySymbol(coupon.heading, currency)}</strong></p>
                                <p>{replaceCurrencySymbol(coupon.description, currency)}</p>
                                <button
                                  type="button"
                                  className="show-coupon-info primary-link show-text"
                                  onClick={() => setExpandedOffer(expandedOffer === coupon.id ? null : coupon.id)}
                                >
                                  View T&C
                                </button>
                                {expandedOffer === coupon.id && (
                                  <div className="hidden-content" style={{ display: 'block' }}>
                                    <div className="hidden-content-all-data">
                                      <div className="coupon-terms-title">
                                        <strong>Terms & Conditions</strong>
                                        <button type="button" className="less-text" onClick={() => setExpandedOffer(null)}>&times;</button>
                                      </div>
                                      <ul>
                                        {coupon.terms.map((term, i) => <li key={i}>{replaceCurrencySymbol(term, currency)}</li>)}
                                      </ul>
                                    </div>
                                    <span className="add-card-btn-bg primary-bg" />
                                  </div>
                                )}
                              </div>
                            </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}



    </>
  );
}

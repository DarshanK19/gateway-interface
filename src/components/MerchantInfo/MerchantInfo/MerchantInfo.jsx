import { useEffect, useRef, useState, useMemo } from 'react';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { useQueryClient } from '@tanstack/react-query';
import { useLabels } from '../../../hooks/useLabels';
import { useOffers } from '../../../hooks/useOffers';
import Modal from '../../Modals/BaseModal/BaseModal';
import { MODAL_TYPES } from '../../Modals/modalTypes';
import DefaultPaymentArtwork from '../DefaultPaymentArtwork/DefaultPaymentArtwork';
import { formatAmount, getCurrencySymbol, replaceCurrencySymbol } from '../../../utils/currencyFormatter';
import './MerchantInfo.scss';
import LanguageModal from '../../Modals/LanguageModal/LanguageModal';
import { resolveAssetUrl, CCAVENUE_PAYMENT_OPTION_MAP } from '../../../utils/sessionConfigHelpers';
import { useOrderSummary } from '../../../hooks/useOrderSummary';
import { isOfferValidForCard } from '../../../utils/offerValidationHelpers';

// Legacy dummy offers removed

const pickFirst = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== '') || null;

export default function MerchantInfo({ statusData }) {
  const store = useCheckoutStore();
  const sessionDataFromStore = store((state) => state.sessionData);
  const uiConfigFromStore = store((state) => state.uiConfig);
  const language = store((state) => state.language);
  const setLanguage = store((state) => state.setLanguage);
  const { getLabel } = useLabels();
  const timer = store((state) => state.timer);
  const setTimer = store((state) => state.setTimer);
  const appliedOffer = store((state) => state.appliedOffer);
  const applyOffer = store((state) => state.applyOffer);
  const selectedPaymentMethod = store((state) => state.selectedPaymentMethod);
  const setSelectedPaymentMethod = store((state) => state.setSelectedPaymentMethod);
  const setCurrentStep = store((state) => state.setCurrentStep);
  const openModal = store((state) => state.openModal);
  const setSessionExpired = store((state) => state.setSessionExpired);
  const activeCardDetails = store((state) => state.activeCardDetails);
  const hasExpiredRef = useRef(false);


  const queryClient = useQueryClient();
  const cachedSessions = queryClient.getQueriesData({ queryKey: ['checkout-session'] });
  
  // Find the cached initial session
  const apiSessionData = useMemo(() => {
    if (!statusData) return null; // We are in CheckoutPage, rely on sessionDataFromStore
    if (!cachedSessions || cachedSessions.length === 0) return null;
    const match = cachedSessions.find(([, data]) => data?.merchantOrderNo && statusData?.merchantOrderNo && data.merchantOrderNo === statusData.merchantOrderNo);
    if (match) return match[1];
    
    const validSessions = cachedSessions.filter(([, data]) => data);
    return validSessions.length > 0 ? validSessions[validSessions.length - 1][1] : null;
  }, [cachedSessions, statusData]);

  const sessionData = useMemo(() => {
    // apiSessionData should only augment sessionDataFromStore in ResultPage, but sessionDataFromStore takes precedence
    const base = { ...apiSessionData, ...sessionDataFromStore };
    if (!statusData) return base;
    
    const merged = { ...base };
    const authoritativeKeys = ['status', 'state', 'transaction_date', 'transactionDate', 'amount', 'trackingId', 'tracking_id', 'transaction_id', 'order_status', 'orderStatus', 'paymentStatus', 'payment_status'];
    
    authoritativeKeys.forEach(key => {
      if (statusData[key] !== undefined && statusData[key] !== null && statusData[key] !== '') {
        merged[key] = statusData[key];
      }
    });
    
    return merged;
  }, [sessionDataFromStore, apiSessionData, statusData]);
  const uiConfig = sessionData?.uiConfig || uiConfigFromStore || {};
  const { availableOffers, availableCoupons } = useOffers();

  const [activeModal, setActiveModal] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponTab, setCouponTab] = useState('offers');
  const [expandedOfferCode, setExpandedOfferCode] = useState(null);

  const merchantName = pickFirst(
    sessionData?.merchant?.name,
    sessionData?.merchant_name,
    sessionData?.merchantName,
    'N/A'
  );
  const rawMerchantLogo = pickFirst(
    sessionData?.merchant?.logo,
    sessionData?.merchant_logo,
    sessionData?.merchantLogo,
    sessionData?.settingLogo,
    null
  );
  const merchantLogo = rawMerchantLogo && !/^https?:\/\//.test(rawMerchantLogo) && !rawMerchantLogo.startsWith('data:') && !rawMerchantLogo.startsWith('/')
    ? `https://qadashboard.ccavenue.com/ImgStore/Images/${rawMerchantLogo}`
    : rawMerchantLogo;
  const orderId = pickFirst(
    sessionData?.order_id,
    sessionData?.order_no,
    sessionData?.orderNo,
    sessionData?.merchantOrderNo,
    sessionData?.merchant_order_no,
    sessionData?.order?.merchantOrderNo,
    sessionData?.order?.order_id,
    'N/A'
  );
  const bookingId = pickFirst(
    sessionData?.booking_id,
    sessionData?.bookingId,
    sessionData?.merchant_order_id,
    sessionData?.merchantOrderId,
    null
  );
  const rawSupportedLanguages = sessionData?.supported_languages || [];
  const supportedLanguagesMap = new Map();
  (Array.isArray(rawSupportedLanguages) ? rawSupportedLanguages : [rawSupportedLanguages]).forEach(lang => {
    if (typeof lang === 'string') {
      supportedLanguagesMap.set(lang.toLowerCase(), lang.toUpperCase());
    } else if (lang?.languageCode) {
      let code = lang.languageCode;
      let name = lang.languageName || lang.languageCode.toUpperCase();

      if (code.toLowerCase() === 'zh-cn' || (code.toLowerCase() === 'zh' && lang.countryCode === 'CN')) {
        code = 'zh-CN';
        name = 'chinesesimplified';
      } else if (code.toLowerCase() === 'zh-tw' || (code.toLowerCase() === 'zh' && lang.countryCode === 'TW')) {
        code = 'zh-TW';
        name = 'chinesetraditional';
      } else {
        code = code.toLowerCase();
      }

      supportedLanguagesMap.set(code, name);
    } else if (lang?.languageName) {
      supportedLanguagesMap.set(lang.languageName.toLowerCase(), lang.languageName);
    }
  });
  if (supportedLanguagesMap.size === 0) {
    supportedLanguagesMap.set('en', 'English');
  }

  const supportedLanguages = Array.from(supportedLanguagesMap.entries()).map(([code, name]) => ({
    languageCode: code,
    languageName: name,
  }));
  const expiresAt = timer.expiresAt;
  const themeAsset = uiConfig?.theme?.asset || null;
  const securityBadge = uiConfig?.security_badge || 'Secured by';
  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';
  const total = formatAmount(sessionData?.pricing?.total || sessionData?.amount, currency, language);

  const summary = useOrderSummary(sessionData?.amount);
  const finalPayable = formatAmount(summary.totalPayableNum, currency, language);

  useEffect(() => {
    const FIFTEEN_MIN_MS = 15 * 60 * 1000;
    // eslint-disable-next-line react-hooks/purity
    const effectiveExpiresAt = expiresAt || new Date(Date.now() + FIFTEEN_MIN_MS).toISOString();

    if (!expiresAt) setTimer({ expiresAt: effectiveExpiresAt, remaining: FIFTEEN_MIN_MS });

    const updateTimer = () => {
      const now = Date.now();
      const expiry = new Date(effectiveExpiresAt).getTime();
      const remaining = Math.max(0, expiry - now);
      setTimer({ expiresAt: effectiveExpiresAt, remaining });

      if (remaining <= 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        setSessionExpired();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, setTimer, setSessionExpired]);

  const formatTime = (ms) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const handleLanguageToggle = () => {
    if (supportedLanguages.length < 2) return;
    setActiveModal('language');
  };

  const closeModal = () => setActiveModal(null);

  const handleApplyOffer = (offerOrCode) => {
    const offer = typeof offerOrCode === 'string' 
      ? { code: offerOrCode, label: `Discount applied`, bankIcon: '/svg/netbanking/HDFC.svg' }
      : offerOrCode;
    
    if (selectedPaymentMethod === 'CARD' && activeCardDetails) {
      if (!isOfferValidForCard(activeCardDetails, offer)) {
        setActiveModal(null);
        openModal(MODAL_TYPES.OFFER_NOT_APPLICABLE_MODAL);
        return;
      }
    }

    let methodToSelect = null;
    if (offer.applicablePaymentMethods && offer.applicablePaymentMethods.length > 0) {
      const frontendMethods = new Set();
      offer.applicablePaymentMethods.forEach(method => {
        const mapped = CCAVENUE_PAYMENT_OPTION_MAP[method];
        if (mapped) frontendMethods.add(mapped);
      });
      const uniqueMethods = Array.from(frontendMethods);
      if (uniqueMethods.length === 1) {
        methodToSelect = uniqueMethods[0];
      }
    }

    if (methodToSelect) {
      setSelectedPaymentMethod(methodToSelect);
    } else {
      setSelectedPaymentMethod(null);
    }

    applyOffer({ ...offer, paymentMethod: methodToSelect || selectedPaymentMethod });
    setActiveModal(null);
    setCurrentStep('PAYMENT_SELECTION');
    openModal(MODAL_TYPES.APPLIED_OFFER_SUCCESS);
  };

  return (
    <div className="info-content">
      <div className="timer-user-list">
        <div className="timer paymenttext-color">
          <svg viewBox="0 0 448 512" aria-hidden="true" className="paymenttext-color">
            <use xlinkHref="#timer-icon" />
          </svg>
          <strong id="timer_Transaction_Elm">
            {timer.remaining !== null ? formatTime(timer.remaining) : '00:00'}
          </strong>{' '}
          {getLabel('mins')}
        </div>
        <div className="user-group-action">
          <span className="language-action modalTarget paymenttext-color" data-target="#language-detail-modal" onClick={handleLanguageToggle} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleLanguageToggle(); }} role="button" tabIndex={0} aria-label="Toggle language">
            <span className="language-value">
              {language.split('-')[0].toUpperCase()} <i className="down-arrow" />
            </span>
          </span>
          <button type="button" className="shipping-ico modalTarget paymenttext-color" data-target="shopping-cart-details" title="View cart" aria-label="View cart" onClick={() => setActiveModal('cart')}>
            <svg viewBox="0 0 576 512" aria-hidden="true" className="paymenttext-color">
              <use xlinkHref="#svg-shipping-icon" />
            </svg>
          </button>
        </div>
        <div className="timer-bg" />
      </div>

      <div className="info-body">
        <div className="brand-with-info">
          <div className="brand-section">
            <div className="brand-logo">
              {merchantLogo ? (
                <img src={merchantLogo} alt={merchantName} />
              ) : (
                <span>
                  {merchantName
                    ?.split(' ')
                    .filter(Boolean)
                    .slice(0, 3)
                    .map((word) => word[0])
                    .join('')
                    .toUpperCase()}
                </span>
              )}
            </div>
            <div className="brand-name paymenttext-color">
              <span className="brand-md">{merchantName}</span>
              <span className="brand-xs">{merchantName.length > 20 ? merchantName.slice(0, 20) + '...' : merchantName}</span>
            </div>
          </div>

          <div className="info-with-marchant-param">
            <div className="info-details">
              <div className="order-section paymenttext-color">
                <span className="order-title">{getLabel('order_id')}</span>
                <span className="order-number">{orderId}</span>
              </div>
            </div>
            {bookingId && (
              <div
                className="merchant-param-section paymenttext-color arrow-animation"
                role="button"
                tabIndex={0}
                onClick={() => openModal(MODAL_TYPES.ADDITIONAL_INFO)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openModal(MODAL_TYPES.ADDITIONAL_INFO);
                  }
                }}
              >
                <span>{getLabel('booking_id')}: {bookingId}</span>
                <span className="arrow-right">
                  <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                    <g fillRule="evenodd">
                      <path className="line-arrow" d="M0 5h7" />
                      <path className="tip-arrow" d="M1 1l4 4-4 4" />
                    </g>
                  </svg>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="offers-with-total-pay">
          <div className={`promo-btn arrow-animation${appliedOffer ? ' applied' : ''}`}>
            <div className="promo-icon">
              <svg viewBox="0 0 30 30" width="24" height="24" className="paymenttext-color percent-icon">
                <use xlinkHref="#percentage-icon" />
              </svg>
              <svg viewBox="0 0 48.36 48.36" width="24" height="24" className="badge-check">
                <use xlinkHref="#promotion-badge-check" />
              </svg>
              <svg viewBox="0 0 24.89 22.84" width="18" className="error-offer-icon">
                <use xlinkHref="#error-message-offer" />
              </svg>
            </div>
            <div className="promo-info-main paymenttext-color">
              <button type="button" className="promo-info-offer modalTarget" data-target="#apply-coupon-modal" onClick={() => setActiveModal('coupon')} style={{ display: appliedOffer ? 'none' : '' }}>
                <span className="promo-btn-text">{getLabel('apply_coupons_offers')}</span>
                <span className="arrow-right">
                  <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                    <g fillRule="evenodd">
                      <path className="line-arrow" d="M0 5h7" />
                      <path className="tip-arrow" d="M1 1l4 4-4 4" />
                    </g>
                  </svg>
                </span>
              </button>
              {appliedOffer && (
                <div className="promo-code" style={{ display: 'flex', cursor: 'pointer' }} onClick={() => openModal(MODAL_TYPES.OFFER_REMOVE_MODAL, { scope: 'panel' })}>
                  <span className="promo-code-text">{appliedOffer.code}</span>
                  <span className="promo-close offer-remove">&times;</span>
                </div>
              )}
            </div>
            <span className="promo-bg" />
          </div>

          <button
            type="button"
            className="total-payable-section arrow-animation modalTarget"
            data-target="#order-summary-modal"
            onClick={() => openModal(MODAL_TYPES.ORDER_SUMMARY, { scope: 'panel', amountFallback: sessionData?.amount || total })}
          >
            <span className="total-payable">
              <span>{getLabel('order_summary')}</span>
              <span className="arrow-right">
                <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                  <g fillRule="evenodd">
                    <path className="line-arrow" d="M0 5h7" />
                    <path className="tip-arrow" d="M1 1l4 4-4 4" />
                  </g>
                </svg>
              </span>
            </span>
            <div className="total-amount-values">
              <span className="rupees-symbol"> {getCurrencySymbol(currency)} </span>
              <strong>
                <span id="hide" className="hide-text totalValue" />
              </strong>
              <span className="pay-amount-input">
                <label className="amount-value total-amount-payble">{finalPayable}</label>
              </span>
              <small className="apply-coupon-amount">
                <small className="rupees-symbol"> {getCurrencySymbol(currency)} </small>
              </small>
            </div>
          </button>
        </div>
      </div>

      <div className="info-footer">
        <div className="power-check paymenttext-color">
          <div className="power-by">
            <span>{securityBadge}</span>
            <span className="cc-logo">
              <svg viewBox="0 0 287.39 47.95" className="cc-logo-powerby">
                <use xlinkHref="#cc-logo-powerby" />
              </svg>
            </span>
          </div>
        </div>
        <div className="payment-artwork-shape">
          {themeAsset && (
            <img className="theme-artwork" src={themeAsset} alt="" aria-hidden="true" />
          )}
          {!themeAsset && <DefaultPaymentArtwork />}
          <span className="shape-bottom-bg" />
        </div>
      </div>

      <LanguageModal
        show={activeModal === 'language'}
        onClose={closeModal}
        supportedLanguages={supportedLanguages}
        language={language}
        setLanguage={setLanguage}
      />

      <Modal title="Apply Coupons / Offers" show={activeModal === 'coupon'} onClose={closeModal} scope="panel" className="coupon-modal">
        <div className="container">
          {availableOffers.length === 0 ? (
            <div className="no-coupon-available">
              <div className="coupon-icon">
                <svg viewBox="0 0 30 30" width="51" height="51" aria-hidden="true">
                  <use xlinkHref="#percentage-icon" />
                </svg>
              </div>
              <div className="coupons-title">No Coupon / Offers Available</div>
            </div>
          ) : null}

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
                    type="button"
                    className="apply-btn btn btn-link apply-button apply-coupon-btn"
                    disabled={!couponCode.trim()}
                    onClick={() => handleApplyOffer(couponCode)}
                  >
                    Apply
                  </button>
                  <div className="error-text">Enter Coupon Code</div>
                </div>
              </div>
            </div>

            <div className="coupon-tab-container">
              <div className="coupon-tab-list">
                <button
                  type="button"
                  className={`coupon-tab-link${couponTab === 'offers' ? ' active' : ''}`}
                  data-target="#offers"
                  onClick={() => setCouponTab('offers')}
                >
                  Offers
                </button>
                <button
                  type="button"
                  className={`coupon-tab-link${couponTab === 'coupons' ? ' active' : ''}`}
                  data-target="#coupons"
                  onClick={() => setCouponTab('coupons')}
                >
                  Coupons
                </button>
              </div>

              <div className="coupon-tab-data-all">
                <div className={`coupon-content${couponTab === 'offers' ? ' active' : ''}`} id="offers">
                  {(!availableOffers || availableOffers.length === 0) ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      No offers are available.
                    </div>
                  ) : (
                    availableOffers
                    .filter(offer => !couponCode || offer.code.toLowerCase().includes(couponCode.toLowerCase()))
                    .map((offer, index) => (
                    <div key={`offer-${offer.id || offer.code}-${index}`} className="coupon-all-info">
                      <div className="coupon-top-content">
                        {offer.bankIcon ? (
                          <span className="coupon-top-icon">
                            <img src={resolveAssetUrl(offer.bankIcon)} alt="" />
                          </span>
                        ) : null}
                        <span className="coupon-code">
                          {offer.code}
                          <span className="coupon-code-bg" />
                          <span className="coupon-code-border" />
                        </span>
                        <button type="button" className="apply-cbtn btn btn-fill" onClick={() => handleApplyOffer(offer)}>
                          Apply
                        </button>
                      </div>
                      <div className="coupon-data">
                        <p className="coupon-heading">
                          <strong>{replaceCurrencySymbol(offer.heading || offer.description || 'Offer available for this order', currency)}</strong>
                        </p>
                        {offer.description ? <p>{replaceCurrencySymbol(offer.description, currency)}</p> : null}
                        {offer.discount ? <p>Discount: <strong>{replaceCurrencySymbol(offer.discount, currency)}</strong></p> : null}

                        <button
                          type="button"
                          className="show-coupon-info primary-link show-text"
                          tabIndex={-1}
                          onClick={() => setExpandedOfferCode((prev) => (prev === offer.code ? null : offer.code))}
                        >
                          View T&amp;C
                        </button>

                        {expandedOfferCode === offer.code ? (
                          <div className="hidden-content" style={{ display: 'block' }}>
                            <div className="hidden-content-all-data">
                              <div className="coupon-terms-title">
                                <strong>Terms &amp; Conditions</strong>
                                <button
                                  type="button"
                                  className="less-text"
                                  tabIndex={-1}
                                  onClick={() => setExpandedOfferCode(null)}
                                >
                                  &times;
                                </button>
                              </div>
                              {Array.isArray(offer.terms) ? (
                                <ul>
                                  {offer.terms.map((t) => <li key={`${offer.code}-${t}`}>{replaceCurrencySymbol(t, currency)}</li>)}
                                </ul>
                              ) : Array.isArray(offer.termsText) ? (
                                offer.termsText.map((p) => <p key={`${offer.code}-${p}`}>{replaceCurrencySymbol(p, currency)}</p>)
                              ) : null}
                            </div>
                            <span className="add-card-btn-bg primary-bg" />
                          </div>
                        ) : null}
                      </div>
                    </div>
                    ))
                  )}
                </div>

                <div className={`coupon-content${couponTab === 'coupons' ? ' active' : ''}`} id="coupons">
                  {(!availableCoupons || availableCoupons.length === 0) ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      No coupons available.
                    </div>
                  ) : (
                    availableCoupons
                    .filter(offer => !couponCode || offer.code.toLowerCase().includes(couponCode.toLowerCase()))
                    .map((offer, index) => (
                    <div key={`coupon-${offer.id || offer.code}-${index}`} className="coupon-all-info">
                      <div className="coupon-top-content">
                        {offer.bankIcon ? (
                          <span className="coupon-top-icon">
                            <img src={resolveAssetUrl(offer.bankIcon)} alt="" />
                          </span>
                        ) : null}
                        <span className="coupon-code">
                          {offer.code}
                          <span className="coupon-code-bg" />
                          <span className="coupon-code-border" />
                        </span>
                        <button type="button" className="btn btn-fill" onClick={() => handleApplyOffer(offer)}>
                          Apply
                        </button>
                      </div>
                      <div className="coupon-data">
                        <p className="coupon-heading">
                          <strong>{replaceCurrencySymbol(offer.heading || offer.description || 'Coupon available for this order', currency)}</strong>
                        </p>
                        {offer.description ? <p>{replaceCurrencySymbol(offer.description, currency)}</p> : null}
                      </div>
                    </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal title="Shopping Cart" show={activeModal === 'cart'} onClose={closeModal} scope="panel" className="shopping-cart-modal">
        <div className="order-summary-modal">
          <div className="order-info"><span>Merchant</span><span>{merchantName}</span></div>
          <div className="order-info"><span>{getLabel('order_id')}</span><span>{orderId}</span></div>
          {bookingId ? <div className="order-info"><span>{getLabel('booking_id')}</span><span>{bookingId}</span></div> : null}
          <div className="total-payable-sec">
            <span className="total-payable">Payable</span>
            <div className="total-amount-values">{total}</div>
          </div>
        </div>
      </Modal>
    </div>
  );
}


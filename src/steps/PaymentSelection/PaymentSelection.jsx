import { useQuery } from '@tanstack/react-query';
import { createElement, useState, useEffect } from 'react';
import { client } from '../../api/client';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { getPaymentComponent } from '../../utils/paymentRegistry';
import { getAllowedPaymentMethods, getLeadIconForMethod, sessionConfig, CCAVENUE_PAYMENT_OPTION_MAP } from '../../utils/sessionConfigHelpers';
import { useOffers } from '../../hooks/useOffers';
import './PaymentSelection.scss';

const assetBaseUrl = import.meta.env.BASE_URL;

const resolveAssetUrl = (src) => {
  if (!src || typeof src !== 'string') return '';
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  if (src.startsWith(assetBaseUrl)) return src;
  if (src.startsWith('/')) return `${assetBaseUrl}${src.slice(1)}`;
  return `${assetBaseUrl}${src}`;
};



function ArrowRight() {
  return (
    <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
      <g fillRule="evenodd">
        <path className="line-arrow" d="M0 5h7" />
        <path className="tip-arrow" d="M1 1l4 4-4 4" />
      </g>
    </svg>
  );
}

export default function PaymentSelection({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSelectedPaymentMethod = store((state) => state.setSelectedPaymentMethod);
  const selectedPaymentMethod = store((state) => state.selectedPaymentMethod);
  const sessionData = store((state) => state.sessionData);
  const [activeMethod, setActiveMethod] = useState(selectedPaymentMethod);
  const [pendingMethod, setPendingMethod] = useState(null);
  const [error, setError] = useState('');
  const { availableOffers, availableCoupons } = useOffers();

  const getOfferCountForMethod = (methodId) => {
    const targetMethod = methodId.toUpperCase();
    let count = 0;
    
    const countValid = (list) => {
      (list || []).forEach(offer => {
        if (!offer.applicablePaymentMethods || offer.applicablePaymentMethods.length === 0) {
          count++;
          return;
        }
        const isApplicable = offer.applicablePaymentMethods.some(method => {
          const mapped = CCAVENUE_PAYMENT_OPTION_MAP[method] || method.toUpperCase();
          return mapped === targetMethod || mapped.includes(targetMethod);
        });
        if (isApplicable) count++;
      });
    };
    
    countValid(availableOffers);
    countValid(availableCoupons);
    return count;
  };

  const getDynamicIconsForMethod = (methodId) => {
    const infoList = sessionData?.paymentOptionInfoList;

    if (!infoList) {
      const staticMethod = sessionConfig.paymentMethods.find(m => m.id === methodId);
      return staticMethod?.icons || [];
    }

    const matchedIcons = new Set();
    
    infoList.forEach(info => {
      const internalId = CCAVENUE_PAYMENT_OPTION_MAP[info.payOptType] || info.payOptType?.toUpperCase();
      if (internalId === methodId && Array.isArray(info.supportedPaymentIcons)) {
        info.supportedPaymentIcons.forEach(icon => matchedIcons.add(icon));
      }
    });

    const iconsArray = Array.from(matchedIcons);

    return iconsArray.map(iconName => {
      const lower = iconName.toLowerCase();
      if (methodId === 'CARD') {
        if (lower === 'amex') return '/svg/cards/AMEX.svg';
        return `/svg/cards/${lower}.svg`;
      }
      if (methodId === 'NETBANKING') {
        return `/svg/netbanking/${iconName}.svg`;
      }
      if (methodId === 'UPI') {
        return `/svg/upi/${lower}.svg`;
      }
      if (methodId === 'WALLET') {
        return `/svg/wallet/${lower}.svg`;
      }
      return '';
    }).filter(Boolean);
  };

  const methodsQuery = useQuery({
    queryKey: ['payment-methods', sessionId],
    queryFn: () => client.get(`/session/${sessionId}/payment-methods`),
    enabled: !!sessionId && !(sessionData?.paymentOptionInfoList || sessionData?.paymentOptionList),
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60,
    retry: 1,
    initialData: { methods: getAllowedPaymentMethods() },
  });

  const methods = getAllowedPaymentMethods(sessionData?.paymentOptionInfoList || sessionData?.paymentOptionList || methodsQuery.data?.methods);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveMethod(selectedPaymentMethod);
  }, [selectedPaymentMethod]);

  const handleMethodSelect = (key) => {
    setError('');
    setSelectedPaymentMethod(key);
    setPendingMethod(key);
    if (!getPaymentComponent(key)) {
      setError('This payment option is not available yet.');
      return;
    }
    setActiveMethod(key);
  };

  const PaymentComponent = getPaymentComponent(activeMethod);

  if (activeMethod && PaymentComponent) {
    return createElement(PaymentComponent, { sessionId, onBack: () => setSelectedPaymentMethod(null) });
  }

  const visibleMethods = sessionConfig.paymentMethods.filter((method) => methods.includes(method.id));
  const formattedAmount = sessionData?.pricing?.total ?? sessionData?.amount ?? '';

  const totalOffersCount = (availableOffers?.length || 0) + (availableCoupons?.length || 0);
  const hasOffers = totalOffersCount > 0;

  return (
    <div className={`main-template payment-option ${hasOffers ? 'available-offer' : ''}`}>
      <CheckoutHeader title="Payment Options" />
      <div className="main-body">
        <div className="inner">
          <div className="payment-content inner-content">
            <div className="container">
              {visibleMethods.map((method) => {
                const offerCount = getOfferCountForMethod(method.id);
                const dynamicIcons = getDynamicIconsForMethod(method.id);
                return (
                <div key={method.id} className={`payment-types${pendingMethod === method.id ? ' active' : ''}`}>
                  <button
                    id={`payment-option-${method.id}`}
                    type="button"
                    className="payment-options arrow-animation"
                    onClick={() => handleMethodSelect(method.id)}
                  >
                    <span className="payment-icon">
                      {method.icon && method.icon.startsWith('svg-') ? (
                        <svg viewBox="0 0 26 26" aria-hidden="true" className="brand-color" width="26" height="26">
                          <use xlinkHref={`#${method.icon}`} />
                        </svg>
                      ) : (
                        <img
                          src={resolveAssetUrl(method.icon || getLeadIconForMethod(method))}
                          alt=""
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="title-heading">{method.label}</span>
                    <span className="apply-offer" style={{ visibility: offerCount > 0 ? 'visible' : 'hidden' }}>
                      <svg viewBox="0 0 30 30" width="14" height="14" aria-hidden="true">
                        <use xlinkHref="#percentage-icon" />
                      </svg>
                      <span className="payment-offer-title"><small>{offerCount}</small> Offers</span>
                    </span>
                    <span className="payment-option-list">
                      {dynamicIcons.slice(0, 4).map((src, index) => (
                        <span key={`${method.id}-${index}`} className="icon-circle">
                          <img src={resolveAssetUrl(src)} alt={`${method.label} option ${index + 1}`} />
                        </span>
                      ))}
                    </span>
                    <span className="arrow-right" aria-hidden="true"><ArrowRight /></span>
                  </button>
                  <span className="payment-hover-bg" />
                </div>
              )})}
              {error ? <p className="error-text payment-selection-status">{error}</p> : null}
              {methodsQuery.isError && <p className="error-text payment-selection-status">Unable to load payment methods.</p>}
            </div>
          </div>
        </div>
      </div>
      <div className="main-footer">
        {formattedAmount && <FooterAmount amount={formattedAmount} />}
        <div className="action">
          <button id="global-pay-now-btn" type="button" className="btn btn-fill btn-loading-effect" disabled>
            Pay Now
          </button>
        </div>
      </div>
    </div>
  );
}

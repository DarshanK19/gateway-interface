import { useState, useEffect, useRef } from 'react';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { sessionTimeOuts } from '../../../api/transaction';
import './SessionExpired.scss';

export default function SessionExpired({ returnUrl }) {
  let checkoutStore = null;
  try {
    checkoutStore = useCheckoutStore();
  } catch {
    checkoutStore = null;
  }
  const sessionData = checkoutStore ? checkoutStore((state) => state.sessionData) : null;
  const sessionId = checkoutStore ? checkoutStore((state) => state.sessionId) : null;
  const activeCardDetails = checkoutStore ? checkoutStore((state) => state.activeCardDetails) : null;
  const selectedPaymentMethod = checkoutStore ? checkoutStore((state) => state.selectedPaymentMethod) : null;

  const [apiReturnUrl, setApiReturnUrl] = useState(null);
  const [showUp, setShowUp] = useState(false);
  const apiCalledRef = useRef(false);

  useEffect(() => {
    if (apiCalledRef.current) return;

    let isMounted = true;
    const triggerTimeoutApi = async () => {
      try {
        const trackingIdRaw =
          sessionData?.trackingId ||
          sessionData?.tracking_id ||
          sessionData?.transaction_id ||
          sessionData?.transactionId ||
          sessionId ||
          '';

        const METHOD_TO_OPTION_MAP = {
          CARD: 'OPTCRDC',
          NETBANKING: 'OPTNBK',
          UPI: 'OPTUPI',
          WALLET: 'OPTWLT',
          EMI: 'OPTEMI',
          NEFT_RTGS: 'OPTNEFT',
          ENACH: 'OPTNACH',
          PAY_LATER: 'OPTPL',
        };

        const paymentOption =
          activeCardDetails?.payOptType ||
          sessionData?.paymentOption ||
          sessionData?.payOption ||
          METHOD_TO_OPTION_MAP[selectedPaymentMethod] ||
          'OPTCRDC';

        const settingTransPageTemplate =
          sessionData?.settingTransPageTemplate ||
          sessionData?.setting_trans_page_template ||
          sessionData?.templateVersion ||
          '3.0';

        if (trackingIdRaw) {
          apiCalledRef.current = true;
          const response = await sessionTimeOuts({
            trackingId: trackingIdRaw,
            settingTransPageTemplate,
            paymentOption,
          });
          if (isMounted) {
            const returnedUrl =
              response?.data?.orderUrl ||
              response?.data?.returnUrl ||
              response?.orderUrl ||
              response?.returnUrl;
            if (returnedUrl) {
              setApiReturnUrl(returnedUrl);
            }
          }
        }
      } catch (err) {
        console.error('Error triggering sessionTimeOuts:', err);
      }
    };

    triggerTimeoutApi();
    return () => {
      isMounted = false;
    };
  }, [sessionData, sessionId, activeCardDetails, selectedPaymentMethod]);

  useEffect(() => {
    // Small delay to trigger CSS transition for slide-up effect
    const timer = setTimeout(() => setShowUp(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const effectiveUrl = apiReturnUrl || returnUrl || sessionData?.returnUrl || sessionData?.orderUrl || '#';
  let merchantDomain = 'the merchant website';
  let hrefUrl = effectiveUrl;
  if (effectiveUrl && effectiveUrl !== '#') {
    try {
      merchantDomain = new URL(effectiveUrl).hostname;
    } catch {
      merchantDomain = effectiveUrl;
    }
  }

  return (
    <>
      <div className="overlay" style={{ display: 'block', position: 'fixed', inset: 0, top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(57, 57, 57, 0.8)', zIndex: 999, opacity: 1 }} />
      <div className={`main-popup-container payment-loader session-expired ${showUp ? 'show-up' : ''}`} id="session-expired" style={{ zIndex: 1000 }}>
        <div className="main-popup-relative">
          <div className="full-loader">
            <div className="loader-data-main">
              <div className="loader-data">
                <h2><img src="/checkout/images/hourglass_anim.gif" alt="session-expired" /></h2>
                <h4>Your session has expired</h4>
                <p>
                  You will be redirected to{' '}
                  <a href={hrefUrl} alt={merchantDomain} title={merchantDomain}>
                    {merchantDomain}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

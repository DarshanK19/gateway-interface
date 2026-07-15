import { useState, useEffect, useRef } from 'react';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { sessionTimeOuts } from '../../../api/transaction';
import './SessionExpired.scss';

const getUrlOrGlobalEncRequest = () => {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('encRequest') ||
      params.get('enc_request') ||
      params.get('encReq') ||
      window.__CHECKOUT_SESSION_DATA__?.encRequest ||
      window.__CHECKOUT_SESSION_DATA__?.enc_request ||
      ''
    );
  } catch {
    return '';
  }
};

const findDeepKey = (obj, pattern, visited = new Set()) => {
  if (!obj || typeof obj !== 'object' || visited.has(obj)) return null;
  visited.add(obj);

  for (const key of Object.keys(obj)) {
    if (pattern.test(key) && obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
      return String(obj[key]);
    }
  }

  for (const key of Object.keys(obj)) {
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      const found = findDeepKey(obj[key], pattern, visited);
      if (found) return found;
    }
  }
  return null;
};

const pickFirst = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== '') || '';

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
  const [timeoutPayload, setTimeoutPayload] = useState(null);
  const [countdown, setCountdown] = useState(10);
  const [showUp, setShowUp] = useState(false);
  const apiCalledRef = useRef(false);
  const apiPromiseRef = useRef(null);
  const formRef = useRef(null);
  const isRedirectingRef = useRef(false);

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
          apiPromiseRef.current = sessionTimeOuts({
            trackingId: trackingIdRaw,
            settingTransPageTemplate,
            paymentOption,
          });
          const response = await apiPromiseRef.current;
          if (isMounted) {
            const resData = response?.data?.data || response?.data || response || {};
            const returnedUrl =
              resData?.returnUrl ||
              resData?.orderUrl ||
              response?.returnUrl ||
              response?.orderUrl;
            if (returnedUrl) {
              setApiReturnUrl(returnedUrl);
            }

            const encRequest = pickFirst(
              findDeepKey(response, /^enc_?req(uest)?$/i),
              resData?.encRequest,
              resData?.enc_request,
              resData?.encReq,
              response?.encRequest,
              response?.enc_request,
              sessionData?.encRequest,
              sessionData?.enc_request,
              getUrlOrGlobalEncRequest()
            );
            const merchantOrderNo = pickFirst(
              findDeepKey(response, /^merchant_?order_?(no|id)?$/i),
              resData?.merchantOrderNo,
              resData?.merchant_order_no,
              response?.merchantOrderNo,
              sessionData?.merchantOrderNo,
              sessionData?.merchant_order_no,
              sessionData?.order_id
            );
            const accessCode = pickFirst(
              findDeepKey(response, /^access_?code$/i),
              resData?.accessCode,
              resData?.access_code,
              response?.accessCode,
              response?.access_code,
              sessionData?.accessCode,
              sessionData?.access_code
            );

            setTimeoutPayload({
              encRequest,
              merchantOrderNo,
              accessCode,
            });

            // Directly sync DOM input values to prevent any timing/batching lag before redirection
            if (formRef.current) {
              const encInput = formRef.current.querySelector('input[name="encResp"]');
              const orderInput = formRef.current.querySelector('input[name="orderNo"]');
              const accessCodeInput = formRef.current.querySelector('input[name="accessCode"]');
              if (encInput && encRequest) encInput.value = encRequest;
              if (orderInput && merchantOrderNo) orderInput.value = merchantOrderNo;
              if (accessCodeInput && accessCode) accessCodeInput.value = accessCode;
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

  const effectivePayload = timeoutPayload || {
    encRequest: pickFirst(
      sessionData?.encRequest,
      sessionData?.enc_request,
      sessionData?.encReq,
      getUrlOrGlobalEncRequest()
    ),
    merchantOrderNo: pickFirst(
      sessionData?.merchantOrderNo,
      sessionData?.merchant_order_no,
      sessionData?.order_id
    ),
    accessCode: pickFirst(sessionData?.accessCode, sessionData?.access_code),
  };

  const rawUrl = apiReturnUrl || returnUrl || sessionData?.returnUrl || '#';
  let formattedUrl = rawUrl;
  if (rawUrl && rawUrl !== '#') {
    if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://')) {
      formattedUrl = `http://${rawUrl}`;
    }
  }

  let merchantDomain = 'the merchant website';
  let hrefUrl = formattedUrl;
  if (formattedUrl && formattedUrl !== '#') {
    try {
      merchantDomain = new URL(formattedUrl).hostname;
    } catch {
      merchantDomain = formattedUrl;
    }
  }

  const handleRedirect = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isRedirectingRef.current) return;
    if (!formattedUrl || formattedUrl === '#') return;

    let latestPayload = { ...effectivePayload, ...timeoutPayload };

    if (!latestPayload.encRequest && apiPromiseRef.current) {
      try {
        const resp = await apiPromiseRef.current;
        const resData = resp?.data?.data || resp?.data || resp || {};
        const fetchedEnc = pickFirst(
          findDeepKey(resp, /^enc_?req(uest)?$/i),
          resData?.encRequest,
          resData?.enc_request,
          resp?.encRequest
        );
        const fetchedOrder = pickFirst(
          findDeepKey(resp, /^merchant_?order_?(no|id)?$/i),
          resData?.merchantOrderNo,
          resp?.merchantOrderNo
        );
        const fetchedAccess = pickFirst(
          findDeepKey(resp, /^access_?code$/i),
          resData?.accessCode,
          resp?.accessCode
        );
        if (fetchedEnc || fetchedOrder || fetchedAccess) {
          latestPayload = {
            encRequest: fetchedEnc || latestPayload.encRequest,
            merchantOrderNo: fetchedOrder || latestPayload.merchantOrderNo,
            accessCode: fetchedAccess || latestPayload.accessCode,
          };
        }
      } catch (err) {
        console.error('Error waiting for sessionTimeOuts inside handleRedirect:', err);
      }
    }

    isRedirectingRef.current = true;
    if (formRef.current) {
      const encInput = formRef.current.querySelector('input[name="encResp"]');
      const orderInput = formRef.current.querySelector('input[name="orderNo"]');
      const accessCodeInput = formRef.current.querySelector('input[name="accessCode"]');

      const finalEncRequest = pickFirst(
        latestPayload.encRequest,
        timeoutPayload?.encRequest,
        effectivePayload.encRequest,
        encInput?.value,
        sessionData?.encRequest,
        sessionData?.enc_request,
        getUrlOrGlobalEncRequest()
      );
      const finalOrderNo = pickFirst(
        latestPayload.merchantOrderNo,
        timeoutPayload?.merchantOrderNo,
        effectivePayload.merchantOrderNo,
        orderInput?.value,
        sessionData?.merchantOrderNo,
        sessionData?.merchant_order_no,
        sessionData?.order_id
      );
      const finalAccessCode = pickFirst(
        latestPayload.accessCode,
        timeoutPayload?.accessCode,
        effectivePayload.accessCode,
        accessCodeInput?.value,
        sessionData?.accessCode,
        sessionData?.access_code
      );

      if (encInput && finalEncRequest) encInput.value = finalEncRequest;
      if (orderInput && finalOrderNo) orderInput.value = finalOrderNo;
      if (accessCodeInput && finalAccessCode) accessCodeInput.value = finalAccessCode;

      if (finalEncRequest || finalOrderNo || finalAccessCode) {
        formRef.current.submit();
        return;
      }
    }

    window.location.href = formattedUrl;
  };

  useEffect(() => {
    if (countdown <= 0) {
      if (!isRedirectingRef.current && formattedUrl && formattedUrl !== '#') {
        handleRedirect();
      }
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, formattedUrl, effectivePayload]);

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
                  <a href={hrefUrl} onClick={handleRedirect} alt={merchantDomain} title={merchantDomain}>
                    {merchantDomain}
                  </a>{' '}
                  in <strong>{countdown}</strong> {countdown === 1 ? 'second' : 'seconds'}...
                </p>
                {formattedUrl && formattedUrl !== '#' && (
                  <div style={{ marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={handleRedirect}
                      className="btn btn-link"
                      style={{ fontSize: '13px', color: '#007bff', cursor: 'pointer', textDecoration: 'underline', padding: 0, border: 'none', background: 'none' }}
                    >
                      Click here if not redirected automatically
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {formattedUrl && formattedUrl !== '#' && (
        <form
          ref={formRef}
          action={formattedUrl}
          method="POST"
          style={{ display: 'none' }}
        >
          <input type="hidden" name="encResp" value={effectivePayload.encRequest || ''} />
          <input type="hidden" name="orderNo" value={effectivePayload.merchantOrderNo || ''} />
          <input type="hidden" name="accessCode" value={effectivePayload.accessCode || ''} />
        </form>
      )}
    </>
  );
}
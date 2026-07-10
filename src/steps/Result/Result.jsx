import { useEffect, useMemo, useState } from 'react';
import { useStepStore } from '../../store/stepStore';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { useSessionStatus } from '../../hooks/useSession';
import { useQueryClient } from '@tanstack/react-query';
import { formatAmount, getCurrencySymbol } from '../../utils/currencyFormatter';
import './Result.scss';

export default function Result({ sessionId }) {
  let checkoutStore = null;
  try {
    checkoutStore = useCheckoutStore();
  } catch {
    checkoutStore = null;
  }
  const checkoutSessionData = checkoutStore ? checkoutStore((state) => state.sessionData) : null;
  const storedStepSessionData = useStepStore((state) => state.sessionData);
  const storedSessionData = checkoutSessionData || storedStepSessionData;

  const setStepStoreError = useStepStore((state) => state.setSessionError);
  const setCheckoutError = checkoutStore ? checkoutStore((state) => state.setError) : null;

  const [showAnimation, setShowAnimation] = useState(true);

  const {
    data: queryData,
    isLoading,
    isError,
    error,
  } = useSessionStatus(sessionId);

  const queryClient = useQueryClient();

  const cachedSessions = queryClient?.getQueryCache?.()?.findAll(['checkout-session']);
  
  const initialSessionData = useMemo(() => {
    if (!cachedSessions || cachedSessions.length === 0) return null;
    if (queryData?.merchantOrderNo) {
      const match = cachedSessions.find(q => q.state?.data?.merchantOrderNo === queryData.merchantOrderNo);
      if (match) return match.state.data;
    }
    // Only fallback if we have a valid session to fallback to, but prefer not to guess incorrectly.
    const validSessions = cachedSessions.filter(q => q.state?.data);
    if (validSessions.length > 0) {
      // If we don't have queryData yet, it's safer to not return anything to avoid flashing wrong order ID
      if (!queryData) return null; 
      return validSessions[validSessions.length - 1].state.data;
    }
    return null;
  }, [cachedSessions, queryData]);

  const [animationKey] = useState(() => Date.now());

  const sessionData = useMemo(() => {
    const baseData = storedSessionData || initialSessionData || {};
    if (!queryData) return baseData;

    const isTerminal = (data) => {
      if (!data) return false;
      const rawStatus = String(
        data.orderStatus ||
          data.order_status ||
          data.paymentStatus ||
          data.payment_status ||
          data.status ||
          data.state ||
          ''
      ).toUpperCase();
      return ['SUCCESSFUL', 'SUCCESS', 'PAID', 'CAPTURED', 'SHIPPED', 'FAILED', 'FAILURE', 'DECLINED', 'ABORTED', 'CANCELLED', 'REJECTED', 'UNSUCCESSFUL'].includes(rawStatus) || data.transStatus === 'TS-AUTABRT' || data.transStatus === 'TS-DECLINED' || Boolean(data.cancellation_reason);
    };

    const baseIsTerminal = isTerminal(baseData);
    const queryIsTerminal = isTerminal(queryData);
    
    const merged = { ...baseData };
    const authoritativeKeys = ['status', 'state', 'transaction_date', 'transactionDate', 'amount', 'trackingId', 'tracking_id', 'transaction_id', 'order_status', 'orderStatus', 'paymentStatus', 'payment_status'];
    
    authoritativeKeys.forEach(key => {
      if (queryData[key] !== undefined && queryData[key] !== null && queryData[key] !== '') {
        const isStatusKey = ['status', 'state', 'order_status', 'orderStatus', 'paymentStatus', 'payment_status'].includes(key);
        if (baseIsTerminal && isStatusKey && !queryIsTerminal) {
          return;
        }
        merged[key] = queryData[key];
      }
    });
    
    return merged;
  }, [storedSessionData, initialSessionData, queryData]);

  useEffect(() => {
    if (error) {
      setStepStoreError(error.message);
      if (setCheckoutError) setCheckoutError(error.message);
    }
  }, [error, setStepStoreError, setCheckoutError]);

  const status = useMemo(() => {
    if (!sessionData) return 'PENDING';
    const rawStatus = String(
      sessionData.orderStatus ||
        sessionData.order_status ||
        sessionData.paymentStatus ||
        sessionData.payment_status ||
        sessionData.status ||
        sessionData.state ||
        ''
    ).toUpperCase();

    if (['SUCCESSFUL', 'SUCCESS', 'PAID', 'CAPTURED', 'SHIPPED'].includes(rawStatus)) {
      return 'SUCCESS';
    }
    if (['FAILED', 'FAILURE', 'DECLINED', 'ABORTED', 'CANCELLED', 'REJECTED', 'UNSUCCESSFUL'].includes(rawStatus) || sessionData.transStatus === 'TS-AUTABRT' || sessionData.transStatus === 'TS-DECLINED' || Boolean(sessionData.cancellation_reason)) {
      return 'FAILURE';
    }
    return 'PENDING';
  }, [sessionData]);

  const isDecline = useMemo(() => {
    if (!sessionData) return false;
    const rawStatus = String(
      sessionData.orderStatus ||
        sessionData.order_status ||
        sessionData.paymentStatus ||
        sessionData.payment_status ||
        sessionData.status ||
        sessionData.state ||
        ''
    ).toUpperCase();
    return rawStatus === 'DECLINED' || sessionData?.transStatus === 'TS-DECLINED';
  }, [sessionData]);

  const isAborted = useMemo(() => {
    if (!sessionData) return false;
    if (isDecline) return false;
    const rawStatus = String(
      sessionData.orderStatus ||
        sessionData.order_status ||
        sessionData.paymentStatus ||
        sessionData.payment_status ||
        sessionData.status ||
        sessionData.state ||
        ''
    ).toUpperCase();
    return rawStatus === 'ABORTED' || rawStatus === 'CANCELLED' || sessionData?.transStatus === 'TS-AUTABRT' || Boolean(sessionData?.cancellation_reason);
  }, [sessionData, isDecline]);

  const isSuccess = status === 'SUCCESS';
  const isFailure = status === 'FAILURE';

  useEffect(() => {
    if (status !== 'PENDING') {
      const timer = setTimeout(() => setShowAnimation(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [status]);

  const [countdown, setCountdown] = useState(10);

  const targetUrl = useMemo(() => {
    if (!sessionData) return null;
    return (
      sessionData.returnUrl ||
      sessionData.return_url ||
      sessionData.redirectUrl ||
      sessionData.redirect_url ||
      sessionData.orderUrl ||
      sessionData.order_url ||
      sessionData.merchant?.return_url ||
      sessionData.merchant?.url ||
      null
    );
  }, [sessionData]);

  const formattedUrl = useMemo(() => {
    if (!targetUrl) return null;
    if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
      return targetUrl;
    }
    return `http://${targetUrl}`;
  }, [targetUrl]);

  useEffect(() => {
    if (status === 'PENDING') return;
    if (!isAborted && !isSuccess) return;

    if (countdown <= 0) {
      // Disabled redirect for now as requested:
      // if (formattedUrl) {
      //   window.location.href = formattedUrl;
      // }
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [status, countdown, formattedUrl, isAborted, isSuccess]);

  const restart = () => { window.location.search = `?session_id=${encodeURIComponent(sessionId)}`; window.location.reload(); };

  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';
  const amountValue = sessionData?.amount || sessionData?.invoiceAmt || sessionData?.netAmt || null;
  const amountStr = amountValue ? formatAmount(amountValue, currency) : null;
  const currencySymbol = getCurrencySymbol(currency);
  const orderId = sessionData?.order_id || sessionData?.merchant_order_id || sessionData?.merchantOrderNo || null;
  const txnId = sessionData?.transaction_id || sessionData?.ccav_ref || sessionData?.bankRefNo || sessionData?.trackingId || null;
  const txnDate = sessionData?.transaction_date || sessionData?.transDate || sessionData?.transactionDate || null;
  const merchantName = sessionData?.merchant?.name || sessionData?.merchant_name || sessionData?.merchantName || 'N/A';
  const bookingId = sessionData?.booking_id || sessionData?.bookingId || sessionData?.merchant_order_id || sessionData?.merchantOrderId || null;

  return (
    <>
      <div className="overlay" style={{ display: 'block', position: 'fixed', inset: 0, backgroundColor: 'rgba(57, 57, 57, 0.8)', zIndex: 998, opacity: 1 }} />
      <div className={`thanks-popup-container ${isSuccess ? 'success-payment-popup success-popup' : isFailure ? 'fail-payment-popup' : 'pending-popup'} active`}>
        <div className="thanks-popup-content">
          <div className="pay-popup">
            {/* Apply height transition directly via style so it animates from 300px to 100% (filling the 608px container) */}
            <div className="thanks-popup" style={{ height: showAnimation ? '300px' : '100%' }}>

              <div className={`popup-header ${showAnimation ? 'popup-default' : ''}`}>
                <h2>
                  {isSuccess && (
                    <>
                      <img src={`/checkout/images/Success-Animation.gif?t=${animationKey}`} alt="" className="animation-show" />
                      <img src="/checkout/images/payment_successful_green.png" alt="" className="animation-hide" />
                    </>
                  )}
                  {isFailure && <img src="/checkout/images/payment_unsuccessful.png" alt="" />}
                  {!isSuccess && !isFailure && (
                    <img src="/checkout/images/awaited-icon.png" alt="" />
                  )}
                </h2>

                {isSuccess && <h5 id="status-label-success">Payment Successful!</h5>}
                {isFailure && (
                  <h5
                    id="status-label-failed"
                    className={isAborted || isDecline ? 'aborted-text' : 'unsuccessful-text'}
                    style={isAborted ? { color: '#e24434' } : undefined}
                  >
                    <strong>
                      {isAborted
                        ? 'Payment Aborted!'
                        : isDecline
                          ? 'Payment Declined!'
                          : 'Payment Unsuccessful!'}
                    </strong>
                  </h5>
                )}
                {!isSuccess && !isFailure && <h5 id="status-label-pending">Payment Pending</h5>}

                {isLoading && <p>Fetching payment status...</p>}
                {!isLoading && isSuccess && <p>You will be redirected in 5 seconds</p>}
                {!isLoading && isFailure && !isAborted && (
                  <p>
                    {sessionData?.failure_message ||
                      sessionData?.errorMessage ||
                      sessionData?.errorDesc ||
                      (isDecline
                        ? 'Payment processing declined by bank'
                        : 'Payment processing cancelled or failed')}
                  </p>
                )}
                {!isLoading && !isSuccess && !isFailure && <p>Your payment is awaiting confirmation from the bank</p>}
                {isError && <p>{error.message}</p>}
              </div>

              <div className="popup-body">
                <div className="popup-info">
                  <table border="0" align="center">
                    <tbody>
                      {amountStr && (
                        <tr>
                          <td id="status-amount">Amount <strong><small className="rupees-text">{currencySymbol}</small> {amountStr}</strong></td>
                        </tr>
                      )}
                      {orderId && (
                        <tr>
                          <td id="status-order-id">Order # <strong>{orderId}</strong></td>
                        </tr>
                      )}
                      {!isAborted && merchantName && merchantName !== 'N/A' && (
                        <tr>
                          <td>Merchant Name <strong>{merchantName}</strong></td>
                        </tr>
                      )}
                      {txnId && (
                        <tr>
                          <td id="status-tracking-id">CCAvenue Reference # <strong>{txnId}</strong></td>
                        </tr>
                      )}
                      {txnDate && (
                        <tr>
                          <td id="status-date">Date <strong>{txnDate}</strong></td>
                        </tr>
                      )}
                      {!isAborted && bookingId && (
                        <tr>
                          <td>Booking ID <strong>{bookingId}</strong></td>
                        </tr>
                      )}
                      {!amountStr && !orderId && !txnId && (
                        <tr>
                          <td className="no-border">Session # <strong>{sessionId}</strong></td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {isFailure && !isAborted && (
                  <div className="retry-payments-container payment-border-color">
                    <strong>Retry payment{amountStr ? ` of ${currencySymbol} ${amountStr}` : ''} with</strong>
                    <div className="retry-btn-list">
                      <button type="button" className="btn btn-fill retry-payment" onClick={restart}>Same Option</button>
                      <button type="button" className="btn btn-fill retry-payment-onther" onClick={restart}>Another Option</button>
                    </div>
                    <div className="primary-bg" />
                  </div>
                )}

                {(isSuccess || isAborted) && (
                  <div className="go-back">
                    {isAborted ? (
                      <span style={{ fontSize: '13px', color: '#101010' }}>
                        You will be redirecting to{' '}
                        {formattedUrl ? (
                          <a href={formattedUrl} className="primary-link" style={{ textDecoration: 'underline' }}>
                            {targetUrl}
                          </a>
                        ) : (
                          <strong>{targetUrl || 'merchant site'}</strong>
                        )}{' '}
                        in {countdown} sec
                      </span>
                    ) : (
                      <button type="button" className="primary-link" onClick={restart}>Start new checkout</button>
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  );
}

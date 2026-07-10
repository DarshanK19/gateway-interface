import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import Modal from '../../components/Modals/BaseModal/BaseModal';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { useLabels } from '../../hooks/useLabels';
import { useOffers } from '../../hooks/useOffers';
import { resolveAssetUrl, sessionConfig } from '../../utils/sessionConfigHelpers';
import { MODAL_TYPES } from '../../components/Modals/modalTypes';
import '../../steps/shared/steps.scss';
import '../shared/payments.scss';
import './upi-jsp-match.scss';

const QR_ICONS = [
  { src: '/svg/upi/upi.svg', alt: 'UPI', className: 'upi-icon' },
  { src: '/svg/upi/googlepay.svg', alt: 'GPay', className: 'gpay-icon' },
  { src: '/svg/upi/phonepe.svg', alt: 'PhonePe', className: 'phonepay-icon' },
  { src: '/svg/upi/paytm.svg', alt: 'Paytm', className: 'paytm-icon' },
  { src: '/svg/upi/amazonpay.svg', alt: 'AmazonPay', className: 'amazonpay-icon' },
];

const MOBILE_APP_CLASS_MAP = {
  bhim: 'bhim-icon-m',
  gpay: 'gpay-icon-m',
  googlepay: 'gpay-icon-m',
  phonepe: 'phonepe-icon-m',
  paytm: 'paytm-icon-m',
  cred: 'cred-icon-m',
};

const generateQrDataUri = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fff"/><rect x="20" y="20" width="60" height="60" fill="#000"/><rect x="120" y="20" width="60" height="60" fill="#000"/><rect x="20" y="120" width="60" height="60" fill="#000"/><rect x="90" y="90" width="20" height="20" fill="#000"/><rect x="40" y="40" width="20" height="20" fill="#fff"/><rect x="140" y="40" width="20" height="20" fill="#fff"/><rect x="40" y="140" width="20" height="20" fill="#fff"/></svg>`;
  return `data:image/svg+xml;base64,${window.btoa(svg)}`;
};

export default function UPI({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);

  const [upiId, setUpiId] = useState('');
  const [verified, setVerified] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrGenerated, setQrGenerated] = useState(false);
  const [countdown, setCountdown] = useState(300);
  const [error, setError] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState('');
  const [showUpiDetailsModal, setShowUpiDetailsModal] = useState(false);
  const [showUpiPopup, setShowUpiPopup] = useState(false);
  const [upiPopupCountdown, setUpiPopupCountdown] = useState(10);

  const mutation = useMutation({
    mutationFn: (payload) => client.post(`/session/${sessionId}/pay/upi`, payload),
    onSuccess: (data) => {
      setError('');
      if (data.state === 'OTP_VERIFICATION') {
        setSessionData(data);
        setShowOTP(true);
        return;
      }
      setSessionData(data);
    },
    onError: (e) => setError(e.message),
  });
  const { getLabel } = useLabels();

  const otpMutation = useMutation({
    mutationFn: (payload) => client.post(`/session/${sessionId}/verify-payment-otp`, payload),
    onSuccess: (data) => {
      setSessionData(data);
      setShowOTP(false);
    },
    onError: (e) => setError(e.message),
  });

  useEffect(() => {
    if (!qrGenerated) return undefined;

    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          handleOpenCancelDialog('expired');
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [qrGenerated]);

  useEffect(() => {
    if (!showUpiPopup) return undefined;

    const interval = setInterval(() => {
      setUpiPopupCountdown((current) => {
        if (current <= 1) {
          clearInterval(interval);
          setShowUpiPopup(false);
          handleOpenCancelDialog('expired');
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showUpiPopup]);

  const qrDataUri = useMemo(() => generateQrDataUri(), []);
  const mobileUpiApps = sessionConfig.upiApps ?? [];
  const hasUpiValue = upiId.trim().length > 1;
  const formattedAmount = sessionData?.pricing?.total ?? sessionData?.amount ?? '';

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const formatPopupTime = (s) => `0:${String(s).padStart(2, '0')}`;

  const handleVerify = () => {
    if (upiId.trim()) setVerified(true);
  };

  const handleAppPay = (appId) => {
    mutation.mutate({ method: 'APP', app: appId });
  };

  const handleGenerateQr = () => {
    setError('');
    setQrGenerated(true);
    setShowQr(true);
    setCountdown(300);
  };

  const handleCancelQr = () => {
    setQrGenerated(false);
    setShowQr(false);
    setCountdown(300);
  };

  const openModal = store((state) => state.openModal);

  const handleOpenCancelDialog = (mode = 'cancel') => {
    openModal(MODAL_TYPES.CONFIRMATION_MODAL, {
      title: mode === 'expired' ? 'QR Code is expired!' : 'Are you sure you want to cancel this UPI payment?',
      message: 'Any amount deducted will be refunded back to your account in 5-7 business days',
      confirmText: 'Cancel Payment',
      cancelText: 'Close',
      onConfirm: () => {
        setShowUpiPopup(false);
        handleCancelQr();
        onBack?.();
      }
    });
  };

  const handleCloseUpiPopup = () => {
    setShowUpiPopup(false);
  };

  const handlePayNow = (e) => {
    e.preventDefault();
    setError('');
    setUpiPopupCountdown(10);
    setShowUpiPopup(true);
    if (upiId.trim()) {
      mutation.mutate({ method: 'ID', upi_id: upiId.trim() });
    }
  };

  const appliedOffer = store((state) => state.appliedOffer);
  const { availableOffers, availableCoupons } = useOffers();
  const hasOffers = (availableOffers && availableOffers.length > 0) || (availableCoupons && availableCoupons.length > 0);
  if (showOTP) {
    return (
      <div className="main-template upi-sec">
        <CheckoutHeader title="OTP Verification" onBack={() => setShowOTP(false)} />
        <div className="main-body">
          <div className="otp-content">
            <h5 className="otp-sent-title">Enter OTP sent to verify your UPI payment</h5>
            <div className="opt-input-wrapper">
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="form-control"
                maxLength={6}
              />
              {error && <div className="error-text">{error}</div>}
            </div>
          </div>
        </div>
        <div className="main-footer">
          <div className="action">
            <button
              type="button"
              className="btn btn-fill"
              disabled={otpMutation.isPending}
              onClick={() => {
                if (!otp.trim()) {
                  setError('Please enter the OTP');
                  return;
                }
                otpMutation.mutate({ otp: otp.trim() });
              }}
            >
              {otpMutation.isPending ? 'Verifying…' : 'Verify'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`main-template upi-sec ${hasOffers ? 'available-offer' : ''}`}>
      <CheckoutHeader title="UPI" onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="upi-content inner-content inners-content">
            <div className="container">
              <div className="upi-qr-code-sec">
                <div className="pay-upi-container">
                  <div className="pay-with-upi-m">
                    <div className="pay-upi-list-m">
                      {mobileUpiApps.map((app) => {
                        const iconClassName = MOBILE_APP_CLASS_MAP[app.id?.toLowerCase()] ?? '';

                        return (
                          <div key={app.id} className="upi-app-list">
                            <button
                              type="button"
                              className="upi-app-list-group"
                              onClick={() => handleAppPay(app.id)}
                              disabled={mutation.isPending}
                            >
                              <span className={`upi-icon-m ${iconClassName}`.trim()}>
                                <img src={resolveAssetUrl(app.icon)} alt={app.label} />
                              </span>
                              <span className="upi-title">{app.label}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pay-with-text pay-upi-qr-text">Pay through UPI QR Code</div>

                  <div className="pay-upi-qr">
                    <div className="upi-qr-code">
                      {!qrGenerated && (
                        <span className="generate-overlay">
                          <button type="button" className="generate-btn" onClick={handleGenerateQr}>
                            <div className="pretext">Generate QR</div>
                          </button>
                        </span>
                      )}

                      {showQr ? (
                        <img src={qrDataUri} alt="UPI QR Code" />
                      ) : (
                        <img src={resolveAssetUrl('/images/upi-qr-code.jpg')} alt="UPI QR placeholder" />
                      )}
                    </div>

                    <div className="upi-qr-desc">
                      <div className="scan-pay-desic">
                        <strong>Scan and Pay</strong>
                        <span>Scan the QR code using any UPI app on your phone</span>
                      </div>

                      <div className="pay-upi-list">
                        {QR_ICONS.map((icon) => (
                          <img key={icon.alt} src={resolveAssetUrl(icon.src)} alt={icon.alt} className={icon.className} />
                        ))}
                      </div>

                      {qrGenerated && (
                        <div className="qr-count-show is-visible">
                          {countdown > 0 ? (
                            <p className="complete-payment-text expires-time">
                              Expires in <span className="timer-count-2">{formatTime(countdown)}</span> {getLabel('mins')}.
                            </p>
                          ) : (
                            <p className="complete-payment-text qr-expired">Previous QR has expired</p>
                          )}

                          <button
                            type="button"
                            className="cancel-qr primary-link dialogTarget"
                            data-target="#upi-qr-code-popup"
                            onClick={() => handleOpenCancelDialog('cancel')}
                          >
                            Cancel UPI Payment
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="or-heading upi-or-heading">
                <h5>Or</h5>
                <span className="or-line" />
              </div>

              <div className="pay-through-upi-id">
                <div className="upi-input">
                  <div className="otherupi-upi field">
                    <div className="upi-top-data">
                      <span>Pay through UPI ID / Mobile number</span>
                      <button
                        type="button"
                        className="upi-info-trigger modalTarget"
                        data-target="#upi-details-modal"
                        aria-label="UPI ID help"
                        onClick={() => setShowUpiDetailsModal(true)}
                      >
                        <svg viewBox="0 0 50 50" className="upi-info" aria-hidden="true">
                          <use xlinkHref="#upi-info" />
                        </svg>
                      </button>
                    </div>

                    <div className="form-group">
                      {hasUpiValue && (
                        <span className="verified-action is-visible">
                          {verified ? (
                            <>
                              <span className="verified-icon verified">
                                <img src={resolveAssetUrl('/svg/upi/upi-verified.svg')} alt="verified" />
                              </span>
                              <span className="upi-label verified-label">Verified</span>
                            </>
                          ) : (
                            <button type="button" className="upi-label verified-label" onClick={handleVerify}>
                              Verify
                            </button>
                          )}
                        </span>
                      )}

                      <input
                        className="form-control"
                        type="text"
                        placeholder="example@okicici"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          setVerified(false);
                        }}
                      />

                      {error && <div className="error-text">{error}</div>}
                    </div>

                    {verified && (
                      <span className="upi-label verified">
                        <img src={resolveAssetUrl('/svg/upi/upi-verified.svg')} alt="" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        {formattedAmount && <FooterAmount amount={formattedAmount} />}
        <div className="action">
          <button
            id="global-pay-now-btn"
            type="button"
            className="btn btn-fill btn-loading-effect"
            disabled={mutation.isPending}
            onClick={handlePayNow}
          >
            {mutation.isPending ? <span className="btn-loader" /> : 'Pay Now'}
          </button>
        </div>
      </div>

      <Modal
        title=""
        show={showUpiPopup}
        onClose={handleCloseUpiPopup}
        className="upi-popup"
      >
        <div className="popup-information upi-popup-information">
          <div className="upi-logos">
            <img src={resolveAssetUrl('/svg/upi/phonepe-full.svg')} alt="PhonePe" />
          </div>
          <div className="upi-pay-main">
            <span className="upi-pay-info">
              Pay to
              <strong>
                {sessionConfig.order?.merchantName || 'Edward Hopper House Museum &'}
                <br />
                {sessionConfig.order?.merchantSubtitle || 'Study Center'}
              </strong>
            </span>
            <div className="payto-amount">{formattedAmount || sessionConfig.order?.amount}</div>
          </div>
          <div className="upi-pay-waiting">
            <div className="payment-payment-text">
              Enter your UPI PIN on your PhonePe mobile app
              <br />
              and authorize the payment
            </div>
            <div className="loader-icons">
              <div className="anloader" />
              <span className="timer-count upi-mobile-icon primary-link" id="timer_UPI_Elm">
                {formatPopupTime(upiPopupCountdown)}
              </span>
            </div>
            <p className="upi-small-text">
              Do not press back/refresh button while we are
              <br />
              processing your payment
            </p>
            <span className="upi-powerd-by">
              <span className="powerdby-upi">Powered by</span>
              <img src={resolveAssetUrl('/svg/upi/upi-text.svg')} className="powereby-upi-img" alt="Powered By UPI" />
            </span>
            <br />
            <button
              type="button"
              className="cancel-upi cancel-qr btn btn-outline dialogTarget"
              data-target="#upi-qr-code-popup"
              onClick={() => {
                setShowUpiPopup(false);
                handleOpenCancelDialog('cancel');
              }}
            >
              Cancel UPI Payment
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        title="Make UPI payments with your mobile number"
        show={showUpiDetailsModal}
        onClose={() => setShowUpiDetailsModal(false)}
        className="upi-details-modal"
      >
        <div className="upi-details-sec">
          <div className="container">
            <div className="make-upi-payment-bg">
              <p>
                To pay, make sure your mobile number is linked to a UPI ID on your preferred UPI
                app to receive payment collect notification on that particular UPI app.
              </p>
            </div>
            <div className="upi-artwork" aria-hidden="true">
              <svg viewBox="0 0 228.24 284.16">
                <defs>
                  <filter
                    id="outer-glow-1"
                    x="0"
                    y="0"
                    width="228.24"
                    height="284.16"
                    filterUnits="userSpaceOnUse"
                  >
                    <feOffset dx="0" dy="0" />
                    <feGaussianBlur result="blur" stdDeviation="5" />
                    <feFlood floodColor="#000" floodOpacity=".08" />
                    <feComposite in2="blur" operator="in" />
                    <feComposite in="SourceGraphic" />
                  </filter>
                </defs>
                <use xlinkHref="#upi-details-artwork" />
              </svg>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

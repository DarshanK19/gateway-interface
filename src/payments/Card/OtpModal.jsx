export default function OtpModal({
  showOTP,
  cardOtpStage,
  otpCardBankIcon,
  otpCardBankName,
  otpCardType,
  otpCardLast4,
  fieldErrors,
  error,
  otp,
  setOtp,
  clearFieldError,
  setError,
  startCardBankFlow,
  resendCardOtp,
  otpMutation,
  validateOtp,
}) {
  if (!showOTP) return null;

  const isEntryStage = cardOtpStage === 'entry';

  return (
    <>
      <div
        className="overlay"
        style={{
          display: 'block',
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 99998,
          background: 'rgba(0, 0, 0, 0.5)',
        }}
      />
      <div
        className="payment-loader-otp active"
        role="dialog"
        aria-modal="true"
        aria-live="polite"
        style={{
          display: 'flex',
          position: 'absolute',
          inset: 0,
          top: 0,
          bottom: 0,
          zIndex: 99999,
          maxWidth: '100%',
          paddingRight: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          className="response-loader-data"
          style={{
            position: 'relative',
            flex: '0 0 495px',
            maxWidth: '495px',
            minHeight: '608px',
            margin: '0 auto',
            overflow: 'hidden',
            borderRadius: '10px',
            background: 'transparent',
          }}
        >
          <div
            className="full-loader otp-loader"
            style={{
              display: 'block',
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: isEntryStage ? '430px' : '300px',
              background: '#fff',
              borderRadius: '10px 10px 0 0',
            }}
          >
            <div className={`conform-data card-otp-loader-main${isEntryStage ? ' card-otp-bg-active' : ''}`}>
              <div className="data-center">
                <div
                  className="card-boxs"
                  style={{
                    background: 'url(/checkout/images/card-option.png) no-repeat center / contain',
                    width: '344px',
                    height: '209px',
                    bottom: '-44px',
                    transformOrigin: 'center bottom',
                    transform: isEntryStage ? 'scale(0.8)' : 'scale(1)',
                  }}
                >
                  <div className="cards-boxs-details">
                    <div className="card-bank-info">
                      <span className="bank-logo">
                        <img src={otpCardBankIcon} alt={otpCardBankName} />
                      </span>
                      <span className="bank-name">{otpCardBankName}</span>
                    </div>

                    <div className="visa-info" style={{ bottom: '26px' }}>
                      <div className="card-type">{otpCardType}</div>
                      <div className="card-number">XXXX XXXX XXXX {otpCardLast4}</div>
                    </div>
                  </div>
                </div>

                <div className="card-otp-bg">
                  <div className="sending-otp-sec" style={{ display: isEntryStage ? 'none' : undefined }}>
                    <div className="card-otp-text">CVV not required for secured cards</div>
                    <div className="sending-otp-group">
                      <span className="sending-otp-text">Sending OTP</span>
                      <span className="sending-loader" />
                      <span className="add-card-btn-bg card-btn-bg" />
                    </div>
                  </div>

                  <div className="card-otp" style={{ display: isEntryStage ? 'block' : undefined }}>
                    <div className="otp-container">
                      <h5>
                        OTP Verification
                        <span>Enter OTP sent to your registered mobile number</span>
                      </h5>

                      <div className="opt-input-wrapper">
                        <div className="otp-input" id="otp-verify">
                          <input
                            type="tel"
                            minLength={4}
                            maxLength={8}
                            className={`inputs${fieldErrors.otp || error ? ' invalid' : ''}`}
                            placeholder="Enter OTP"
                            id="otpCard"
                            value={otp}
                            onChange={(e) => {
                              setOtp(e.target.value.replace(/\D/g, '').slice(0, 8));
                              clearFieldError('otp');
                              setError('');
                            }}
                          />
                          {fieldErrors.otp && (
                            <div className="error-message please-error" style={{ display: 'block' }}>
                              <svg viewBox="0 0 512 512" aria-hidden="true">
                                <use xlinkHref="#circle-exclamation" />
                              </svg>
                              {fieldErrors.otp}
                            </div>
                          )}
                          {error && (
                            <div className="error-message" style={{ display: 'block' }}>
                              {error}
                            </div>
                          )}
                        </div>
                        <div className="opt-btn-group">
                          <div className="pay-bank-group">
                            <button
                              type="button"
                              className="primary-link pay-bank"
                              onClick={startCardBankFlow}
                              style={{ appearance: 'none', WebkitAppearance: 'none', background: 'transparent', border: 0, padding: 0 }}
                            >
                              <span>Pay on bank&apos;s page</span>
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" aria-hidden="true">
                                <use xlinkHref="#svg-arrow-up-right" />
                              </svg>
                            </button>
                          </div>
                          <span className="otp-timer-sec" style={{ display: 'none' }}>
                            Resend OTP in <strong className="opt-timer-count" id="timer_OTP_Elm">00:00</strong>
                          </span>
                          <button
                            type="button"
                            className="primary-link resend-otp otp-proceed"
                            onClick={resendCardOtp}
                            style={{ appearance: 'none', WebkitAppearance: 'none', background: 'transparent', border: 0, padding: 0, display: 'inline' }}
                          >
                            Resend OTP
                          </button>
                        </div>
                        <button
                          type="button"
                          className="btn btn-fill btn-loading-effect otp-submit"
                          disabled={otpMutation.isPending}
                          onClick={() => {
                            setError('');
                            if (!validateOtp()) return;
                            otpMutation.mutate({ otp: otp.trim() });
                          }}
                        >
                          {otpMutation.isPending ? <span className="btn-loader" /> : 'Verify and Pay'}
                        </button>
                        <div className="secure-by">
                          <span>Secured by</span>
                          <svg
                            version="1.1"
                            id="Layer_1"
                            xmlns="http://www.w3.org/2000/svg"
                            xmlnsXlink="http://www.w3.org/1999/xlink"
                            x="0px"
                            y="0px"
                            viewBox="0 0 287.39 47.95"
                            style={{ enableBackground: 'new 0 0 287.39 47.95' }}
                            xmlSpace="preserve"
                          >
                            <use xlinkHref="#cc-logo-powerby" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

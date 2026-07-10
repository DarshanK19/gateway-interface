import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { useOffers } from '../../hooks/useOffers';
import { sessionConfig } from '../../utils/sessionConfigHelpers';
import Modal from '../../components/Modals/BaseModal/BaseModal';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import { formatAmount, getCurrencySymbol } from '../../utils/currencyFormatter';
import '../shared/payments.scss';
import './Netbanking.scss';

export default function Netbanking({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);
  const language = store((state) => state.language);
  const appliedOffer = store((state) => state.appliedOffer);
  const { availableOffers, availableCoupons } = useOffers();
  const hasOffers = (availableOffers && availableOffers.length > 0) || (availableCoupons && availableCoupons.length > 0);

  // States
  const [selectedBank, setSelectedBank] = useState(null);
  const [accountType, setAccountType] = useState('RETAIL');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewState, setViewState] = useState('MAIN'); // MAIN, ALL_BANKS, NBBL_DETAILS, NBBL_QR, QR_CANCEL_CONFIRM
  const [nbblOption, setNbblOption] = useState('REDIRECT'); // APP, QR, REDIRECT
  const [timer, setTimer] = useState(270); // 4:30 in seconds
  const [error, setError] = useState('');

  // Derived data
  const topBanks = sessionConfig.netbankingBanks.map((bank) => {
    const bankDetails = sessionConfig.netbankingAllBanks.find((item) => item.id === bank.id);
    return { ...bank, ...bankDetails, cls: `${bank.cssClass.split(' ')[0]} ${bank.cssClass.split(' ')[1]} ${bank.cssClass.split(' ')[2]}`, span: bank.cssClass.split(' ')[0] };
  });

  const filteredBanks = sessionConfig.netbankingAllBanks.filter((bank) =>
    bank.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Mutations
  const mutation = useMutation({
    mutationFn: (payload) => client.post(`/session/${sessionId}/pay/netbanking`, payload),
    onSuccess: (data) => {
      setSessionData(data);
      // Handle different payment flows if necessary
    },
    onError: (e) => setError(e.message),
  });

  // Timer Effect
  useEffect(() => {
    let interval;
    if (viewState === 'NBBL_QR' && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [viewState, timer]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Handlers
  const handleBankSelect = (bankId) => {
    setSelectedBank(bankId);
    setError('');
    setViewState('MAIN');
  };

  const handleProceed = () => {
    if (!selectedBank) {
      setError('Please Select bank');
      return;
    }
    setViewState('NBBL_DETAILS');
  };

  const handleFinalProceed = () => {
    if (nbblOption === 'QR') {
      setViewState('NBBL_QR');
      setTimer(270);
    } else {
      // Mocking redirection for demo
      mutation.mutate({ bank: selectedBank, account_type: accountType });
      alert('Redirecting to bank website...');
    }
  };

  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';
  const formattedAmount = sessionData?.pricing?.total ?? sessionData?.amount ?? sessionConfig.order.amount;

  return (
    <div className={`main-template netbanking-sec ${(hasOffers ? 'available-offer ' : '') + (appliedOffer ? 'offer-applied' : '')}`}>
      <CheckoutHeader title="Netbanking" onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="sub-title">Select a bank</div>
          <div className="netbanking-content">
            <div className="container">
              <div className="netbanking-list">
                <ul>
                  {topBanks.map((bank) => (
                    <li key={bank.id} className={selectedBank === bank.id ? 'active' : ''}>
                      <a
                        type="button"
                        className={`${bank.cls}`}
                        onClick={() => handleBankSelect(bank.id)}
                      >
                        <span className={`bank-logo ${bank.span}-logo`}></span>
                        <span className="bank-text"></span>
                      </a>
                      <span className="banking-list-after" />
                    </li>
                  ))}
                </ul>
              </div>

              <div className="netbanking-select">
                <div
                  className="select-banks form-select form-group"
                  onClick={() => setViewState('ALL_BANKS')}
                >
                  {selectedBank && (
                    <img
                      className="selected-bank-icon"
                      src={sessionConfig.netbankingAllBanks.find(b => b.id === selectedBank)?.icon}
                      alt=""
                    />
                  )}
                  <span className="selected-bank-name">
                    {selectedBank
                      ? sessionConfig.netbankingAllBanks.find(b => b.id === selectedBank)?.name
                      : 'Select another bank'
                    }
                  </span>
                </div>
                {error && <div className="error-text">{error}</div>}
              </div>

              <div className="netbanking-checkbox-main">
                <div className="account-value inputs-value">
                  <div className="check-radio">
                    <input
                      type="radio"
                      name="account-type"
                      id="card-22"
                      checked={accountType === 'RETAIL'}
                      onChange={() => setAccountType('RETAIL')}
                    />
                    <label htmlFor="card-22">
                      Retail Account
                      <span className="radio-before"><span className="radio-after"></span></span>
                    </label>
                  </div>
                  <div className="check-radio">
                    <input
                      type="radio"
                      name="account-type"
                      id="card-23"
                      checked={accountType === 'CORPORATE'}
                      onChange={() => setAccountType('CORPORATE')}
                    />
                    <label htmlFor="card-23">
                      Corporate Account
                      <span className="radio-before"><span className="radio-after"></span></span>
                    </label>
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
            onClick={handleProceed}
          >
            {mutation.isPending ? 'Processing...' : 'Proceed'}
          </button>
        </div>
      </div>

      {/* --- ALL BANKS MODAL --- */}
      <Modal
        show={viewState === 'ALL_BANKS'}
        onClose={() => setViewState('MAIN')}
        title="Select Bank"
        className="bank-modal search-modal-sc"
      >
        <div className="form-group search-control">
          <span className="search-icon">
            <img src="/images/icons/magnifying-glass.svg" alt="" />
          </span>
          <input
            type="text"
            className="netbanking-search-box form-control"
            placeholder="Search bank..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="bank-list">
          {filteredBanks.map((bank) => (
            <div
              key={bank.id}
              className={`bank-option ${selectedBank === bank.id ? 'active' : ''}`}
              onClick={() => handleBankSelect(bank.id)}
            >
              <img src={bank.icon} alt={bank.name} />
              <span>{bank.name}</span>
            </div>
          ))}
        </div>
      </Modal>

      {/* --- NBBL DETAILS MODAL --- */}
      <Modal
        show={viewState === 'NBBL_DETAILS'}
        onClose={() => setViewState('MAIN')}
        title={
          <div className="banking-connect-header">
            <span className="banking-connect-icon">
              <svg viewBox="0 0 9.2 17.56" width="10" height="18">
                <use href="#banking-connect"></use>
              </svg>
            </span>
            <span>Banking Connect (Net Banking)</span>
          </div>
        }
        className="netbanking-nbbl-details-modal"
        footer={
          <div className="modal-footer-nbbl">
            <button
              className="btn btn-fill btn-block"
              onClick={handleFinalProceed}
            >
              {nbblOption === 'QR' ? 'Generate QR Code' : 'Proceed to Pay'}
            </button>
          </div>
        }
      >
        <div className="container">
          <div className="netbanking-nbbl-options">
            <div className="nbbl-list mo-visible">
              <div className="nbbl-check">
                <div className="check-radio">
                  <input
                    type="radio"
                    name="nbbl-one"
                    id="nbbl-1"
                    checked={nbblOption === 'APP'}
                    onChange={() => setNbblOption('APP')}
                  />
                  <label htmlFor="nbbl-1">
                    <span className="title-heading">Pay via Bank App</span>
                    <span className="radio-before">
                      <span className="radio-after"></span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
            <div className="nbbl-list">
              <div className="nbbl-check">
                <div className="check-radio">
                  <input
                    type="radio"
                    name="nbbl-one"
                    id="nbbl-2"
                    checked={nbblOption === 'QR'}
                    onChange={() => setNbblOption('QR')}
                  />
                  <label htmlFor="nbbl-2">
                    <span className="title-heading">Pay via NetBanking QR</span>
                    <span className="radio-before">
                      <span className="radio-after"></span>
                    </span>
                  </label>
                </div>
              </div>
              <div className="nbbl-note">Keep you phone with the banking app installed ready to scan.</div>
            </div>
            <div className="nbbl-list">
              <div className="nbbl-check">
                <div className="check-radio">
                  <input
                    type="radio"
                    name="nbbl-one"
                    id="nbbl-3"
                    checked={nbblOption === 'REDIRECT'}
                    onChange={() => setNbblOption('REDIRECT')}
                  />
                  <label htmlFor="nbbl-3">
                    <span className="title-heading">Redirect to NetBanking Website</span>
                    <span className="radio-before">
                      <span className="radio-after"></span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
          <div className="nbbl-logo-display">
            <span>Powered by</span>
            <svg viewBox="0 0 1032.19 327.95" width="50" height="14">
              <use href="#nbbl"></use>
            </svg>
          </div>
        </div>
      </Modal>

      {/* --- NBBL QR POPUP --- */}
      {viewState === 'NBBL_QR' && (
        <div className="popup netbanking-nbbl-qr-popup-sec" id="netbanking-nbbl-qr-popup">

          <div className="popup-content">
            <div className="upi-popup-information popup-information">
              <div className="upi-logos">
                <img src="images/icici-logo-lg.png" alt="ICICI Bank" />
              </div>
              <div className="upi-pay-main">
                <span className="upi-pay-info">

                  <strong>Edward Hopper House Museum &amp; <br />Study Center</strong>
                </span>
                <div className="payto-amount">{getCurrencySymbol(currency)} {formatAmount(formattedAmount, currency, language)}</div>
              </div>
              <div className="upi-pay-waiting nbbl-pay-awiting">
                <div className="payment-payment-text">Scan QR via Bank App</div>

                <div className="nbblqr-img">
                  <img src="images/nbbl-qr-code.jpg" alt="QR code" className="img-responsive" />
                </div>

                <p className="complete-payment-text">Complete your payment in <span className="timer-count">{formatTime(timer)}</span></p>
                <p className="upi-small-text">
                  Do not press back/refresh button while we are <br />
                  processing your payment
                </p>
                <span
                  className="cancel-upi cancel-nbbl-qr btn btn-outline dialogTarget"
                  onClick={() => setViewState('QR_CANCEL_CONFIRM')}
                >
                  Cancel NetBanking QR
                </span>
                <br />
                <span className="nbbl-logo">
                  <span>Powered by</span>
                  <svg viewBox="0 0 1032.19 327.95" width="50" height="14">
                    <use xlinkHref="#nbbl"></use>
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>

      )}

      {/* --- QR CANCEL CONFIRMATION DIALOG --- */}
      {viewState === 'QR_CANCEL_CONFIRM' && (
        <div className="dialog-overlay active">
          <div className="dialog-popup" id="nbbl-qr-popup" style={{ display: 'flex', background: 'transparent' }}>
            <div className="qr-code-popup">
              <div className="qr-code-expired" >
                <h5>QR Code is expired! dones</h5>
                <p>Any amount deducted will be refunded back to your account in 5-7 business days</p>
              </div>
              <div className="qr-code-payment">
                <h5>Are your sure you want to cancel this NetBanking QR payment?</h5>
                <p>Any amount deducted will be refunded back to your account in 5-7 business days</p>
              </div>
              <div className="qr-popup-container">
                <div className="qr-btn-row">
                  <div className="qr-btn-col">
                    <button
                      className="close-qr-link dialogClose"
                      onClick={() => setViewState('NBBL_QR')}
                    >
                      Close
                    </button>
                  </div>
                  <div className="qr-btn-col">
                    <button
                      className="btn btn-fill dialogClose pageTarget"
                      onClick={onBack}
                    >
                      Cancel Payment
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

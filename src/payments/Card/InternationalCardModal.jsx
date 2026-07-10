import FooterAmount from '../../components/FooterAmount/FooterAmount';

export default function InternationalCardModal({
  showInternationalModal,
  setShowInternationalModal,
  dynamicSavedCards,
  selectedSavedCard,
  cvv,
  setCvv,
  focusedField,
  setFocusedField,
  fieldErrors,
  clearFieldError,
  setError,
  selectedCurrency,
  setSelectedCurrency,
  formattedAmount,
  validateInternationalSavedCard,
  handleSubmit,
}) {
  if (!showInternationalModal) return null;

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
          zIndex: 999,
          background: 'rgba(0, 0, 0, 0.5)',
        }}
        onClick={() => setShowInternationalModal(false)}
      />
      <div className="modal save-card-international-modal active" style={{ display: 'block', zIndex: 1000 }}>
        <div className="modal-content">
        <div className="modal-header">
          Saved Card
          <span className="close modalClose" onClick={() => setShowInternationalModal(false)}>&#x2715;</span>
        </div>
        <div className="modal-body">
          <div className="inner-content">
            <div className="container">
              <div className="cards-list">
                {dynamicSavedCards.filter(c => c.id === selectedSavedCard).map(card => (
                  <div key={card.id} className="save-card-data">
                    <div className="save-card-container">
                      <div className="save-card-details">
                        <div className="save-card-info">
                          <span className="save-card-number">
                            <span className="card-bank-icon"><img src={card.bankIcon} alt="Bank" /></span>
                            <span className="bank-name">{card.bankName}</span>
                            <b className="space-number" /> <i className="dot" /> {card.last4}
                          </span>
                          <span className={`save-card-logo ${card.cardType === 'master-card-l' ? 'master-card-l' : 'visa-card-l'}`}>
                            <img src={card.cardIcon} alt="Logo" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="save-ccv top-field inner-cvv" style={{ display: 'block' }}>
                  <div className={`common-label${cvv ? ' labelup' : ''}${focusedField === 'intl-cvv' ? ' focus-filed' : ''}${fieldErrors.savedCardCvv ? ' invalid' : ''}`}>
                    <input
                      type="password"
                      inputMode="numeric"
                      className="save-cvv-input inputs-value input-focus"
                      placeholder=""
                      maxLength={4}
                      value={cvv}
                      onChange={(e) => {
                        setCvv(e.target.value.replace(/\D/g, ''));
                        clearFieldError('savedCardCvv');
                        setError('');
                      }}
                      onFocus={() => setFocusedField('intl-cvv')}
                      onBlur={() => setFocusedField('')}
                    />
                    <label className="control-label">Enter CVV/CVC</label>
                    <div className="error-text">{fieldErrors.savedCardCvv || 'Enter a valid CVV'}</div>
                  </div>
                </div>
              </div>
              <div className="ddc-data">
                <div className="ddc-data-title">Choose Your Payment Currency</div>
                <div className="ddc-info">
                  <div className="account-value inputs-value">
                    <div className="check-radio">
                      <input type="radio" name="payment-curency" id="USD" checked={selectedCurrency === 'USD'} onChange={() => setSelectedCurrency('USD')} />
                      <label htmlFor="USD">USD<span className="radio-before"><span className="radio-after" /></span></label>
                    </div>
                    <div className="check-radio">
                      <input type="radio" name="payment-curency" id="INR" checked={selectedCurrency === 'INR'} onChange={() => setSelectedCurrency('INR')} />
                      <label htmlFor="INR">INR<span className="radio-before"><span className="radio-after" /></span></label>
                    </div>
                  </div>
                  <div className="rate-fees">1 INR = 0.014 USD <small>(Rate includes fees & commission of 3%)</small></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="modal-footer main-footer">
          <div className="amount"><FooterAmount amount={formattedAmount} /></div>
          <div className="action">
            <button
              type="button"
              className="btn btn-fill btn-loading-effect"
              onClick={(e) => {
                if (!validateInternationalSavedCard()) return;
                setShowInternationalModal(false);
                handleSubmit(e);
              }}
            >
              Proceed
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

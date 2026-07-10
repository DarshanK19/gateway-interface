import { getBankIconByBankName } from '../../utils/sessionConfigHelpers';

export default function AddNewCardForm({
  cardNumber,
  handleCardNumberChange,
  focusedField,
  setFocusedField,
  fieldErrors,
  getDisplayCardType,
  expiry,
  setExpiry,
  formatExpiry,
  clearFieldError,
  setError,
  cvv,
  setCvv,
  isAmexCard,
  name,
  setName,
  isVaultEnabled,
  saveCard,
  setSaveCard,
  dynamicSavedCards,
  hasEmiPlans,
  cardTypeDetails,
  setShowAddNewCardForm,
  setSelectedSavedCard,
  setFieldErrors,
  error,
  expiryRef,
  cvvRef,
  nameRef,
  siScenario,
  isCvvlessEligible,
  handleBlurValidation,
  handleExpiryChange,
}) {
  return (
    <div className="row">
      <div className="col col-12 field">
        <div className={`form-group card ${cardNumber ? ' active' : ''}${focusedField === 'cardNumber' ? ' focus-filed' : ''}${fieldErrors.cardNumber ? ' invalid' : ''}`}>
          <span className={`card_icon ${getDisplayCardType()}`} />
          <input
            className="form-control"
            id="credit-card"
            type="tel"
            placeholder=" "
            maxLength={24}
            value={cardNumber}
            onChange={(e) => {
              handleCardNumberChange(e.target.value);
            }}
            onFocus={() => setFocusedField('cardNumber')}
            onBlur={(e) => {
              setFocusedField('');
              handleBlurValidation?.('cardNumber', e.target.value);
            }}
          />
          <label className="control-label">Card Number</label>
          <div className="error-text">{fieldErrors.cardNumber || 'Enter a valid card number'}</div>
        </div>
      </div>

      <div className="col col-6">
        <div className={`form-group floating-focus${expiry ? ' active' : ''}${focusedField === 'expiry' ? ' focus-filed' : ''}${fieldErrors.expiry ? ' invalid' : ''}`}>
          <input
            className="form-control"
            type="tel"
            placeholder="MM / YY"
            maxLength={5}
            value={expiry}
            ref={expiryRef}
            onChange={(e) => {
              if (handleExpiryChange) {
                handleExpiryChange(e.target.value);
              } else {
                const val = formatExpiry(e.target.value);
                setExpiry(val);
                clearFieldError('expiry');
                setError('');
                if (val.length === 5) {
                  cvvRef.current?.focus();
                }
              }
            }}
            onFocus={() => setFocusedField('expiry')}
            onBlur={(e) => {
              setFocusedField('');
              handleBlurValidation?.('expiry', e.target.value);
            }}
          />
          <label className="control-label">Expiry</label>
          <div className="error-text">{fieldErrors.expiry || 'Enter a valid expiry date'}</div>
        </div>
      </div>

      <div className="col col-6">
        <div className={`form-group elem-cvv${cvv || isCvvlessEligible ? ' active' : ''}${focusedField === 'cvv' ? ' focus-filed' : ''}${fieldErrors.cvv ? ' invalid' : ''}`}>
          {!isCvvlessEligible && <span className="cvv_icon" />}
          <input
            className="form-control card_cvv"
            type="password"
            inputMode="numeric"
            placeholder=" "
            maxLength={isAmexCard() ? 4 : 3}
            value={cvv}
            ref={cvvRef}
            disabled={isCvvlessEligible}
            onChange={(e) => {
              const maxLen = isAmexCard() ? 4 : 3;
              const val = e.target.value.replace(/\D/g, '').slice(0, maxLen);
              setCvv(val);
              clearFieldError('cvv');
              setError('');
              if (val.length === maxLen) {
                nameRef.current?.focus();
              }
            }}
            onFocus={() => setFocusedField('cvv')}
            onBlur={(e) => {
              setFocusedField('');
              handleBlurValidation?.('cvv', e.target.value);
            }}
          />
          <label className="control-label">CVV</label>
          <div className="error-text">
            {isCvvlessEligible ? (
              <span style={{ color: '#28a745' }}>CVV is not required</span>
            ) : (
              fieldErrors.cvv || (isAmexCard() ? 'Enter a valid 4-digit CVV' : 'Enter a valid 3-digit CVV')
            )}
          </div>
        </div>
      </div>

      <div className="col col-12 field">
        <div className={`form-group${name ? ' active' : ''}${focusedField === 'name' ? ' focus-filed' : ''}${fieldErrors.name ? ' invalid' : ''}`}>
          <input
            className="form-control"
            type="text"
            ref={nameRef}
            placeholder=" "
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError('name');
              setError('');
            }}
            onFocus={() => setFocusedField('name')}
            onBlur={() => setFocusedField('')}
          />
          <label className="control-label">Name on card</label>
          <div className="error-text">{fieldErrors.name || 'Enter a valid Name on card'}</div>
        </div>
      </div>

      {siScenario && (
        <div className="col col-12">
          <div className="checkbox save-card">
            <input
              type="checkbox"
              id={siScenario.type === 'SI' ? 'recurring-payment' : 'tokenize-card'}
              checked={saveCard}
              onChange={(e) => setSaveCard(e.target.checked)}
            />
            <label htmlFor={siScenario.type === 'SI' ? 'recurring-payment' : 'tokenize-card'}>
              {siScenario.text}
              <span className="checkbox-before" /><span className="tick-before" /><span className="tick-after" />
            </label>
          </div>
        </div>
      )}

      {error && (
        <div className="col col-12">
          <div className="temporarily-down-error card-top-error" style={{ display: 'block' }}>
            {error}
          </div>
        </div>
      )}
      <div className="col col-12">
        {hasEmiPlans && (
          <div className="pay-emi-card btn primary-link arrow-animation pageTarget" data-target="#card-emi-plans" style={{ display: 'block' }}>
            <div className="save-card-emi">
              <span className="emi-icon">
                <img src={getBankIconByBankName(cardTypeDetails?.issuingBank)} alt={cardTypeDetails?.issuingBank || 'EMI Bank'} />
              </span>
              <span className="emi-icon-text">View & Apply EMI Plan</span>
              <span className="arrow-right">
                <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                  <g fillRule="evenodd"><path className="line-arrow" d="M0 5h7" /><path className="tip-arrow" d="M1 1l4 4-4 4" /></g>
                </svg>
              </span>
            </div>
            <span className="btn-light-bg card-btn-bg" />
          </div>
        )}

        {isVaultEnabled && dynamicSavedCards?.length > 0 && (
          <div className="add-cards add-new-cards btn add-card-outline primary-link primary-border arrow-animation"
            onClick={() => {
              setShowAddNewCardForm(false);
              setError('');
              setFieldErrors({});
              setSelectedSavedCard(dynamicSavedCards[0]?.id || '');
              setCvv('');
            }}
          >
            <span className="save-card-icon">
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 17.4" width="22" height="22">
                <use xlinkHref="#svg-save-card" />
              </svg>
            </span>
            <span className="save-card-title">Saved Cards</span>
            <span className="arrow-right">
              <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                <g fillRule="evenodd"><path className="line-arrow" d="M0 5h7" /><path className="tip-arrow" d="M1 1l4 4-4 4" /></g>
              </svg>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

import { useCheckoutStore } from '../../context/CheckoutContext';

export default function SavedCardsList({
  dynamicSavedCards,
  selectedSavedCard,
  setSelectedSavedCard,
  setFieldErrors,
  setError,
  setShowInternationalModal,
  setShowAddNewCardForm,
  setCardNumber,
  setExpiry,
  setCvv,
  setName,
  handleDeleteCard,
}) {
  return (
    <div className="card-details-list">
      {dynamicSavedCards.map((card, index) => (
        <div
          key={card.id}
          className={`save-card-box ${index === 0 ? 'first-child' : ''} ${index === dynamicSavedCards.length - 1 ? 'last-child' : ''} saveCardAction`}
          onClick={() => {
            setFieldErrors({});
            setError('');
            if (card.isDown) {
              setSelectedSavedCard(card.id);
              setFieldErrors({
                savedCard: `${card.bankName} is temporarily down. Please select another payment option.`,
              });
              return;
            }
            setSelectedSavedCard(card.id);
            if (card.isInternational) setShowInternationalModal(true);
          }}
        >
          <div className={`save-card-data ${selectedSavedCard === card.id ? 'save-card-active active-card' : ''}`}>
            <div className="save-card-details">
              <div className="save-card-info">
                <span className="save-card-number">
                  <span className="card-bank-icon">
                    <img src={card.bankIcon} alt={card.bankName} />
                  </span>
                  <span className="bank-name">{card.bankName}</span>
                  <b className="space-number" />
                  <i className="dot" />
                  <b className="space-number" />
                  {card.last4}
                </span>
                <span className={`save-card-logo ${card.cardType === 'master-card-l' ? 'master-card-l' : 'visa-card-l'}`}>
                  <img src={card.cardIcon} alt={card.cardType} />
                </span>
                <span className="save-delete-icon" style={{ position: 'relative', zIndex: 10 }} onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDeleteCard(card);
                }}>
                  <svg x="0px" y="0px" viewBox="0 0 12 13.9">
                    <use xlinkHref="#delete-icon" />
                  </svg>
                </span>
              </div>
              {card.isDown && (
                <div
                  className="temporarily-down-error save-card-error"
                  style={{ display: selectedSavedCard === card.id ? 'block' : undefined }}
                >
                  {card.bankName} is temporarily down. Please select another payment option.
                </div>
              )}
            </div>
            {card.hasEmi && (
              <div className="pay-emi-card" data-bank-name={card.bankName} data-emi-plan-id={card.emiPlanId || ''}>
                <div className="save-card-emi primary-link arrow-animation pageTarget" data-target="#card-emi-plans">
                  <span className="emi-icon">
                    <svg x="0px" y="0px" viewBox="0 0 21.5 25">
                      <use xlinkHref="#pay-with-emi" />
                    </svg>
                  </span>
                  <span className="emi-icon-text">View & Apply EMI Plan</span>
                  <span className="arrow-right">
                    <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                      <g fillRule="evenodd">
                        <path className="line-arrow" d="M0 5h7" />
                        <path className="tip-arrow" d="M1 1l4 4-4 4" />
                      </g>
                    </svg>
                  </span>
                </div>
                <span className="btn-light-bg card-btn-bg" />
              </div>
            )}
          </div>
        </div>
      ))}

      <div
        className="add-cards add-new-cards btn add-card-outline primary-link arrow-animation"
        onClick={() => {
          setShowAddNewCardForm(true);
          setSelectedSavedCard('');
          setError('');
          setFieldErrors({});
          setCardNumber('');
          setExpiry('');
          setCvv('');
          setName('');
        }}
      >
        <span className="add-icon">
          <svg viewBox="0 0 512 512">
            <use xlinkHref="#circle-plus" />
          </svg>
        </span>
        <span className="save-card-title">Add a New Card</span>
        <span className="arrow-right">
          <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
            <g fillRule="evenodd">
              <path className="line-arrow" d="M0 5h7" />
              <path className="tip-arrow" d="M1 1l4 4-4 4" />
            </g>
          </svg>
        </span>
      </div>
    </div>
  );
}

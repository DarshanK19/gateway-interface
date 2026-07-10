import { useCard } from './useCard';
import "../../steps/shared/steps.scss";
import '../shared/payments.scss';

// Components
import CardHeader from './CardHeader';
import CardFooter from './CardFooter';
import AddNewCardForm from './AddNewCardForm';
import SavedCardsList from './SavedCardsList';
import OtpModal from './OtpModal';
import CardProcessingLoader from './CardProcessingLoader';
import InternationalCardModal from './InternationalCardModal';

export default function Card({ sessionId, onBack }) {
  const cardState = useCard({ sessionId, onBack });

  return (
    <div
      className={`main-template card-sec ${cardState.isAddNewCardMode ? 'card-form' : 'save-card'} ${cardState.hasOffers ? 'available-offer' : ''}`}
      style={{ position: 'relative' }}
    >
      <CardHeader {...cardState} onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="sub-title">
            {cardState.isAddNewCardMode
              ? cardState.dynamicSavedCards?.length > 0
                ? 'Add a new card'
                : 'Enter card details'
              : 'Saved Cards'}
          </div>

          <div className={`${cardState.isAddNewCardMode ? 'card-form-content' : 'save-card-content'} inner-content`}>
            <div className="container">
              <form id="card-payment-form" onSubmit={cardState.handleSubmit}>
                {cardState.isAddNewCardMode ? (
                  <AddNewCardForm {...cardState} />
                ) : (
                  <SavedCardsList {...cardState} />
                )}
              </form>

              {cardState.fieldErrors.savedCard && !cardState.isAddNewCardMode && (
                <div className="temporarily-down-error card-top-error" style={{ display: 'block' }}>
                  {cardState.fieldErrors.savedCard}
                </div>
              )}

              {cardState.error && !cardState.isAddNewCardMode && (
                <div className="temporarily-down-error card-top-error" style={{ display: 'block' }}>
                  {cardState.error}
                </div>
              )}

              {cardState.redirectUrl && (
                <div className="payment__redirect-box">
                  <button type="button" className="btn btn-fill" onClick={() => window.open(cardState.redirectUrl, '_blank')}>
                    Continue to bank authentication
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CardFooter {...cardState} />

      <OtpModal {...cardState} />
      <CardProcessingLoader {...cardState} />
      <InternationalCardModal {...cardState} />
    </div>
  );
}
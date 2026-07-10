import ClosePaymentButton from '../../components/ClosePaymentButton/ClosePaymentButton';
import OffersPanel from '../../components/OffersPanel/OffersPanel';
export default function CardHeader({
  onBack,
  isAddNewCardMode,
  sessionConfig,
  isOfferApplied,
  setShowOfferRemoveModal,
  setShowCouponModal,
}) {
  return (
    <div className="main-header">
      <div className="header-top">
        {onBack ? (
          <button
            type="button"
            className="back-icon pageTarget"
            onClick={onBack}
            aria-label="Go back"
            style={{ appearance: 'none', WebkitAppearance: 'none', background: 'transparent', border: 0, padding: 0 }}
          >
            <svg viewBox="0 0 15 14" width="15" height="14" aria-hidden="true">
              <use xlinkHref="#back-arrow-icon" />
            </svg>
          </button>
        ) : null}
        <span className="title">{isAddNewCardMode ? 'CARD' : 'Card'}</span>
        <span className="close-payment close-payment-btn">
          <ClosePaymentButton />
        </span>
      </div>

      <OffersPanel contextTitle="CARD" />
    </div>
  );
}

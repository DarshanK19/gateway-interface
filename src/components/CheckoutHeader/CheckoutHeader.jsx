import ClosePaymentButton from '../ClosePaymentButton/ClosePaymentButton';
import OffersPanel from '../OffersPanel/OffersPanel';

export default function CheckoutHeader({ title, onBack, showClose = true }) {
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
        <span className="title">{title}</span>
        {showClose ? (
          <span className="close-payment close-payment-btn">
            <ClosePaymentButton />
          </span>
        ) : null}
      </div>
      {(title === "Payment Options" || title === "Netbanking" || title === "CARD" || title === "UPI" || title === "Wallet" || title === "EMI") && <OffersPanel contextTitle={title} />}
    </div>
  );
}

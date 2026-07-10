import { useCheckoutStore } from '../../context/CheckoutContext';
import { MODAL_TYPES } from '../Modals/modalTypes';

export default function ClosePaymentButton() {
  const store = useCheckoutStore();
  const openModal = store((state) => state.openModal);

  return (
    <button
      type="button"
      className="close-payment close-payment-btn"
      onClick={() => openModal(MODAL_TYPES.PAYMENT_CANCELLATION)}
      aria-label="Cancel payment"
    >
      &times;
    </button>
  );
}

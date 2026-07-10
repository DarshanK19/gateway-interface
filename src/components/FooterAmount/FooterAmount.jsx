import { useCheckoutStore } from '../../context/CheckoutContext';
import { MODAL_TYPES } from '../Modals/modalTypes';
import { formatAmount, getCurrencySymbol } from '../../utils/currencyFormatter';
import { useLabels } from '../../hooks/useLabels';
import { useOrderSummary } from '../../hooks/useOrderSummary';

export default function FooterAmount({ amount }) {
  const store = useCheckoutStore();
  const openModal = store((state) => state.openModal);
  const sessionData = store((state) => state.sessionData);
  const language = store((state) => state.language);
  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';
  const { getLabel } = useLabels();
  const summary = useOrderSummary(amount);

  return (
    <div className="amount">
      <strong>
        <span className="rupees-symbol">{getCurrencySymbol(currency)}</span>{formatAmount(summary.totalPayableNum, currency, language)}
      </strong>
      <button
        type="button"
        className="btn btn-link"
        onClick={() => openModal(MODAL_TYPES.ORDER_SUMMARY, { scope: 'panel', amountFallback: amount })}
      >
        {getLabel('view_details')}
      </button>
    </div>
  );
}

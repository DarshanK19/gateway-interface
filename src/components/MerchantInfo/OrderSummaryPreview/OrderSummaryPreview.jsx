import { useStepStore } from '../../../store/stepStore';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { useLabels } from '../../../hooks/useLabels';
import { MODAL_TYPES } from '../../Modals/modalTypes';
import './OrderSummaryPreview.scss';

export default function OrderSummaryPreview() {
  const sessionData = useStepStore((state) => state.sessionData);
  const store = useCheckoutStore();
  const openModal = store((state) => state.openModal);

  const amount = sessionData?.amount || sessionData?.order_amount || null;
  const currency = sessionData?.currency || null;
  const { getLabel } = useLabels();

  return (
    <div className="order-summary-preview">
      <div className="order-summary-preview__header">
        <h3 className="order-summary-preview__title">{getLabel('order_summary')}</h3>
        <button
          type="button"
          onClick={() => openModal(MODAL_TYPES.ORDER_SUMMARY, { scope: 'panel', amountFallback: amount })}
          className="order-summary-preview__view-btn"
        >
          {getLabel('view_details')}
        </button>
      </div>
      <div className="order-summary-preview__row">
        <p className="order-summary-preview__label">{getLabel('total_amount')}</p>
        <p className="order-summary-preview__amount">
          {amount ?? '--'} {currency && <span>{currency}</span>}
        </p>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import Modal from '../BaseModal/BaseModal';
import './OrderSummaryModal.scss';

import { formatAmount, getCurrencySymbol } from '../../../utils/currencyFormatter';
import { useLabels } from '../../../hooks/useLabels';

import { useOrderSummary, parseMoney } from '../../../hooks/useOrderSummary';

function Amount({ value, currency, language, negative = false, className = 'order-value' }) {
  return (
    <span className={className}>
      {negative ? '- ' : ''}
      {getCurrencySymbol(currency)} {formatAmount(value, currency, language)}
    </span>
  );
}

export default function OrderSummaryModal({
  show,
  onClose,
  scope = 'panel',
  amountFallback = null,
}) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const language = store((state) => state.language);
  const amountInputRef = useRef(null);

  const [isPartialPaymentEnabled, setIsPartialPaymentEnabled] = useState(false);
  const [editableAmount, setEditableAmount] = useState('');
  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';

  const data = useOrderSummary(amountFallback);

  const { getLabel } = useLabels();

  useEffect(() => {
    if (show) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsPartialPaymentEnabled(false);
      setEditableAmount(formatAmount(data.totalPayableNum, currency, language));
    }
  }, [data.totalPayableNum, show, currency, language]);

  useEffect(() => {
    if (!isPartialPaymentEnabled) return;

    const input = amountInputRef.current;
    if (!input) return;

    input.focus();
    input.select();
  }, [isPartialPaymentEnabled]);

  const payableAmountNum = useMemo(() => {
    if (!isPartialPaymentEnabled) return data.totalPayableNum;

    const typedAmount = parseMoney(editableAmount);
    if (typedAmount == null) return data.minimumPartialAmountNum;

    return Math.min(
      Math.max(typedAmount, data.minimumPartialAmountNum),
      data.totalPayableNum,
    );
  }, [
    data.minimumPartialAmountNum,
    data.totalPayableNum,
    editableAmount,
    isPartialPaymentEnabled,
  ]);

  const handlePartialToggle = () => {
    setIsPartialPaymentEnabled((prev) => !prev);
    setEditableAmount(formatAmount(data.totalPayableNum, currency, language));
  };

  const handleEditableAmountChange = (event) => {
    if (!isPartialPaymentEnabled) return;
    setEditableAmount(event.target.value.replace(/[^\d.]/g, ''));
  };

  const handleEditableAmountBlur = () => {
    setEditableAmount(formatAmount(payableAmountNum, currency, language));
  };

  const footer = (
    <>
      <div className={`total-payable-sec${isPartialPaymentEnabled ? ' partial-payment' : ''}`}>
      <div className="total-payable">{getLabel('total_payable')}</div>
        <div className="total-amount-values">
          <small>{getCurrencySymbol(currency)}</small>
          <span id="hide" className="hide-text">
            {formatAmount(payableAmountNum, currency, language)}
          </span>
          <span className="pay-amount-input">
            <input
              ref={amountInputRef}
              type="text"
              value={isPartialPaymentEnabled ? editableAmount : formatAmount(payableAmountNum, currency, language)}
              id="txt"
              className="amount-value remaining-amount-val"
              tabIndex={0}
              readOnly={!isPartialPaymentEnabled}
              onChange={handleEditableAmountChange}
              onBlur={handleEditableAmountBlur}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                pointerEvents: isPartialPaymentEnabled ? 'auto' : 'none',
              }}
            />
          </span>
          <div
            className="discount-border after-discount-value"
            style={{ display: isPartialPaymentEnabled ? 'block' : 'none' }}
          />
        </div>
      </div>
      <div className="pay-text partial-text">
        <button
          type="button"
          className="partial-link primary-link"
          onClick={handlePartialToggle}
          style={{
            display: isPartialPaymentEnabled ? 'none' : 'block',
            marginLeft: 'auto',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
          >
          {getLabel('make_partial_payment')}
        </button>
        <button
          type="button"
          className="reset-link primary-link"
          onClick={handlePartialToggle}
          style={{
            display: isPartialPaymentEnabled ? 'block' : 'none',
            marginLeft: 'auto',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
          >
          {getLabel('make_full_payment')}
        </button>
        <span className="minium-text">
          <span>{getLabel('minimum_amount_payable')}</span> {getCurrencySymbol(currency)}{' '}
          <span>{formatAmount(data.minimumPartialAmountNum, currency, language)}</span>
        </span>
      </div>
    </>
  );

  return (
    <Modal
      title={getLabel('order_summary')}
      show={show}
      onClose={onClose}
      scope={scope}
      className="order-summary-modal"
      footer={footer}
    >
      <div className="inner-content">
        <div className="container">
          <div className="order-info">
            <span className="order-heading">{getLabel('order_amount')}</span>
            <Amount value={data.orderAmountNum} currency={currency} language={language} />
          </div>
          <div className="order-info emi-nocost-text">
            <span className="order-heading">{getLabel('coupon_discount')}</span>
            <Amount value={data.couponDiscountNum} currency={currency} language={language} negative />
          </div>
          <div className="order-info">
            <span className="order-heading">{getLabel('order_total')}</span>
            <Amount value={data.orderTotalNum} currency={currency} language={language} />
          </div>
          <div className="order-info discount-offer emi-nocost-text">
            <span className="order-heading">{getLabel('no_cost_emi_discount')}</span>
            <Amount value={data.noCostEmiDiscountNum} currency={currency} language={language} negative className="order-value discount-value" />
          </div>
          <div className="order-info">
            <span className="order-heading">{getLabel('sub_total')}</span>
            <Amount value={data.subtotalNum} currency={currency} language={language} />
          </div>
          <div className="order-info">
            <span className="order-heading">{getLabel('platform_fee')}</span>
            <Amount value={data.platformFeeNum} currency={currency} language={language} />
          </div>
          <div className="order-info">
            <span className="order-heading">{getLabel('gst')}</span>
            <Amount value={data.gstNum} currency={currency} language={language} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

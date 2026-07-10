import { useMemo } from 'react';
import { useCheckoutStore } from '../context/CheckoutContext';

export function parseMoney(value) {
  if (value == null) return null;
  const normalized = String(value).replace(/[^\d.]/g, '');
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function firstDefinedNumber(...values) {
  for (const value of values) {
    const parsed = parseMoney(value);
    if (parsed != null) return parsed;
  }
  return null;
}

export function useOrderSummary(amountFallback = null) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const pricing = store((state) => state.pricing);
  const offers = store((state) => state.offers);
  const appliedOffer = store((state) => state.appliedOffer);

  return useMemo(() => {
    const pricingData = { ...(sessionData?.pricing || {}), ...(pricing || {}) };
    const activeOffer = appliedOffer || (offers?.length ? offers[0] : (sessionData?.offers?.[0] || null));

    const orderAmountNum =
      firstDefinedNumber(
        pricingData.order_amount,
        pricingData.orderAmount,
        pricingData.base_amount,
        pricingData.baseAmount,
        pricingData.total,
        pricingData.total_payable,
        pricingData.totalPayable,
        sessionData?.amount,
        amountFallback,
      ) ?? 0;

    const couponDiscountNum = Math.abs(
      firstDefinedNumber(
        pricingData.coupon_discount,
        pricingData.couponDiscount,
        activeOffer?.discount,
      ) ?? 0,
    );

    const orderTotalNum =
      firstDefinedNumber(
        pricingData.order_total,
        pricingData.orderTotal,
        pricingData.total_before_emi_discount,
        pricingData.totalBeforeEmiDiscount,
      ) ?? Math.max(orderAmountNum - couponDiscountNum, 0);

    const noCostEmiDiscountNum = Math.abs(
      firstDefinedNumber(
        pricingData.no_cost_emi_discount,
        pricingData.noCostEmiDiscount,
      ) ?? 0,
    );

    const subtotalNum =
      firstDefinedNumber(
        pricingData.sub_total,
        pricingData.subTotal,
        pricingData.subtotal,
      ) ?? Math.max(orderTotalNum - noCostEmiDiscountNum, 0);

    const platformFeeNum =
      firstDefinedNumber(pricingData.platform_fee, pricingData.platformFee) ?? 0;

    const gstNum =
      firstDefinedNumber(pricingData.gst, pricingData.GST, pricingData.tax) ?? 0;

    const totalPayableNum =
      firstDefinedNumber(
        pricingData.total_payable,
        pricingData.totalPayable,
      ) ?? (subtotalNum + platformFeeNum + gstNum);

    const configuredMinimumPartialAmount =
      firstDefinedNumber(
        pricingData.minimum_partial_amount,
        pricingData.minimumPartialAmount,
        pricingData.partial_payment_minimum,
        pricingData.partialPaymentMinimum,
        sessionData?.minimum_partial_amount,
      ) ?? 2000;

    const minimumPartialAmountNum = Math.min(
      configuredMinimumPartialAmount,
      totalPayableNum || configuredMinimumPartialAmount,
    );

    return {
      orderAmountNum,
      couponDiscountNum,
      orderTotalNum,
      noCostEmiDiscountNum,
      subtotalNum,
      platformFeeNum,
      gstNum,
      totalPayableNum,
      minimumPartialAmountNum,
    };
  }, [sessionData, pricing, offers, appliedOffer, amountFallback]);
}

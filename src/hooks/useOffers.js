import { useQuery } from '@tanstack/react-query';
import { useCheckoutStore } from '../context/CheckoutContext';
import { fetchDiscountCoupons } from '../api/offers';

export function useOffers() {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const currency = sessionData?.currency || sessionData?.order?.currency || 'INR';

  const merchantId = String(sessionData?.merchantId || sessionData?.merchant_id || 202209);
  const trackingId = String(sessionData?.trackingId || sessionData?.tracking_id || '17810741495695075');
  const netAmt = sessionData?.pricing?.total || sessionData?.amount || 6500.0;

  const { data, isLoading } = useQuery({
    queryKey: ['discount-coupons', merchantId, trackingId, currency, String(netAmt)],
    queryFn: () => fetchDiscountCoupons({
      currency: currency,
      merchantId: merchantId,
      trackingId: trackingId,
      netAmt: netAmt
    }),
    enabled: !!sessionData && !!merchantId && !!trackingId,
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });

  let availableOffers = [];
  let availableCoupons = [];

  if (data && Array.isArray(data)) {
    availableCoupons = data.map(coupon => {
      let methods = coupon.applicablePaymentMethods || [];
      if (!coupon.applicablePaymentMethods && coupon.promoPayOptType && coupon.promoPayOptType !== 'ALL') {
        methods = coupon.promoPayOptType.split(',').map(s => s.trim());
      }
      return {
        ...coupon,
        applicablePaymentMethods: methods,
        discount: coupon.discountValue || coupon.discount,
        discountType: coupon.promoType || coupon.discountType,
        heading: coupon.promoName || coupon.heading || coupon.code,
        terms: coupon.promoTerms ? [coupon.promoTerms] : [],
      };
    });
  }

  if (sessionData?.groupedPromotionsData) {
    try {
      const parsedPromotions = typeof sessionData.groupedPromotionsData === 'string'
        ? JSON.parse(sessionData.groupedPromotionsData)
        : sessionData.groupedPromotionsData;

      const flatOffers = [];
      for (const promoId in parsedPromotions) {
        const methodsObj = parsedPromotions[promoId];
        let promoObj = null;

        // Get the first offer object for this promoId to extract display details
        for (const method in methodsObj) {
          if (Array.isArray(methodsObj[method]) && methodsObj[method].length > 0) {
            promoObj = methodsObj[method][0];
            break;
          }
        }

        if (promoObj) {
          flatOffers.push({
            id: promoObj.promoId || promoId,
            code: promoObj.promoName || promoObj.promoId || promoId, // Using name as code for display if available
            heading: promoObj.promoName || 'Promotional Offer',
            description: promoObj.promotionDesc || '',
            discount: promoObj.discountValue,
            discountType: promoObj.promoType, // CASHBACK, DISCOUNT, REWARDS
            terms: promoObj.promoTerms ? [promoObj.promoTerms] : [],
            bankIcon: '/svg/netbanking/HDFC.svg', // Fallback icon
            applicablePaymentMethods: Object.keys(methodsObj),
            originalData: promoObj
          });
        }
      }
      
      availableOffers = flatOffers;
    } catch (e) {
      console.error('Error parsing groupedPromotionsData', e);
    }
  }


  return { availableOffers, availableCoupons, isLoading };
}

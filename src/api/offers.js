export const fetchDiscountCoupons = async (params) => {
  const { currency = 'INR', merchantId, trackingId, netAmt } = params;
  
  try {
    const url = import.meta.env.VITE_DISCOUNT_COUPON_LIST_PATH || '/api/ccavenue/ajax/getDiscountCouponList';
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currency,
        merchantId,
        trackingId,
        netAmt,
      }),
    });

    const result = await response.json();
    console.log('CCAvenue API Raw Response:', result);
    
    if (result.success && typeof result.data === 'string') {
      const parsedCoupons = [];
      const parts = result.data.split(';');
      const payload = parts.length > 1 ? parts[1] : parts[0];
      
      const items = payload.split('|').filter(Boolean);
      items.forEach((item) => {
        const fields = item.split('$');
        if (fields.length >= 5) {
          const discountType = fields[2]; // FLAT or PERC
          const discountValue = parseFloat(fields[4]);
          
          parsedCoupons.push({
            id: fields[0],
            code: fields[1],
            discountType: discountType,
            discountAmount: discountValue,
            heading: discountType === 'FLAT' 
              ? `Flat ${fields[3]} ${discountValue} Off` 
              : `${discountValue}% Off`,
            description: fields[5] === 'Orders Over' 
              ? `Valid on orders over ${fields[3]} ${fields[6]}` 
              : `Valid on ${fields[5]}`,
            bankIcon: '/svg/netbanking/HDFC.svg', // Default icon
            terms: [
              `Valid until ${new Date(fields[8]).toLocaleDateString()}`,
              fields[7] && parseFloat(fields[7]) > 0 ? `Max discount: ${fields[3]} ${fields[7]}` : null
            ].filter(Boolean)
          });
        }
      });
      console.log('Parsed Coupons:', parsedCoupons);
      return parsedCoupons;
    }

    return [];
  } catch (error) {
    console.error('Error fetching discount coupons:', error);
    return null;
  }
};

export const applyDiscountCoupon = async () => {
  // Mock endpoint for now since the actual validate/apply endpoint wasn't provided
  // We can simulate an API delay
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, message: 'Coupon applied successfully' });
    }, 800);
  });
};

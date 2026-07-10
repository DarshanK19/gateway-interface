import { CCAVENUE_PAYMENT_OPTION_MAP } from './sessionConfigHelpers';

/**
 * Validates if a specific payment method (like OPTCRDC, OPTDBCRD)
 * is allowed by the applied offer's applicable methods list.
 */
export const isMethodAllowedByOffer = (method, offer) => {
  if (!offer || !offer.applicablePaymentMethods || offer.applicablePaymentMethods.length === 0) {
    return true; // No method restrictions
  }
  return offer.applicablePaymentMethods.includes(method) || 
         offer.applicablePaymentMethods.some(m => CCAVENUE_PAYMENT_OPTION_MAP[m] === CCAVENUE_PAYMENT_OPTION_MAP[method]);
};

/**
 * Validates if the selected card matches the bank or BIN restrictions of the offer.
 * @param {Object} cardInfo - Object containing details about the card.
 *   - For saved cards: { payOptType: 'OPTCRDC', issuingBank: 'HDFC Bank', bin: '411111' }
 *   - For new cards: { payOptType: 'OPTCRDC', issuingBank: 'HDFC', bin: '411111' }
 * @param {Object} offer - The applied offer from CheckoutContext
 */
export const isOfferValidForCard = (cardInfo, offer) => {
  if (!offer) return true;

  // 1. Check if the payment method (Credit/Debit) is allowed
  if (cardInfo.payOptType && !isMethodAllowedByOffer(cardInfo.payOptType, offer)) {
    return false;
  }

  // 2. Check bank/BIN specific rules if they exist in originalData
  const originalData = offer.originalData || offer;
  
  // If the offer has a specific binList, validate against it
  if (originalData.binList && typeof originalData.binList === 'string' && cardInfo.bin) {
    const bins = originalData.binList.split(',').map(b => b.trim());
    const matchedBin = bins.some(b => cardInfo.bin.startsWith(b));
    if (!matchedBin) return false;
  }

  // If the offer has specific bankNames, validate against it
  if (originalData.bankNames && typeof originalData.bankNames === 'string' && cardInfo.issuingBank) {
    const allowedBanks = originalData.bankNames.toUpperCase().split(',').map(b => b.trim());
    const cardBank = cardInfo.issuingBank.toUpperCase().replace(' BANK', '').trim();
    
    // Very basic substring match since bank names from APIs can be inconsistent
    const matchedBank = allowedBanks.some(allowed => 
      cardBank.includes(allowed) || allowed.includes(cardBank)
    );
    if (!matchedBank) return false;
  }

  return true;
};

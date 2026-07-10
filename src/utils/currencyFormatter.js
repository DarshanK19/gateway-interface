export const getCurrencySymbol = (currencyCode = 'INR') => {
  if (!currencyCode) return '₹';
  
  try {
    const parts = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode.toUpperCase(),
    }).formatToParts(0);
    const symbolPart = parts.find(p => p.type === 'currency');
    return symbolPart ? symbolPart.value : currencyCode.toUpperCase();
  } catch (e) {
    return currencyCode.toUpperCase(); // Fallback if browser doesn't support the code
  }
};

const languageToNumberingSystem = {
  hi: 'deva',
  mr: 'deva',
  gu: 'gujr',
  bn: 'beng',
  kn: 'knda',
  ta: 'tamldec',
  te: 'telu',
  pa: 'guru',
  ar: 'arab',
};

export const formatAmount = (amount, currencyCode = 'INR', languageCode = 'en') => {
  if (amount == null) return '0.00';
  const normalized = String(amount).replace(/[^\d.]/g, '');
  if (!normalized) return String(amount);
  
  let locale = languageCode;
  if (currencyCode.toUpperCase() === 'INR' && !locale.includes('-')) {
    locale = `${languageCode}-IN`; 
  }

  const numberingSystem = languageToNumberingSystem[languageCode.toLowerCase()];

  const options = {
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  };

  if (numberingSystem) {
    options.numberingSystem = numberingSystem;
  }

  try {
    return Number(normalized).toLocaleString(locale, options);
  } catch (e) {
    return Number(normalized).toLocaleString('en-IN', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  }
};

export const replaceCurrencySymbol = (text, currencyCode = 'INR') => {
  if (typeof text !== 'string') return text;
  const symbol = getCurrencySymbol(currencyCode);
  return text.replace(/₹/g, symbol);
};

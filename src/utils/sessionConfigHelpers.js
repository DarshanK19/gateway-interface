import { sessionConfig } from '../config/sessionConfig';

const assetBaseUrl = import.meta.env.BASE_URL;

export const resolveAssetUrl = (src) => {
  if (!src || typeof src !== 'string') return '';
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  if (src.startsWith(assetBaseUrl)) return src;
  if (src.startsWith('/')) return `${assetBaseUrl}${src.slice(1)}`;
  return `${assetBaseUrl}${src}`;
};

const paymentLeadIcons = {
  CARD: '/checkout/svg/cards/credit-card.svg',
  UPI: '/svg/upi/upi.svg',
  NETBANKING: '/checkout/svg/netbanking/SBI.svg',
  WALLET: '/checkout/svg/wallet/paytm.svg',
  EMI: '/checkout/svg/cards/credit-card.svg',
  PAY_LATER: '/svg/Old/lazypay.png',
  BHARAT_QR: '/svg/upi/upi.svg',
  DIGITAL_RUPEE: '/svg/upi/upi.svg',
  NEFT_RTGS: '/checkout/svg/netbanking/ICICI.svg',
  ENACH: '/checkout/svg/netbanking/HDFC.svg',
  PAY_REWARD: '/checkout/svg/cards/mastercard.svg',
};

export const getLeadIconForMethod = (method) =>
  resolveAssetUrl(paymentLeadIcons[method.id] || method.icons?.[0] || '/svg/upi/upi.svg');

export const CCAVENUE_PAYMENT_OPTION_MAP = {
  OPTCARD: 'CARD',
  OPTCRDC: 'CARD',
  OPTDBCRD: 'CARD',
  OPTNBK: 'NETBANKING',
  OPTWLT: 'WALLET',
  OPTMOBP: 'UPI',
  OPTCASHC: 'CASH_CARD',
  OPTUPI: 'UPI',
  OPTNEFT: 'NEFT_RTGS',
  OPTEMI: 'EMI',
  OPTIVRS: 'IVRS',
  OPTRMT: 'REMITTANCE',
  OPTCHKOT: 'CHECKOUT',
  OPTBQR: 'BHARAT_QR',
  OPTNACH: 'ENACH',
  OPTPL: 'PAY_LATER',
  OKII: 'OKII_PAY',
  OPTSPOS: 'SOFT_POS',
  OPTRWRD: 'PAY_REWARD',
  OPTER: 'DIGITAL_RUPEE',
  OPTPOS: 'OFFLINE_PAYMENTS',
  OPTAPLPY: 'APPLE_PAY',
};

export const getDefaultPaymentMethods = () => sessionConfig.paymentMethods.map((method) => method.id);

export const getAllowedPaymentMethods = (methods) => {
  if (Array.isArray(methods) && methods.length > 0) {
    const mappedMethods = new Set();
    methods.forEach((methodObj) => {
      const method = typeof methodObj === 'string' ? methodObj : methodObj.payOptType;
      if (!method) return;
      const internalId = CCAVENUE_PAYMENT_OPTION_MAP[method] || method.toUpperCase();
      if (internalId) {
        mappedMethods.add(internalId);
      }
    });
    return Array.from(mappedMethods);
  }

  return getDefaultPaymentMethods();
};

export const getCountryDisplay = (country = sessionConfig.defaultCountry) => ({
  code: country.code,
  dialCode: country.dialCode,
  flag: country.flag,
  name: country.name,
});

export const getBankIconByBankName = (issuingBank) => {
  if (!issuingBank) return '/checkout/svg/netbanking/HDFC.svg';
  const bankName = String(issuingBank).toUpperCase();
  if (bankName.includes('STATE BANK OF INDIA') || bankName === 'SBI') return '/checkout/svg/netbanking/SBI.svg';
  if (bankName.includes('IDFC')) return '/checkout/svg/netbanking/IDFC First bank.svg';
  if (bankName.includes('JPMORGAN') || bankName.includes('CHASE')) return '/checkout/svg/netbanking/CHASE.svg';
  if (bankName.includes('HDFC')) return '/checkout/svg/netbanking/HDFC.svg';
  if (bankName.includes('ICICI')) return '/checkout/svg/netbanking/ICICI.svg';
  if (bankName.includes('HSBC')) return '/checkout/svg/netbanking/HSBC.svg';
  if (bankName.includes('RBL')) return '/checkout/svg/netbanking/RBL.svg';
  if (bankName.includes('AXIS')) return '/checkout/svg/netbanking/Axis.svg';
  if (bankName.includes('KOTAK')) return '/checkout/svg/netbanking/Kotak.svg';
  if (bankName.includes('INDIAN BANK') || bankName === 'INDIAN') return '/checkout/svg/netbanking/INDIAN.svg';
  return `/checkout/svg/netbanking/${String(issuingBank).replace(/ Bank.*$/i, '').trim()}.svg`;
};

export const mapApiSavedCards = (apiCards) => {
  if (!Array.isArray(apiCards)) return null;
  
  return apiCards.map((card, index) => {
    const cardNameLower = (card.payCardName || '').toLowerCase();
    
    let cssCardType = 'visa-card-l';
    if (cardNameLower.includes('master')) cssCardType = 'master-card-l';
    else if (cardNameLower.includes('amex')) cssCardType = 'amex-card-l';
    else if (cardNameLower.includes('diners')) cssCardType = 'diners-card-l';
    else if (cardNameLower.includes('rupay')) cssCardType = 'rupay-card-l';

    let cardIconPath = '/checkout/svg/cards/visa.svg';
    if (cardNameLower === 'amex') cardIconPath = '/checkout/svg/cards/AMEX.svg';
    else if (cardNameLower) cardIconPath = `/checkout/svg/cards/${cardNameLower}.svg`;

    const bankIconPath = getBankIconByBankName(card.payCardIssuingBank);

    return {
      id: card.id ? String(card.id) : `${card.payOptId}_${index}`,
      bankName: `${card.payCardIssuingBank || ''} ${card.payOptLabel || ''}`.trim() || 'Saved Card',
      last4: card.cardSuffix || 'XXXX',
      bankIcon: bankIconPath,
      cardIcon: cardIconPath,
      cardType: cssCardType,
      hasEmi: Boolean(
        (card.emiPlanId !== undefined && card.emiPlanId !== null && String(card.emiPlanId).trim() !== '') ||
        card.emiEnabled === 'Y' ||
        card.emi_enabled === 'Y' ||
        card.hasEmi === true ||
        card.hasEmi === 'Y' ||
        card.isEmiAvailable === true ||
        card.isEmiAvailable === 'Y' ||
        (Array.isArray(card.emiPlans) && card.emiPlans.length > 0) ||
        (Array.isArray(card.plans) && card.plans.length > 0)
      ),
      emiPlanId: card.emiPlanId || null,
      isInternational: Boolean(card.payCardNo && String(card.payCardNo).trim() !== ''),
      isDown: false,
      payOptType: card.payOption,
      apiData: card,
    };
  });
};

export { sessionConfig };

import { client } from './client';
import { encryptCardData } from '../utils/encryption';

const CARD_BIN_LENGTH = 9;
const CARD_BIN_PATH = import.meta.env.VITE_VALIDATE_CARD_BIN_PATH || '/api/validateCardBin';
const CARD_TYPE_PATH = import.meta.env.VITE_VALIDATE_CARD_TYPE_PATH || '/api/validateCardType';
const CARD_BANK_PATH = import.meta.env.VITE_VALIDATE_CARD_BANK_PATH || '/validateCardbank';
const CVVLESS_ELIGIBILITY_PATH = import.meta.env.VITE_CVVLESS_ELIGIBILITY_PATH || '/api/getCvvlessMid';
const SI_MID_PATH = import.meta.env.VITE_SI_MID_PATH || '/api/getSiMid';
const DELETE_CARD_PATH = import.meta.env.VITE_DELETE_CARD_PATH || '/api/deleteCustomerCards';
const UPDATE_TRANSACTION_PATH =
  import.meta.env.VITE_UPDATE_TRANSACTION_PATH || '/updateTransaction';
const CANCEL_TRANSACTIONS_PATH =
  import.meta.env.VITE_CANCEL_TRANSACTIONS_PATH || '/api/cancelTransactions';
const GET_EMI_PLAN_PATH =
  import.meta.env.VITE_GET_EMI_PLAN_PATH || 'https://qasecure3.ccavenue.com/api/getEmiPlan';

const isPresent = (value) => value !== undefined && value !== null && value !== '';

const pickFirst = (...values) => values.find(isPresent);

export const CARD_BRAND_ICON_CLASS = {
  amex: 'amex',
  americanexpress: 'amex',
  diners: 'diners',
  dinersclub: 'diners',
  mastercard: 'mastercard',
  master: 'mastercard',
  rupay: 'rupay',
  visa: 'visa',
  mswipe: 'mswipe',
};

export const getCardTrackingId = (sessionData = {}) =>
  String(
    pickFirst(
      sessionData.trackingId,
      sessionData.tracking_id,
      ''
    )
  );

export const getSettingSeamlessIntegration = (sessionData = {}) =>
  String(
    pickFirst(
      sessionData.settingSeamlessIntegration,
      sessionData.setting_seamless_integration,
      sessionData.seamlessIntegration,
      'Y'
    )
  ).toUpperCase();

export const getSettingVault = (sessionData = {}) =>
  String(
    pickFirst(
      sessionData.settingVault,
      sessionData.setting_vault,
      sessionData.vault,
      'Y'
    )
  ).toUpperCase();

export const normalizeCardBrand = (brand = '') =>
  String(brand).replace(/[^a-z0-9]/gi, '').toLowerCase();

/**
 * Extracts and normalizes the card brand icon class based on the detected brand name.
 * @param {string} brand - The detected card brand string (e.g., 'visa', 'mastercard').
 * @returns {string} The corresponding CSS class for the card icon.
 */
export const getCardIconClassFromBrand = (brand = '') =>
  CARD_BRAND_ICON_CLASS[normalizeCardBrand(brand)] || '';

/**
 * Extracts the 9-digit Card BIN number used for API validation.
 * @param {string} cardNumber - The full raw card number.
 * @returns {string} The 9-digit BIN string.
 */
export const getCardBinNumber = (cardNumber = '') =>
  String(cardNumber).replace(/\D/g, '').slice(0, CARD_BIN_LENGTH);

/**
 * Splits a standard MM/YY expiry string into a 2-digit month and 4-digit year.
 * The backend strictly requires a 4-digit year for validation.
 * @param {string} expiry - The expiry string (e.g., '12/26').
 * @returns {Object} Object containing expiryMonth and expiryYear.
 */
export const splitExpiry = (expiry = '') => {
  const digits = String(expiry).replace(/\D/g, '');
  const month = digits.slice(0, 2);
  const yearPart = digits.slice(2, 4);
  return {
    expiryMonth: month,
    expiryYear: yearPart ? `20${yearPart}` : '',
  };
};

export const getCardApiErrorMessage = (error) => {
  if (Array.isArray(error?.error?.errorList) && error.error.errorList.length > 0) {
    return error.error.errorList.join(', ');
  }
  return (
    error?.error?.errorMessage ||
    error?.error?.message ||
    error?.error?.errorDescription ||
    error?.errorMessage ||
    (typeof error?.error === 'string' ? error.error : null) ||
    error?.message ||
    'Unable to process card transaction'
  );
};

/**
 * Unwraps the standard API response structure, extracting the core data payload
 * and throwing errors if the API returns an explicit failure state.
 * @param {Object} response - The raw Axios response object.
 * @returns {Object} The unwrapped data object.
 * @throws {Error} If the API returns an error status or message.
 */
const unwrapCardResponse = (response) => {
  if (
    response?.success === false ||
    response?.code === -1 ||
    response?.code === '-1' ||
    response?.status === 'failed' ||
    response?.status === 'error' ||
    response?.status === 'REJECTED' ||
    response?.status === 'rejected' ||
    (response?.error && response?.error?.errorCode)
  ) {
    console.error("--- BACKEND API FAILURE ---", response);
    throw new Error(getCardApiErrorMessage(response));
  }

  return response?.data ?? response ?? {};
};

export const validateCardBin = async ({ trackingId, cardBinNumber }) => {
  const response = await client.post(CARD_BIN_PATH, {
    trackingId,
    cardBinNumber,
  });
  return unwrapCardResponse(response);
};

/**
 * Checks EMI plan eligibility for a given card BIN.
 * @param {Object} params - The query parameters.
 * @param {string|number} params.trackingId - The session tracking ID.
 * @param {string} params.cardBinNumber - The card BIN number.
 * @param {string|number} params.merchantId - The merchant ID.
 * @param {number} params.netAmt - The transaction net amount.
 * @returns {Promise<Object>} API response detailing EMI eligibility.
 */
export const getEmiPlan = async ({ trackingId, cardBinNumber, merchantId, netAmt }) => {
  const numericTrackingId = Number(trackingId);
  const numericMerchantId = Number(merchantId);
  const response = await client.post(GET_EMI_PLAN_PATH, {
    trackingId: Number.isFinite(numericTrackingId) ? numericTrackingId : trackingId,
    cardBinNumber: String(cardBinNumber || ''),
    merchantId: Number.isFinite(numericMerchantId) ? numericMerchantId : merchantId,
    netAmt: Number(netAmt || 0.0),
  });
  return unwrapCardResponse(response);
};

/**
 * Validates the full card number against the backend to determine if the card type
 * is supported by the gateway's current seamless integration settings.
 * @param {Object} params - The validation payload.
 * @param {string} params.trackingId - The session tracking ID.
 * @param {string} params.cardNumber - The full unencrypted card number.
 * @param {string} params.settingSeamlessIntegration - Server configuration flag.
 * @returns {Promise<Object>} API response detailing card type validity.
 */
export const validateCardType = async ({
  trackingId,
  cardNumber,
  settingSeamlessIntegration,
}) => {
  const response = await client.post(CARD_TYPE_PATH, {
    trackingId,
    cardNumber,
    settingSeamlessIntegration,
  });
  return unwrapCardResponse(response);
};

/**
 * Validates bank-specific parameters prior to executing the transaction update.
 * @param {Object} payload - The bank validation payload.
 * @returns {Promise<Object>} API response.
 */
export const validateCardBank = async (payload) => {
  const response = await client.post(CARD_BANK_PATH, payload);
  return unwrapCardResponse(response);
};

/**
 * Checks if the transaction is eligible for CVV-Less processing.
 * Defaults to 'N' for any failure scenario per API requirements.
 * @param {Object} payload - The eligibility payload.
 * @returns {Promise<Object>} API response containing cvvlessMidEligible.
 */
export const checkCvvlessEligibility = async (payload) => {
  try {
    const response = await client.post(CVVLESS_ELIGIBILITY_PATH, {
      command: 'getCvvlessMid',
      tokenNumber: '',
      ...payload,
    });

    if (
      response?.success === true &&
      response?.data &&
      String(response?.data?.cvvlessMidEligible).toUpperCase() === 'Y'
    ) {
      return { cvvlessMidEligible: 'Y' };
    }
    return { cvvlessMidEligible: 'N' };
  } catch {
    return { cvvlessMidEligible: 'N' };
  }
};

/**
 * Checks if SI MID is available for recurring payment processing.
 * @param {Object} payload - The SI MID request payload.
 * @returns {Promise<Object>} Raw API response containing SI MID status or error details.
 */
export const checkSiMidEligibility = async (payload) => {
  const response = await client.post(SI_MID_PATH, payload);
  return response;
};

/**
 * Deletes a saved customer card from the backend vault.
 * @param {Object} payload - The deletion payload containing customerCardId, tokenNumber, customerIdVault, merchantId.
 * @returns {Promise<Object>} API response detailing success or throwing a validation error.
 */
export const deleteCustomerCard = async (payload) => {
  const response = await client.post(DELETE_CARD_PATH, payload);
  return unwrapCardResponse(response);
};

/**
 * Extracts the 3D Secure/Bank Redirect URL from a successful transaction update response.
 * @param {Object} response - The API response object.
 * @returns {string} The redirect URL.
 */
export const getBankRedirectUrl = (response = {}) =>
  pickFirst(response.bankUrl, response.bank_url, response.redirectUrl, response.redirect_url, '');

/**
 * Extracts the literal HTML content required to build the bank iFrame or redirect page, 
 * usually returned as a fallback when a direct URL is not available.
 * @param {Object|string} response - The API response or raw HTML string.
 * @returns {string} The bank page HTML.
 */
export const getBankPageHtml = (response = {}) => {
  if (typeof response === 'string') {
    if (response === 'Error' || response.trim() === '') return '';
    return response;
  }

  const html = pickFirst(response.html, response.bankHtml, response.tcResponse, '');

  if (html === 'Error' || typeof html !== 'string') return ''; // Prevent accidentally rendering generic error strings as webpages

  return html;
};


//Hardcoded payload for testing purposes
const HARDCODED_UPDATE_TRANSACTION_MOCK = {
  command: 'updateTransaction',
  cardBinNumber: '400000000',
  settingMerCardBinCheck: 'N',
  paymentOption: 'OPTCRDC',
  cardName: 'Visa',
  currHtmlCode: '₹',
  coupenCode: '',
  regBins: 'Both',
  cardNumber:
    'bwMi65oxMtJjgcylnhG0KmCvmBsC9uiEPBT4f4pkqptFVfAKPWi2h8JmydyjbeaUF2Y4Yw8QARKfsmcM7KBViEsdlTxgujq8k269M5kqBGEgn5Vc2eNXL4Q3N6jPF3ScbytGOPT0bdpSzmWgnZrSknhxKWSDtGNSV6xGNLsfoLI=',
  expiryMonth:
    'HWzxt7TUoqPthUQVE5CDFVEYO4z1vhuCjgZ8hgIuL/JKbgjtOeInrY9aNddwOi06mssbbaV/doNvLmgYhTvrAKgdMqKULy8OElVHMRwSg/ZtzVvMgUS7hRVhBB1UEdiKPhzZKQZ4bZzLPxIH657yrnWjPwKAUZe8OyFoS+4HVPU=',
  expiryYear:
    'PWyrwAkusWGmBa/4CAfURUqWjEbLVDbUYrlkqVE4YlElepwACzntC9l7oN3OHr0PXuAN8beWJh7Bb8NgtWBxh8+lz7fFQ4M/QaY4l2PT0jlI1OOjoVeqLE7ktwqIF9Ex9fKgoBrSKerU9jcY+CWAADyhNYL2zBw7tVlzAe3FOmE=',
  cvvNumber:
    'AkjYaosZMRIoHrwQurd+ygpDIZETm0NbJwImMb5M/7JmBOt9TjFiVhBO810C7v4Acd3vtoWPFIKYG1PQtUW6OqACFW2GD+3Ovu59i8sOvFRZz3WrJxNuYGm/vFcmmUhLb/Z50uRgOGgLzucItHTZLyZuKy5cTqUPggoU2KAp3aU=',
  expiryDate: '',
  cardType: 'CRDC',
  promoCode: '',
  binCountry: '',
  pageForm: '#00648c',
  regDBAName: '',
  settingWebStoreName: 'RAW Dot Com',
  regEntityName: 'Test',
  pagelanguage: 'en',
  currency: 'INR',
  grossAmt: 1.0,
  settingBillingInformation: 'Y',
  invoiceLateFee: 0.0,
  invoiceDiscountValue: 0.0,
  orderType: 'OT-ORD',
  netAmt: 1.0,
  settingDisplayDiscountList: 'Y',
  merchantId: 3431811,
  settingPromotion: 'Y',
  settingFeeCharged: 'merchant',
  emiPlanId: '',
  flexmoneyPlanId: '',
  tokenNumber: '',
  settingSeamlessIntegration: 'N',
  isCvvlessMid: 'N',
  enableCVVLessTransaction: 'N',
  promoSKUCode: '',
  emiTenureId: '',
  customerCardId: 0,
  customerIdVault: '',
  settingShippingInformation: 'Y',
  settingEnableEditInvAmt: '',
  settingOneClick: 'Y',
  settingEnableSIHub: 'N',
  siTransaction: false,
  nonSiTransaction: 'Y',
  isSIAllow: 'N',
  settingSiAutoCheck: 'N',
  siType: '',
  siAmount: 0.0,
  siFreqType: '',
  siFrequency: 0,
  siStartDate: '',
  siEndDate: '',
  settingAAN_Number: 'N',
  AANNumber: '',
  allowRetry: 'Y',
  retryCount: 1,
  settingRetryPreference: 'null|null',
  paymentStatus: '',
  bankResponseMsg: '',
  pcView: 'redirect',
  mobView: 'redirect',
  device: 'PC',
  customerId: '',
  customerAddressId: 0,
  minInvoiceAmt: 0.0,
  otp: '',
  allowVPA: 'HDFC|ARTL|KMB|ICICI',
  defNtAmtChrgToCust: 1.0,
  settingEditPopulatedData: 'Y',
  settingEnableMinInvAmt: '',
  autoApplyDiscount: 'Y',
  promotionPlanIds: '',
  mobileNumber: '9595226054',
  settingVpaBlockList: '',
  gatewayId: '',
  cardEmiPlanIds: '',
  saveAddress: '',
  saveBillingAddress: '',
  saveNewBillingAddress: '',
  settingDiscountCoupon: 'Y',
  dbFlag: false,
  deepLink: '',
  cancelClickCount: '',
  settingDeepLink: 'Y',
  upiApp: '',
  UPIQR: 'Q',
  isWebSdk: '',
  settingEnableUpiQrMob: 'N',
  deepLinkAppNotFoundTimer: 10,
  upiIntentQRFlag: 'N',
  settingUpiCancel: 'N',
  settingDeepLinkTimer: '3:00',
  isMandate: '',
  upiPaymentFlag: '',
  callAuthStatusQuery: 'N',
  eNachIfscBank: '',
  settingTransPageTemplate: '3.0',
  eNachBankNameDisplay: '',
  eNachEndDate: '',
  eNachStartDate: '',
  challan: '',
  prePaymentOptionSelected: false,
  cancelComment: '',
  errorCode: 0,
  merchantOrderNo: '634690395',
  promoCodeFromReq: false,
  eNachBankCode: '',
  isRefCampaignAct: '',
  billTel: '9595226054',
  billEmail: 'chandrakant.patil@avenues.info',
  billName: 'Test',
  billingTel: '9595226054',
  billingEmail: 'chandrakant.patil@avenues.info',
  billAddress: 'Room no 1101, near Railway station Ambad',
  billZip: '425001',
  billCity: 'Indore',
  billState: 'MP',
  billCountry: 'India',
  shipName: 'Chaplin',
  shipTel: '9595226054',
  shipEmail: '',
  shipAddress: 'room no.701 near bus stand',
  shipZip: '425001',
  shipCity: 'Hyderabad',
  shipState: 'Andhra',
  shipCountry: 'India',
  creaditCard: 'on',
  invoiceAmt: 1.0,
  custCvvNumber: '',
  cvvnumber: '',
  PaymentCurr: 'on',
  neftBank: 'default',
  eNachCustName: 'Test',
  eNachCustEmail: 'chandrakant.patil@avenues.info',
  eNachCustMob: '9595226054',
  eNachCustAcc: '',
  reEntereNachCustAcc: '',
  'radio-c': 'on',
  eNachCustIFSC: '',
  eNachCustMICR: '',
  netBankingBank: 'default',
};

export const buildUpdateTransactionPayload = (payloadParams = {}) => {
  const {
    sessionData = {},
    trackingId,
    cardNumber = '',
    cvvNumber = '',
    expiryMonth = '',
    expiryYear = '',
    cardHolderName = '',
    cardName = '',
    cardBinNumber = '',
    saveCard,
    isSiEligible,
  } = payloadParams;

  const numericTrackingId = Number(trackingId);

  // console.log('--- RAW SESSION DATA ---', sessionData);

  // Extract customer and order info from sessionData with empty string fallbacks
  const mobileNumber = sessionData?.customer?.mobileNumber || sessionData?.mobileNumber || '';
  const email = sessionData?.customer?.email || sessionData?.email || '';
  const custName = sessionData?.customer?.name || sessionData?.name || '';
  const amount = sessionData?.pricing?.total ?? sessionData?.amount ?? 0.0;
  const merchantId = sessionData?.merchant?.id ?? sessionData?.merchantId ?? '';
  const currency = sessionData?.order?.currency ?? 'INR';

  // Extract RSA Public Key (It is typically passed in sessionData for CCavenue, or globally configured in .env)
  const ENV_RSA_KEY = import.meta.env.VITE_RSA_PUBLIC_KEY || '';
  const rsaKey = sessionData?.rsaKey || sessionData?.publicKey || ENV_RSA_KEY;

  const decodeHtml = (html) => {
    if (!html) return '';
    return html.replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(dec));
  };
  const decodedCurrHtmlCode = decodeHtml(sessionData?.currHtmlCode) || (currency === 'INR' ? '₹' : '');

  // console.log('--- RAW VALUES BEFORE ENCRYPTION ---', {
  //   cardNumber,
  //   cvvNumber,
  //   expiryMonth,
  //   expiryYear
  // });

  const encryptedCardNumber = encryptCardData(cardNumber, rsaKey);
  const encryptedCvvNumber = encryptCardData(cvvNumber, rsaKey);
  const encryptedExpiryMonth = encryptCardData(expiryMonth, rsaKey);
  const encryptedExpiryYear = encryptCardData(expiryYear, rsaKey);

  const dynamicPayload = {
    command: sessionData?.command || 'updateTransaction',
    cardBinNumber,
    trackingId: Number.isFinite(numericTrackingId) ? numericTrackingId : trackingId,
    settingMerCardBinCheck: sessionData?.settingMerCardBinCheck || 'N',
    paymentOption: sessionData?.paymentOption || 'OPTCRDC',
    cardName,
    currHtmlCode: decodedCurrHtmlCode,
    coupenCode: sessionData?.coupenCode || '',
    regBins: sessionData?.regBins || 'Both',
    cardNumber: encryptedCardNumber,
    expiryMonth: encryptedExpiryMonth,
    expiryYear: encryptedExpiryYear,
    cvvNumber: encryptedCvvNumber,
    expiryDate: sessionData?.expiryDate || '',
    cardType: payloadParams.cardType || sessionData?.cardType || 'CRDC',
    promoCode: sessionData?.promoCode || '',
    binCountry: sessionData?.binCountry || '',
    pageForm: sessionData?.pageForm || '#00648c',
    regDBAName: sessionData?.regDBAName || '',
    settingWebStoreName: sessionData?.settingWebStoreName || '',
    regEntityName: sessionData?.regEntityName || '',
    pagelanguage: sessionData?.pagelanguage || 'en',
    currency,
    grossAmt: amount,
    settingBillingInformation: sessionData?.settingBillingInformation || 'Y',
    invoiceLateFee: sessionData?.invoiceLateFee ?? 0.0,
    invoiceDiscountValue: sessionData?.invoiceDiscountValue ?? 0.0,
    orderType: sessionData?.orderType || 'OT-ORD',
    netAmt: amount,
    settingDisplayDiscountList: sessionData?.settingDisplayDiscountList || 'Y',
    merchantId,
    settingPromotion: sessionData?.settingPromotion || 'Y',
    settingFeeCharged: sessionData?.settingFeeCharged || 'merchant',
    emiPlanId: payloadParams.emiPlanId || sessionData?.emiPlanId || '',
    flexmoneyPlanId: sessionData?.flexmoneyPlanId || '',
    tokenNumber: sessionData?.tokenNumber || '',
    settingSeamlessIntegration: getSettingSeamlessIntegration(sessionData) || 'N',
    isCvvlessMid: sessionData?.isCvvlessMid || 'N',
    enableCVVLessTransaction: sessionData?.enableCVVLessTransaction || 'N',
    promoSKUCode: sessionData?.promoSKUCode || '',
    emiTenureId: sessionData?.emiTenureId || '',
    customerCardId: sessionData?.customerCardId ?? 0,
    customerIdVault: sessionData?.customerIdVault || '',
    settingShippingInformation: sessionData?.settingShippingInformation || 'Y',
    settingEnableEditInvAmt: sessionData?.settingEnableEditInvAmt || '',
    settingOneClick: sessionData?.settingOneClick || 'Y',
    settingEnableSIHub: sessionData?.settingEnableSIHub || 'N',
    siTransaction: isSiEligible && saveCard !== undefined ? saveCard : (sessionData?.siTransaction ?? false),
    tokenizeCard: saveCard !== undefined ? (saveCard ? 'Y' : 'N') : (sessionData?.tokenizeCard || 'N'),
    saveCard: saveCard !== undefined ? (saveCard ? 'Y' : 'N') : (sessionData?.saveCard || 'N'),
    nonSiTransaction: sessionData?.nonSiTransaction || 'Y',
    isSIAllow: sessionData?.isSIAllow || 'N',
    settingSiAutoCheck: sessionData?.settingSiAutoCheck || 'N',
    siType: sessionData?.siType || '',
    siAmount: sessionData?.siAmount ?? 0.0,
    siFreqType: sessionData?.siFreqType || '',
    siFrequency: sessionData?.siFrequency ?? 0,
    siStartDate: sessionData?.siStartDate || '',
    siEndDate: sessionData?.siEndDate || '',
    settingAAN_Number: sessionData?.settingAAN_Number || 'N',
    AANNumber: sessionData?.AANNumber || '',
    allowRetry: sessionData?.allowRetry || 'Y',
    retryCount: sessionData?.retryCount ?? 1,
    settingRetryPreference: sessionData?.settingRetryPreference || 'null|null',
    paymentStatus: sessionData?.paymentStatus || '',
    bankResponseMsg: sessionData?.bankResponseMsg || '',
    pcView: sessionData?.pcView || 'redirect',
    mobView: sessionData?.mobView || 'redirect',
    device: sessionData?.device || 'PC',
    customerId: sessionData?.customerId || '',
    customerAddressId: Number(sessionData?.customerAddressId) || 0,
    minInvoiceAmt: sessionData?.minInvoiceAmt ?? 0.0,
    otp: sessionData?.otp || '',
    allowVPA: sessionData?.allowVPA || 'HDFC|ARTL|KMB|ICICI',
    defNtAmtChrgToCust: sessionData?.defNtAmtChrgToCust ?? 1.0,
    settingEditPopulatedData: sessionData?.settingEditPopulatedData || 'Y',
    settingEnableMinInvAmt: sessionData?.settingEnableMinInvAmt || '',
    autoApplyDiscount: sessionData?.autoApplyDiscount || 'Y',
    promotionPlanIds: sessionData?.promotionPlanIds || '',
    mobileNumber,
    settingVpaBlockList: sessionData?.settingVpaBlockList || '',
    gatewayId: sessionData?.gatewayId || '',
    cardEmiPlanIds: payloadParams.cardEmiPlanIds || payloadParams.emiPlanId || sessionData?.cardEmiPlanIds || '',
    saveAddress: sessionData?.saveAddress || '',
    saveBillingAddress: sessionData?.saveBillingAddress || '',
    saveNewBillingAddress: sessionData?.saveNewBillingAddress || '',
    settingDiscountCoupon: sessionData?.settingDiscountCoupon || 'Y',
    dbFlag: sessionData?.dbFlag ?? false,
    deepLink: sessionData?.deepLink || '',
    cancelClickCount: sessionData?.cancelClickCount || '',
    settingDeepLink: sessionData?.settingDeepLink || 'Y',
    upiApp: sessionData?.upiApp || '',
    UPIQR: sessionData?.UPIQR || 'Q',
    isWebSdk: sessionData?.isWebSdk || '',
    settingEnableUpiQrMob: sessionData?.settingEnableUpiQrMob || 'N',
    deepLinkAppNotFoundTimer: Number(sessionData?.deepLinkAppNotFoundTimer) || 10,
    upiIntentQRFlag: sessionData?.upiIntentQRFlag || 'N',
    settingUpiCancel: sessionData?.settingUpiCancel || 'N',
    settingDeepLinkTimer: sessionData?.settingDeepLinkTimer || '3:00',
    isMandate: sessionData?.isMandate || '',
    upiPaymentFlag: sessionData?.upiPaymentFlag || '',
    callAuthStatusQuery: sessionData?.callAuthStatusQuery || 'N',
    eNachIfscBank: sessionData?.eNachIfscBank || '',
    settingTransPageTemplate: sessionData?.settingTransPageTemplate || '3.0',
    eNachBankNameDisplay: sessionData?.eNachBankNameDisplay || '',
    eNachEndDate: sessionData?.eNachEndDate || '',
    eNachStartDate: sessionData?.eNachStartDate || '',
    challan: sessionData?.challan || '',
    prePaymentOptionSelected: sessionData?.prePaymentOptionSelected ?? false,
    cancelComment: sessionData?.cancelComment || '',
    errorCode: sessionData?.errorCode ?? 0,
    merchantOrderNo: sessionData?.merchantOrderNo || '',
    promoCodeFromReq: sessionData?.promoCodeFromReq ?? false,
    eNachBankCode: sessionData?.eNachBankCode || '',
    isRefCampaignAct: sessionData?.isRefCampaignAct || '',
    billTel: mobileNumber,
    billEmail: email,
    billName: cardHolderName || custName,
    billingTel: mobileNumber,
    billingEmail: email,
    billAddress: sessionData?.billAddress || '',
    billZip: sessionData?.billZip || '',
    billCity: sessionData?.billCity || '',
    billState: sessionData?.billState || '',
    billCountry: sessionData?.billCountry || '',
    shipName: sessionData?.shipName || '',
    shipTel: sessionData?.shipTel || '',
    shipEmail: sessionData?.shipEmail || '',
    shipAddress: sessionData?.shipAddress || '',
    shipZip: sessionData?.shipZip || '',
    shipCity: sessionData?.shipCity || '',
    shipState: sessionData?.shipState || '',
    shipCountry: sessionData?.shipCountry || '',
    creaditCard: sessionData?.creaditCard || 'on',
    invoiceAmt: amount,
    custCvvNumber: '', // Leaving blank to match working mock (sending RSA string here breaks length validation)
    cvvnumber: '', // Leaving blank to match working mock
    PaymentCurr: sessionData?.PaymentCurr || 'on',
    neftBank: sessionData?.neftBank || 'default',
    eNachCustName: cardHolderName || custName,
    eNachCustEmail: email,
    eNachCustMob: mobileNumber,
    eNachCustAcc: sessionData?.eNachCustAcc || '',
    reEntereNachCustAcc: sessionData?.reEntereNachCustAcc || '',
    'radio-c': sessionData?.['radio-c'] || 'on',
    eNachCustIFSC: sessionData?.eNachCustIFSC || '',
    eNachCustMICR: sessionData?.eNachCustMICR || '',
    netBankingBank: sessionData?.netBankingBank || 'default',
  };

  return dynamicPayload;
};

/**
 * The core API wrapper for sending the final payment execution payload to the backend.
 * @param {Object} payload - The fully constructed and encrypted dynamic payload.
 * @returns {Promise<Object>} The API response detailing success or throwing a -1 validation error.
 */
export const updateTransaction = async (payload) => {
  const response = await client.post(UPDATE_TRANSACTION_PATH, payload);
  return unwrapCardResponse(response);
};

/**
 * Sends a request to cancel/abort an active transaction.
 * @param {Object} params - The cancellation request parameters.
 * @param {string|number} params.trackingId - The session tracking ID.
 * @param {string} params.cancelComment - User's cancellation comment or feedback.
 * @param {string} params.cardName - Cardholder name.
 * @param {string} params.paymentOption - Payment method option code (e.g., OPTCRDC).
 * @returns {Promise<Object>} API response object.
 */
export const cancelTransactions = async ({
  trackingId,
  cancelComment = '',
  cardName = '',
  paymentOption = 'OPTCRDC',
}) => {
  const numericTrackingId = Number(trackingId);
  const formattedTrackingId =
    Number.isFinite(numericTrackingId) && numericTrackingId > 0
      ? numericTrackingId
      : trackingId;

  const payload = {
    trackingId: formattedTrackingId,
    cancelComment: cancelComment || '',
    cardName: cardName || '',
    paymentOption: paymentOption || 'OPTCRDC',
  };

  const response = await client.post(CANCEL_TRANSACTIONS_PATH, payload);
  return response;
};

export const cancelTransaction = cancelTransactions;

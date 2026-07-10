import { useQuery } from '@tanstack/react-query';
import { getCorrelationHeaders } from '../utils/requestCorrelation';
import { getFallbackErrorMessage } from '../utils/errorHandling';

const isPresent = (value) => value !== undefined && value !== null && value !== '';

const pickFirst = (...values) => values.find(isPresent);

const pickSessionValue = (nextValue, previousValue) =>
  isPresent(nextValue) ? nextValue : previousValue;

const isOneClickCheckout = (raw) =>
  String(raw?.settingOneClick || raw?.settingoneClick || raw?.setting_one_click || raw?.oneClick || '').trim().toUpperCase() === 'Y';

const mapLanguages = (raw) => {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .map((item) => {
        if (typeof item === 'string') {
          return { languageCode: item, languageName: item };
        }
        let code = item?.languageCode || item?.languageName || 'en';
        if (code === 'zh') {
          if (item?.countryCode === 'CN' || item?.languageName === 'ChineseSimplified') {
            code = 'zh-CN';
            item.languageName = 'chinesesimplified';
          } else if (item?.countryCode === 'TW' || item?.languageName === 'ChineseTraditional') {
            code = 'zh-TW';
            item.languageName = 'chinesetraditional';
          }
        }
        return {
          languageCode: code,
          languageName: item?.languageName || item?.languageCode || 'English',
        };
      })
      .filter(Boolean);
  }

  return [{ languageCode: 'en', languageName: 'English' }];
};

const normalizeLanguageCode = (langCode) => {
  if (!langCode) return 'en';
  const lower = String(langCode).toLowerCase();
  const map = {
    hindi: 'hi', marathi: 'mr', gujarathi: 'gu', gujarati: 'gu',
    bengali: 'bn', kannada: 'kn', punjabi: 'pa', tamil: 'ta', telugu: 'te',
    spanish: 'es', french: 'fr', german: 'de', italian: 'it',
    japanese: 'ja', portugese: 'pt', portuguese: 'pt', arabic: 'ar',
    english: 'en', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW'
  };
  return map[lower] || lower;
};

const API_BASE = import.meta.env.VITE_API_BASE || '';
const CHECKOUT_SESSION_PATH =
  import.meta.env.VITE_CHECKOUT_SESSION_PATH || '/api/checkout/sessions';
const CHECKOUT_STATUS_PATH =
  import.meta.env.VITE_CHECKOUT_STATUS_PATH || CHECKOUT_SESSION_PATH;
const PAYMENT_STATUS_PATH =
  import.meta.env.VITE_API_PAYMENT_STATUS_PATH || CHECKOUT_STATUS_PATH;

const buildUrl = (basePath, requestId) => {
  const encodedRequestId = encodeURIComponent(requestId);
  const normalizedPath = basePath.startsWith('/') ? basePath : `${basePath}`;
  // alert(`${normalizedPath}/${encodedRequestId}`);
  return `${normalizedPath}/${encodedRequestId}`;
};

const normalizeCheckoutSession = (payload) => {
  const responsePayload = Array.isArray(payload) ? payload[0] : payload;
  const raw =
    responsePayload?.data && typeof responsePayload.data === 'object'
      ? { ...responsePayload.data, success: responsePayload.success, error: responsePayload.error }
      : responsePayload;

  if (!raw || typeof raw !== 'object') {
    return {};
  }

  const responseToMerchant = raw.responseToMerchant && typeof raw.responseToMerchant === 'object'
    ? raw.responseToMerchant
    : {};
  const normalizedRaw = { ...raw, ...responseToMerchant };
  const pricing = normalizedRaw.pricing || {};
  const uiConfig = normalizedRaw.uiConfig || normalizedRaw.ui_config || {};
  const oneClickCheckout = isOneClickCheckout(normalizedRaw);

  return {
    ...normalizedRaw,
    request_id: pickFirst(normalizedRaw.request_id, normalizedRaw.requestId, normalizedRaw.checkout_request_id, normalizedRaw.checkoutRequestId, ''),
    session_id: pickFirst(normalizedRaw.session_id, normalizedRaw.sessionId, normalizedRaw.reference_no, normalizedRaw.order_id, normalizedRaw.request_id, normalizedRaw.requestId, ''),
    state: pickFirst(normalizedRaw.state, normalizedRaw.status, normalizedRaw.order_status, 'CONTACT'),
    one_click_checkout: oneClickCheckout,
    amount: pickFirst(normalizedRaw.netAmt, normalizedRaw.amount, normalizedRaw.order_amount, normalizedRaw.order_amt, pricing.total, ''),
    currency: pickFirst(normalizedRaw.currency, normalizedRaw.currency_code, 'INR'),
    merchant: {
      name: pickFirst(
        normalizedRaw.merchant?.name,
        normalizedRaw.merchant_name,
        normalizedRaw.merchantName,
        normalizedRaw.settingWebStoreName,
        'N/A'
      ),
      logo: pickFirst(normalizedRaw.merchant?.logo, normalizedRaw.merchant_logo, normalizedRaw.merchantLogo, null),
      securedBy: pickFirst(normalizedRaw.merchant?.securedBy, normalizedRaw.secured_by, normalizedRaw.securedBy, 'Secured by'),
    },
    transaction_id: pickFirst(normalizedRaw.transaction_id, normalizedRaw.tracking_id, normalizedRaw.reference_no, ''),
    trackingId: pickFirst(normalizedRaw.trackingId, normalizedRaw.tracking_id, ''),
    tracking_id: pickFirst(normalizedRaw.tracking_id, normalizedRaw.trackingId, ''),
    settingVault: pickFirst(normalizedRaw.settingVault, normalizedRaw.setting_vault, normalizedRaw.vault, 'Y'),
    settingSeamlessIntegration: pickFirst(
      normalizedRaw.settingSeamlessIntegration,
      normalizedRaw.setting_seamless_integration,
      normalizedRaw.seamlessIntegration,
      'Y'
    ),
    order_id: pickFirst(
      normalizedRaw.order_id,
      normalizedRaw.order_no,
      normalizedRaw.orderNo,
      normalizedRaw.merchantOrderNo,
      normalizedRaw.merchant_order_no,
      normalizedRaw.order?.merchantOrderNo,
      normalizedRaw.order?.order_id,
      ''
    ),
    booking_id: pickFirst(
      normalizedRaw.merchantParam1,
      normalizedRaw.booking_id,
      normalizedRaw.bookingId,
      normalizedRaw.merchant_order_id,
      normalizedRaw.merchantOrderId,
      ''
    ),
    language: normalizeLanguageCode(pickFirst(normalizedRaw.pagelanguage, normalizedRaw.language, normalizedRaw.settingDefaultLanguage, normalizedRaw.defaultLanguage, normalizedRaw.default_language, normalizedRaw.pageLanguage, normalizedRaw.page_language, normalizedRaw.locale, 'en')),
    supported_languages: mapLanguages(normalizedRaw.supported_languages || normalizedRaw.languages || normalizedRaw.pageLanguageList),
    uiConfig: {
      theme: {
        name: pickFirst(uiConfig.theme?.name, normalizedRaw.theme_name, 'DEFAULT'),
        asset: pickFirst(uiConfig.theme?.asset, normalizedRaw.theme_asset, null),
      },
      security_badge: pickFirst(uiConfig.security_badge, normalizedRaw.secured_by, 'Secured by'),
      labels: uiConfig.labels || {},
    },
    pricing: {
      subtotal: pickFirst(normalizedRaw.subtotal, normalizedRaw.sub_total, pricing.subtotal, ''),
      tax: pickFirst(normalizedRaw.tax, normalizedRaw.tax_amount, pricing.tax, ''),
      total: pickFirst(normalizedRaw.netAmt, normalizedRaw.amount, normalizedRaw.order_amount, normalizedRaw.order_amt, pricing.total, ''),
    },
    contact: {
      mobile: pickFirst(normalizedRaw.mobileNumber, normalizedRaw.mobile, normalizedRaw.contact?.mobile, ''),
    },
    offers: normalizedRaw.offers || [],
    allowed_payment_methods: normalizedRaw.allowed_payment_methods || normalizedRaw.payment_methods || [],
    countryList: (normalizedRaw.countryList || [])
      .map((country) => ({
        name: country.countryName,
        code: country.countryAlpha2Code,
        dialCode: `+${country.countryIsdCode || ''}`,
        flag: `svg/flag/${(country.countryAlpha2Code || '').toLowerCase()}.svg`,
      })),
  };
};

const hasSessionAmount = (session) =>
  isPresent(session?.amount) || isPresent(session?.pricing?.total);

const hasSessionMerchant = (session) =>
  isPresent(session?.merchant?.name) ||
  isPresent(session?.merchant_name) ||
  isPresent(session?.merchantName);

const hasSessionOrder = (session) =>
  isPresent(session?.order_id) ||
  isPresent(session?.order_no) ||
  isPresent(session?.orderNo) ||
  isPresent(session?.merchantOrderNo) ||
  isPresent(session?.merchant_order_no) ||
  isPresent(session?.order?.merchantOrderNo) ||
  isPresent(session?.order?.order_id);

const isThinCheckoutSession = (session) =>
  !hasSessionAmount(session) || !hasSessionMerchant(session) || !hasSessionOrder(session);

export const mergeSessionFallback = (previousSession, nextSession) => {
  if (!previousSession || !nextSession || !isThinCheckoutSession(nextSession)) {
    return nextSession;
  }

  return {
    ...previousSession,
    ...nextSession,
    amount: pickSessionValue(nextSession.amount, previousSession.amount),
    merchant: {
      ...(previousSession.merchant || {}),
      ...(nextSession.merchant || {}),
      name: pickSessionValue(nextSession.merchant?.name, previousSession.merchant?.name),
      logo: pickSessionValue(nextSession.merchant?.logo, previousSession.merchant?.logo),
      securedBy: pickSessionValue(nextSession.merchant?.securedBy, previousSession.merchant?.securedBy),
    },
    order_id: pickSessionValue(nextSession.order_id, previousSession.order_id),
    booking_id: pickSessionValue(nextSession.booking_id, previousSession.booking_id),
    pricing: {
      ...(previousSession.pricing || {}),
      ...(nextSession.pricing || {}),
      subtotal: pickSessionValue(nextSession.pricing?.subtotal, previousSession.pricing?.subtotal),
      tax: pickSessionValue(nextSession.pricing?.tax, previousSession.pricing?.tax),
      total: pickSessionValue(nextSession.pricing?.total, previousSession.pricing?.total),
    },
  };
};

const parseCheckoutResponse = async (response) => {
  const text = await response.text();
  const trimmedText = text.trim();
  const contentType = response.headers.get('content-type') || '';
  const looksLikeJson = trimmedText.startsWith('{') || trimmedText.startsWith('[');

  if (!trimmedText) {
    return normalizeCheckoutSession(null);
  }

  if (!contentType.includes('application/json') && !looksLikeJson) {
    throw new Error(trimmedText || 'Checkout session response was not JSON');
  }

  let payload;
  try {
    payload = JSON.parse(trimmedText);
  } catch {
    throw new Error('Checkout session response was not valid JSON');
  }

  const responsePayload = Array.isArray(payload) ? payload[0] : payload;

  if (responsePayload && responsePayload.success === false) {
    const errorData = responsePayload.error || {};
    const errorMsg = errorData.errorDescription || errorData.message || responsePayload.message || 'Transaction initiation failed';
    const errorObj = new Error(errorMsg);
    errorObj.code = errorData.errorCode || errorData.code || 'API_ERROR';
    errorObj.status = 400;
    if (errorMsg === 'E_VALIDATION' && Array.isArray(errorData.errorList) && errorData.errorList.length > 0) {
      errorObj.errorList = errorData.errorList;
    }
    errorObj.transactionId = responsePayload.transactionId;
    errorObj.merchantOrderNo = responsePayload.merchantOrderNo;
    errorObj.orderUrl = responsePayload.orderUrl;
    throw errorObj;
  }

  return normalizeCheckoutSession(payload);
};

const getCheckoutSession = async (requestId, basePath = CHECKOUT_SESSION_PATH) => {
  if (!requestId) {
    throw new Error('Missing checkout request id');
  }

  if (import.meta.env.VITE_USE_API_MOCKS === 'true') {
    console.log('[Checkout session - MOCK MODE] Intercepting fetch for:', basePath, requestId);
    const isStatus = basePath === PAYMENT_STATUS_PATH || String(basePath).includes('/status');
    return normalizeCheckoutSession({
      success: true,
      data: {
        status: isStatus ? 'SUCCESSFUL' : 'CONTACT',
        orderStatus: isStatus ? 'SUCCESSFUL' : 'CONTACT',
        paymentStatus: isStatus ? 'SUCCESSFUL' : 'CONTACT',
        state: isStatus ? 'SUCCESSFUL' : 'CONTACT',
        amount: '1500.00',
        netAmt: '1500.00',
        currency: 'INR',
        merchant_name: 'Acme Corp (Mock Store)',
        order_id: 'ORD-MOCK-12345',
        session_id: requestId,
        request_id: requestId,
        transaction_id: requestId,
        tracking_id: requestId,
        trackingId: requestId,
        transaction_date: new Date().toLocaleString(),
      }
    });
  }

  const url = buildUrl(basePath, requestId);
    console.log('[Checkout session] GET', url);
    // alert('url : ' + url);
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...getCorrelationHeaders(),
      },
    });

    if (!response.ok) {
      const defaultMessage = getFallbackErrorMessage(response.status);
      const error = new Error(defaultMessage);
      error.status = response.status;

      try {
        const errorData = await response.json();
        if (errorData?.error?.errorCode || errorData?.error?.code) {
          error.code = errorData.error.errorCode || errorData.error.code;
        }
        if (errorData?.error?.errorDescription || errorData?.error?.message) {
          error.message = errorData.error.errorDescription || errorData.error.message;
        } else if (errorData?.message) {
          error.message = errorData.message;
        }

        if (error.message === 'E_VALIDATION' && Array.isArray(errorData?.error?.errorList)) {
          error.errorList = errorData.error.errorList;
        }

        if (errorData?.error?.returnUrl) {
          error.returnUrl = errorData.error.returnUrl;
        } else if (errorData?.returnUrl) {
          error.returnUrl = errorData.returnUrl;
        }

        if (errorData?.transactionId) error.transactionId = errorData.transactionId;
        if (errorData?.merchantOrderNo) error.merchantOrderNo = errorData.merchantOrderNo;
        if (errorData?.orderUrl) error.orderUrl = errorData.orderUrl;
      } catch {
        // Ignore json parse errors for error responses
      }

      throw error;
    }

    return parseCheckoutResponse(response);
};

export const useSession = (requestId, initialData) =>
  useQuery({
    queryKey: ['checkout-session', requestId],
    queryFn: () => getCheckoutSession(requestId),
    enabled: Boolean(requestId),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    retry: false,
    structuralSharing: mergeSessionFallback,
    initialData,
  });

export const useSessionStatus = (requestId) =>
  useQuery({
    queryKey: ['checkout-session-status', requestId],
    queryFn: () => getCheckoutSession(requestId, PAYMENT_STATUS_PATH),
    enabled: Boolean(requestId),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

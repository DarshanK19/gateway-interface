import { client } from './client';

const OTP_LENGTH = 6;
const DEFAULT_COUNTRY_ISD_CODE = 91;
const ONECLICK_VALIDATE_PATH =
  import.meta.env.VITE_ONECLICK_VALIDATE_CUSTOMER_PATH || '/validateCustomer';
const ONECLICK_VERIFY_PATH =
  import.meta.env.VITE_ONECLICK_VERIFY_CUSTOMER_PATH || '/verifyCustomeroneclick';
// const ONECLICK_LOG_PREFIX = '[OneClick OTP]';
// const SHOULD_LOG_ONECLICK =
//   import.meta.env.DEV || import.meta.env.VITE_ONECLICK_DEBUG === 'true';

const isPresent = (value) => value !== undefined && value !== null && value !== '';

const pickFirst = (...values) => values.find(isPresent);

const toPositiveInteger = (value) => {
  if (!isPresent(value)) return null;
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue > 0 ? numberValue : null;
};

const normalizeCountryIsdCode = (countryCode) => {
  const numberValue = Number(String(countryCode || '').replace(/\D/g, ''));
  return Number.isInteger(numberValue) && numberValue > 0
    ? numberValue
    : DEFAULT_COUNTRY_ISD_CODE;
};

const maskOneClickPayload = (payload = {}) => ({
  ...payload,
  otp: payload.otp ? `${String(payload.otp).length} digits` : payload.otp,
});

export const logOneClickDebug = (step, details = {}) => {
  void step;
  void details;
  // if (!SHOULD_LOG_ONECLICK) return;
  // console.log(ONECLICK_LOG_PREFIX, step, details);
};

export const getApiErrorMessage = (error) => {
  const fieldErrors = error?.fieldErrors;
  if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
    return fieldErrors
      .map((fieldError) => fieldError?.message)
      .filter(Boolean)
      .join(', ');
  }

  return error?.errorDescription || error?.message || 'Unable to complete verification';
};

const unwrapOneClickResponse = (response) => {
  if (response?.success === false) {
    throw new Error(getApiErrorMessage(response.error));
  }

  return response?.data ?? response ?? {};
};

export const getOneClickSessionValues = (sessionData = {}) => {
  const merchantId = toPositiveInteger(
    pickFirst(
      sessionData.merchantId,
      sessionData.merchant_id,
      sessionData.merchant?.id,
      sessionData.merchant?.merchantId
    )
  );
  const regId = toPositiveInteger(
    pickFirst(
      sessionData.regId,
      sessionData.reg_id,
      sessionData.registrationId,
      sessionData.registration_id,
      merchantId
    )
  );

  return {
    trackingId: String(
      pickFirst(
        sessionData.trackingId,
        sessionData.tracking_id,
        sessionData.transaction_id,
        sessionData.reference_no,
        sessionData.session_id,
        ''
      )
    ),
    regId,
    merchantId,
    regIdSource: regId === merchantId ? 'merchantId' : 'regId',
    orderCurr: String(
      pickFirst(
        sessionData.orderCurr,
        sessionData.order_curr,
        sessionData.currency,
        sessionData.currency_code,
        'INR'
      )
    )
      .toUpperCase(),
  };
};

export const validateOneClickCustomerPayload = (payload = {}) => {
  const {
    mobile,
    email,
    trackingId,
    regId,
    orderCurr,
    otp,
    merchantId,
    requireOtp = false,
    requireMerchantId = false,
  } = payload;

  if (!/^\d{10}$/.test(mobile || '')) {
    return 'Enter a valid 10-digit mobile number';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) {
    return 'Enter a valid email address';
  }

  if (!trackingId) {
    return 'Missing tracking id';
  }

  if ('orderCurr' in payload && !/^[A-Z]{3}$/.test(orderCurr || '')) {
    return 'Missing valid order currency';
  }

  if ('regId' in payload && (!Number.isInteger(regId) || regId <= 0)) {
    return 'Missing valid registration id';
  }

  if (requireOtp && !new RegExp(`^\\d{${OTP_LENGTH}}$`).test(otp || '')) {
    return 'Enter Verification Code';
  }

  if (requireMerchantId && (!Number.isInteger(merchantId) || merchantId <= 0)) {
    return 'Missing valid merchant id';
  }

  return '';
};

export const buildValidateCustomerPayload = ({
  mobile,
  email,
  countryCode,
  sessionData,
}) => {
  const sessionValues = getOneClickSessionValues(sessionData);

  const payload = {
    mobile,
    customerMobileCountryIsdCode: normalizeCountryIsdCode(countryCode),
    email,
    trackingId: sessionValues.trackingId,
    regId: sessionValues.regId,
    orderCurr: sessionValues.orderCurr,
  };

  logOneClickDebug('validate payload built', {
    payload,
    source: {
      countryCode,
      trackingIdPresent: Boolean(sessionValues.trackingId),
      regIdPresent: Boolean(sessionValues.regId),
      merchantIdPresent: Boolean(sessionValues.merchantId),
      regIdSource: sessionValues.regIdSource,
    },
  });

  return payload;
};

export const buildVerifyCustomerPayload = ({ otp, sessionData }) => {
  const sessionValues = getOneClickSessionValues(sessionData);
  const mobile = pickFirst(
    sessionData.mobile,
    sessionData.mobileNumber,
    sessionData.contact?.mobile,
    sessionData.contact?.phone,
    ''
  );
  const email = pickFirst(sessionData.email, sessionData.contact?.email, '');

  const payload = {
    trackingId: sessionValues.trackingId,
    mobile: String(mobile).replace(/\D/g, ''),
    email: String(email).trim(),
    otp,
    merchantId: sessionValues.merchantId,
  };

  logOneClickDebug('verify payload built', {
    payload: maskOneClickPayload(payload),
    source: {
      trackingIdPresent: Boolean(sessionValues.trackingId),
      merchantIdPresent: Boolean(sessionValues.merchantId),
    },
  });

  return payload;
};

export const validateOneClickCustomer = async (payload) => {
  logOneClickDebug('validate API request', {
    path: ONECLICK_VALIDATE_PATH,
    payload,
  });

  const response = await client.post(ONECLICK_VALIDATE_PATH, payload);
  logOneClickDebug('validate API response', response);
  return unwrapOneClickResponse(response);
};

export const verifyOneClickCustomer = async (payload) => {
  logOneClickDebug('verify API request', {
    path: ONECLICK_VERIFY_PATH,
    payload: maskOneClickPayload(payload),
  });

  const response = await client.post(ONECLICK_VERIFY_PATH, payload);
  logOneClickDebug('verify API response', response);
  return unwrapOneClickResponse(response);


  // MOCK DATA FOR LOCAL TESTING
  // console.log('MOCKING verifyOneClickCustomer response for testing');
  // return new Promise(resolve => setTimeout(() => resolve({
  //   customerDTO: {
  //     customerId: 12345,
  //     customerName: 'Mock User',
  //     customerEmail: 'mock.user@example.com',
  //     customerMobile: '9999999999',
  //     customerMobileIsdCode: '91',
  //     addrId: 'mock-addr-1',
  //     addrAddress: '123 Mock Street, Unit 4B',
  //     addrCity: 'Mumbai',
  //     addrState: 'Maharashtra',
  //     addrZip: '400001',
  //     addrCountry: 'India'
  //   },
  //   customerDTO:[],
  //   custShipAddrList: [
  //     {
  //       addrId: 'mock-ship-1',
  //       addrCustomerName: 'Mock User',
  //       addrPhone: '9999999999',
  //       addrAddress: '456 Delivery Avenue',
  //       addrCity: 'Mumbai',
  //       addrState: 'Maharashtra',
  //       addrZip: '400001',
  //       addrCountry: 'India',
  //       addrDefault: 'Y'
  //     }
  //   ]
    
  // }), 1000));






};



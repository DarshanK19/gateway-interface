import { getCorrelationHeaders } from '../utils/requestCorrelation';

const API_BASE = import.meta.env.VITE_API_BASE || "";
const CHECKOUT_SESSION_PATH =
  import.meta.env.VITE_SESSION_API_PATH ||
  import.meta.env.VITE_CHECKOUT_SESSION_PATH ||
  '/api/checkout/sessions';
const CHECKOUT_SESSION_WRITE_PATH =
  import.meta.env.VITE_SESSION_WRITE_API_PATH ||
  import.meta.env.VITE_CHECKOUT_SESSION_WRITE_PATH ||
  CHECKOUT_SESSION_PATH;

const BASE_PRICING = {
  subtotal: '1200',
  tax: '99',
  total: '1299',
};

const USE_MOCKS = import.meta.env.VITE_USE_API_MOCKS === 'true';

const withBaseSession = (overrides = {}) => ({
  session_id: overrides.session_id || '',
  amount: overrides.amount || BASE_PRICING.total,
  currency: overrides.currency || 'INR',
  transaction_id: overrides.transaction_id || '',
  tracking_id: overrides.tracking_id || '',
  ...overrides,
  merchant: {
    name: overrides.merchant?.name || '',
    logo: overrides.merchant?.logo || null,
    ...(overrides.merchant || {}),
  },
  pricing: { ...BASE_PRICING, ...(overrides.pricing || {}) },
});

// Mock responses for development
const mockResponses = {
  contact: { 
    ...withBaseSession({ state: 'OTP' }),
    contact: {
      phone: '9876543210',
      email: ''
    }
  },
  'verify-otp': { 
    ...withBaseSession({ state: 'BILLING' }),
    contact: {
      email: 'demo@example.com',
      phone: '9876543210'
    }
  },
  validateCustomer: {
    success: true,
    data: {
      customerId: 12345,
      campaignActive: true,
      otpSent: true,
      mobileExists: true,
      emailExists: false,
    },
    error: null,
  },
  verifyCustomeroneclick: {
    success: true,
    data: {
      customerId: 12345,
      verified: true,
    },
    error: null,
  },
  billing: { 
    ...withBaseSession({ state: 'SHIPPING' }),
    billing: {
      first_name: 'Rajesh',
      last_name: 'Kumar',
      address: '123 MG Road',
      city: 'Bangalore',
      state: 'Karnataka',
      postal_code: '560001',
      country: 'India'
    }
  },
  shipping: { 
    ...withBaseSession({ state: 'PAYMENT_SELECTION' }),
    shipping: {
      first_name: 'Rajesh',
      last_name: 'Kumar',
      address: '123 MG Road',
      city: 'Bangalore',
      state: 'Karnataka',
      postal_code: '560001',
      country: 'India'
    }
  },
  'payment-methods': { 
    methods: ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI'] 
  },
  'status': {
    ...withBaseSession({}),
    status: 'SUCCESS',
  },
  upi: {
    ...withBaseSession({ state: 'PAYMENT_SELECTION' }),
    status: 'AWAITING_PAYMENT',
    qr_code_data: 'upi://pay?pa=merchant@upi&pn=Acme+Store&am=1299&cu=INR&tn=Checkout',
    intent_url: 'upi://pay?pa=merchant@upi&pn=Acme+Store&am=1299&cu=INR&tn=Checkout'
  },
  card: { 
    ...withBaseSession({ state: 'OTP_VERIFICATION' }),
    status: '3DS_REQUIRED', 
    redirect_url: 'https://bank.com/3ds' 
  },
  netbanking: { 
    ...withBaseSession({ state: 'REDIRECT' }),
    actionUrl: "/checkout/mock-challenge-acs.html?request_id=258330701&trackingId=258330701",
    method: "POST",
    autoSubmit: true,
    formFields: {
      errorURL: "https://qasecure.ccavenue.com/inhouse/486/M_76045924/servlet/BankRespReceive",
      responseURL: "https://qasecure.ccavenue.com/inhouse/486/M_76045924/servlet/BankRespReceive",
      tranportalId: "76045924",
      trandata: "0f43d9b2336f97ddf29f35192a5c5864456046f1966b70f1e5c4ee4f49ad1a7a71289d29fb7e697c0dd11d28ec0f7e29f287454507bdcaaf5767a18c3a4f3846655529b16592a52054535c9382266694711ac76fb678e1d2eff084d5420fe918"
    },
    loaderPage: {
      merchantName: "CROCS",
      merchantWebStorename: "CROCS",
      merchantLogo: "https://qadashboard.ccavenue.com/ImgStore/Images/235718_GtwSetlogo_1754896506319.png",
      bankName: "ICICI Bank",
      bankLogo: "https://qasecure.ccavenue.com/images/template2/netbanking/ICICI.svg",
      amount: "2.25",
      currency: "INR",
      requestId: "258330701",
      heading: "Redirecting to ICICI Bank",
      subHeading: "Please wait while we process your request",
      footerText: "Secured by",
      securedByLogo: "https://qasecure.ccavenue.com/images/template2/cc-avenues-logo.png"
    }
  },
  wallet: { 
    ...withBaseSession({ state: 'OTP_VERIFICATION' }),
    redirect_url: 'https://wallet.com/auth' 
  },
  emi: { 
    ...withBaseSession({ state: 'OTP_VERIFICATION' }),
    status: 'PENDING' 
  },
  validateCardBin: {
    code: 1,
    message: "Success",
    data: {
      cardBin: "545964882",
      cardBrand: "MASTERCARD",
      cardType: "CREDIT",
      issuingBank: "HDFC BANK",
      country: "IND",
      is3DsEnabled: "Y",
      cardTypeDetails: {
        issuingBank: "HDFC BANK",
        cardType: "CREDIT",
        cardBrand: "MASTERCARD"
      }
    }
  },
  validateCardType: {
    code: 1,
    message: "Success",
    data: {
      cardType: "CREDIT",
      cardBrand: "MASTERCARD",
      isEmiAvailable: "Y",
      isSiAvailable: "N",
      isRewardAvailable: "N",
      cardTypeDetails: {
        issuingBank: "HDFC BANK",
        cardType: "CREDIT",
        cardBrand: "MASTERCARD"
      }
    }
  },
  updateTransaction: {
    // --- INHOUSE FLOW (Kuldeep Singh's JSON Redirect) ---
    // Returns direct bank redirection without DDC profiling
    status: "CUSTOMER_ACTION",
    nextAction: "SHOW_CHALLENGE",
    error: null,
    artifacts: {
      challenge: {
        actionUrl: "/checkout/mock-challenge-acs.html?request_id=2130000002152796&trackingId=2130000002152796",
        method: "POST",
        autoSubmit: true,
        provider: "INHOUSE",
        formFields: {
          errorURL: "https://qasecure.ccavenue.com/inhouse/486/M_76045924/servlet/BankRespReceive",
          responseURL: "https://qasecure.ccavenue.com/inhouse/486/M_76045924/servlet/BankRespReceive",
          tranportalId: "76045924",
          trandata: "0f43d9b2336f97ddf29f35192a5c5864456046f1966b70f1e5c4ee4f49ad1a7a71289d29fb7e697c0dd11d28ec0f7e29f287454507bdcaaf5767a18c3a4f3846655529b16592a52054535c9382266694711ac76fb678e1d2eff084d5420fe918"
        },
        loaderPage: {
          merchantName: "CROCS",
          merchantWebStorename: "CROCS",
          merchantLogo: "https://qadashboard.ccavenue.com/ImgStore/Images/235718_GtwSetlogo_1754896506319.png",
          bankName: "ICICI Bank",
          bankLogo: "https://qasecure.ccavenue.com/images/template2/netbanking/ICICI.svg",
          amount: "2.25",
          currency: "INR",
          requestId: "258330701",
          heading: "Redirecting to ICICI Bank",
          subHeading: "Please wait while we process your request",
          footerText: "Secured by",
          securedByLogo: "https://qasecure.ccavenue.com/images/template2/cc-avenues-logo.png"
        }
      }
    },
    renderedContent: null,
    transaction: { trackingId: "2130000002152796", status: "PROCESSING" }
  },
  'verify-enrollment': {
    status: "CUSTOMER_ACTION",
    nextAction: "SHOW_CHALLENGE",
    error: null,
    artifacts: {
      challenge: {
        actionUrl: "/checkout/mock-challenge-acs.html?request_id=2130000002152796&trackingId=2130000002152796",
        method: "POST",
        autoSubmit: true,
        provider: "MPGS",
        formFields: {
          errorURL: "https://qasecure.ccavenue.com/inhouse/486/M_76045924/servlet/BankRespReceive",
          responseURL: "https://qasecure.ccavenue.com/inhouse/486/M_76045924/servlet/BankRespReceive",
          tranportalId: "76045924",
          trandata: "0f43d9b2336f97ddf29f35192a5c5864456046f1966b70f1e5c4ee4f49ad1a7a71289d29fb7e697c0dd11d28ec0f7e29f287454507bdcaaf5767a18c3a4f3846655529b16592a52054535c9382266694711ac76fb678e1d2eff084d5420fe918",
          creq: "eyJhbGciOiJSUzI1NiJ9.mock_mpgs_creq_token"
        },
        loaderPage: {
          merchantName: "CROCS",
          merchantWebStorename: "CROCS",
          merchantLogo: "https://qadashboard.ccavenue.com/ImgStore/Images/235718_GtwSetlogo_1754896506319.png",
          bankName: "ICICI Bank",
          bankLogo: "https://qasecure.ccavenue.com/images/template2/netbanking/ICICI.svg",
          amount: "2.25",
          currency: "INR",
          requestId: "258330701",
          heading: "Redirecting to ICICI Bank",
          subHeading: "Please wait while we process your request",
          footerText: "Secured by",
          securedByLogo: "https://qasecure.ccavenue.com/images/template2/cc-avenues-logo.png"
        }
      }
    },
    renderedContent: null,
    transaction: { trackingId: "2130000002152796", status: "PROCESSING" }
  },
};


// Simulate API delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const isAbsoluteUrl = (value = '') => /^https?:\/\//i.test(value);

const joinUrl = (base, path) => {
  if (isAbsoluteUrl(path)) {
    return path;
  }

  const normalizedBase = base.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
};

const parseResponse = async (response) => {
  const text = await response.text();
  const trimmedText = text.trim();
  const looksLikeJson = trimmedText.startsWith('{') || trimmedText.startsWith('[');
  const contentType = response.headers.get('content-type') || '';
  let data = null;

  if (trimmedText && (contentType.includes('application/json') || looksLikeJson)) {
    try {
      data = JSON.parse(trimmedText);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const fieldErrorMessage = Array.isArray(data?.error?.fieldErrors)
      ? data.error.fieldErrors.map((fieldError) => fieldError?.message).filter(Boolean).join(', ')
      : '';
    const error =
      fieldErrorMessage ||
      data?.error?.errorDescription ||
      data?.message ||
      (typeof data?.error === 'string' ? data.error : '') ||
      trimmedText ||
      response.statusText ||
      `Request failed (${response.status})`;
    throw new Error(error);
  }

  return data ?? (trimmedText ? { message: trimmedText } : null);
};

const buildRequestUrl = (path, sessionPath = CHECKOUT_SESSION_PATH) => {
  const sessionMatch = path.match(/^\/session\/([^/]+)(\/.*)?$/);

  if (sessionMatch) {
    const [, sessionId, suffix = ''] = sessionMatch;
    return joinUrl(API_BASE, `${sessionPath}/${encodeURIComponent(sessionId)}${suffix}`);
  }

  return joinUrl(API_BASE, path);
};

export const client = {
  get: async (path) => {
    let endpoint = path.split('/').pop();
    if (!endpoint || endpoint.match(/^[a-f0-9-]+$|^\d+$/)) {
      const parts = path.split('/');
      endpoint = parts[parts.length - 2];
    }
    if (USE_MOCKS) {
      if (mockResponses[endpoint]) {
        await delay(600);
        return Promise.resolve(mockResponses[endpoint]);
      }
      if (path.includes('/sessions/') || endpoint === 'sessions') {
        await delay(600);
        return Promise.resolve(withBaseSession({ state: 'PAYMENT_SELECTION' }));
      }
      if (path.includes('/status/') || endpoint === 'status') {
        await delay(600);
        return Promise.resolve(withBaseSession({ status: 'SUCCESS' }));
      }
    }
    const response = await fetch(buildRequestUrl(path, CHECKOUT_SESSION_WRITE_PATH), {
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...getCorrelationHeaders(),
      },
    });
    return parseResponse(response);
  },

  post: async (path, body) => {
    let endpoint = path.split('/').pop();
    
    // If endpoint looks like a number or session ID, try the previous part
    if (!endpoint || endpoint.match(/^[a-f0-9-]+$|^\d+$/)) {
      const parts = path.split('/');
      endpoint = parts[parts.length - 2];
    }
    
    if (USE_MOCKS) {
      console.log('API POST to:', path, '-> endpoint:', endpoint, 'body:', body);
    }
    
    if (USE_MOCKS && endpoint === 'verify-payment-otp') {
      await delay(600);
      return Promise.resolve(withBaseSession({ state: 'PROCESSING', status: 'OTP_VERIFIED' }));
    }
    
    if (USE_MOCKS && endpoint === 'verify-otp') {
      await delay(600);
      return Promise.resolve(mockResponses['verify-otp']);
    }
    
    if (USE_MOCKS && endpoint === 'billing' && body.use_same_for_shipping) {
      await delay(600);
      return Promise.resolve(withBaseSession({
        state: 'PAYMENT_SELECTION',
        billing: {
          first_name: body.customer_name?.split(' ')[0] || 'Customer',
          last_name: body.customer_name?.split(' ').slice(1).join(' ') || '',
          address: body.billing_address,
          city: body.city,
          state: body.state,
          postal_code: body.postal_code,
          country: 'India'
        },
        shipping: {
          first_name: body.customer_name?.split(' ')[0] || 'Customer',
          last_name: body.customer_name?.split(' ').slice(1).join(' ') || '',
          address: body.billing_address,
          city: body.city,
          state: body.state,
          postal_code: body.postal_code,
          country: 'India'
        }
      }));
    }
    
    if (USE_MOCKS && mockResponses[endpoint]) {
      await delay(600);
      return Promise.resolve(mockResponses[endpoint]);
    }
    
    if (USE_MOCKS) {
      console.log('No mock response found for endpoint:', endpoint, 'falling back to real API');
    }

    const response = await fetch(buildRequestUrl(path), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...getCorrelationHeaders(body),
      },
      body: JSON.stringify(body),
    });
    return parseResponse(response);
  },
};

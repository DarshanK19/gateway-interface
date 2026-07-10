// src/utils/errorHandling.js

export const getFallbackErrorMessage = (status) => {
  const fallbackMessages = {
    400: 'The server cannot process the request due to malformed syntax.',
    401: 'Authentication is required, and the credentials provided were invalid or missing.',
    403: 'The server understands the request, but refuses to authorize it due to lack of permissions.',
    404: 'The requested URL cannot be found on the server.',
    429: 'You have sent too many requests in a given amount of time (rate-limiting).',
    500: 'The server encountered an unexpected condition that prevented it from fulfilling the request.',
    503: 'The server is currently unavailable (usually due to overloading or maintenance).'
  };
  return fallbackMessages[status] || `Failed to fetch checkout session (${status})`;
};

export const getMockErrorResponse = (requestId) => {
  if (requestId === 'error-400') {
    const err = new Error('The server cannot process the request due to malformed syntax.');
    err.status = 400;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-401') {
    const err = new Error('Authentication is required, and the credentials provided were invalid or missing.');
    err.status = 401;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-402') {
    const err = new Error('Merchant validation failed');
    err.status = 402;
    err.code = '402';
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-403') {
    const err = new Error('The server understands the request, but refuses to authorize it due to lack of permissions.');
    err.status = 403;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-404') {
    const err = new Error('The requested URL cannot be found on the server.');
    err.status = 404;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-429') {
    const err = new Error('You have sent too many requests in a given amount of time (rate-limiting).');
    err.status = 429;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-expired') {
    const err = new Error('Session has expired.');
    err.status = 419;
    err.code = 'SESSION_EXPIRED';
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-e-validation') {
    const err = new Error('E_VALIDATION');
    err.status = 400;
    err.code = '113';
    err.errorList = ["21001:order_id:Required parameter missing.", "21002:currency: Required paramter missing", "31003:Amount: Invalid Parameter"];
    err.transactionId = 45654654;
    err.merchantOrderNo = "";
    err.orderUrl = "192.168.105.181:5173";
    return err;
  }
  if (requestId === 'error-500') {
    const err = new Error('The server encountered an unexpected condition that prevented it from fulfilling the request.');
    err.status = 500;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  if (requestId === 'error-503') {
    const err = new Error('The server is currently unavailable (usually due to overloading or maintenance).');
    err.status = 503;
    err.returnUrl = 'https://www.merchant.com';
    return err;
  }
  return null;
};

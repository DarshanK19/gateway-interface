export const getCheckoutRequestIdFromUrl = () => {
  if (typeof window === 'undefined') return '';

  const params = new URLSearchParams(window.location.search);
  return (
    params.get('request_id') ||
    params.get('requestId') ||
    params.get('checkout_request_id') ||
    params.get('trackingId') ||
    params.get('tracking_id') ||
    params.get('session_id') ||
    ''
  );
};

export const getCorrelationId = (source = {}) => {
  if (typeof source === 'object' && source !== null) {
    const id = source.requestId || source.request_id || source.checkout_request_id || source.sessionId || source.session_id;
    if (id && id !== 'undefined' && id !== 'null') return String(id);
  }

  if (typeof window !== 'undefined' && window.__CHECKOUT_SESSION_DATA__) {
    const session = window.__CHECKOUT_SESSION_DATA__;
    const id = session.requestId || session.request_id || session.checkout_request_id || session.sessionId || session.session_id;
    if (id && id !== 'undefined' && id !== 'null') return String(id);
  }

  return getCheckoutRequestIdFromUrl();
};

export const getTrackingId = (source = {}) => {
  if (typeof source === 'object' && source !== null) {
    const id = source.trackingId || source.tracking_id || source.tracking_no || source.trackingNo;
    if (id && id !== 'undefined' && id !== 'null') return String(id);
  }

  if (typeof window !== 'undefined' && window.__CHECKOUT_SESSION_DATA__) {
    const session = window.__CHECKOUT_SESSION_DATA__;
    const id = session.trackingId || session.tracking_id || session.tracking_no || session.trackingNo;
    if (id && id !== 'undefined' && id !== 'null') return String(id);
  }

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const urlId =
      params.get('trackingId') ||
      params.get('tracking_id') ||
      params.get('tracking_no') ||
      params.get('trackingNo') ||
      '';
    if (urlId && urlId !== 'undefined' && urlId !== 'null') return urlId;
  }

  return '';
};

export const getOrderId = (source = {}) => {
  if (typeof source === 'object' && source !== null) {
    const id =
      source.orderId ||
      source.order_id ||
      source.order?.id ||
      source.order?.order_id ||
      source.order_no ||
      source.merchantOrderNo;
    if (id && id !== 'undefined' && id !== 'null') return String(id);
  }

  if (typeof window !== 'undefined' && window.__CHECKOUT_SESSION_DATA__) {
    const session = window.__CHECKOUT_SESSION_DATA__;
    const id =
      session.orderId ||
      session.order_id ||
      session.order?.id ||
      session.order?.order_id ||
      session.order_no ||
      session.merchantOrderNo;
    if (id && id !== 'undefined' && id !== 'null') return String(id);
  }

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const urlId =
      params.get('order_id') ||
      params.get('orderId') ||
      params.get('order_no') ||
      params.get('orderNo') ||
      '';
    if (urlId && urlId !== 'undefined' && urlId !== 'null') return urlId;
  }

  return '';
};

export const getCorrelationHeaders = (source = {}) => {
  const correlationId = getCorrelationId(source);
  const trackingId = getTrackingId(source);
  const orderId = getOrderId(source);

  const headers = {};
  if (correlationId) {
    headers['X-Correlation-ID'] = correlationId;
  }
  if (trackingId) {
    headers['X-Tracking-ID'] = trackingId;
  }
  if (orderId) {
    headers['X-Order-ID'] = orderId;
  }
  return headers;
};

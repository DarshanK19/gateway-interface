import { client } from './client';

const SESSION_TIMEOUTS_PATH =
  import.meta.env.VITE_SESSION_TIMEOUTS_PATH || '/api/sessionTimeOuts';

/**
 * Sends a request to handle transaction session timeout across all payment options.
 * @param {Object} params - The timeout request parameters.
 * @param {string|number} params.trackingId - The session tracking ID.
 * @param {string} params.settingTransPageTemplate - Template version (default 3.0).
 * @param {string} params.paymentOption - Payment method option code (e.g., OPTCRDC, OPTNBK, OPTUPI).
 * @returns {Promise<Object>} API response object.
 */
export const sessionTimeOuts = async ({
  trackingId,
  settingTransPageTemplate = '3.0',
  paymentOption = '',
}) => {
  const numericTrackingId = Number(trackingId);
  const formattedTrackingId =
    Number.isFinite(numericTrackingId) && numericTrackingId > 0
      ? numericTrackingId
      : trackingId;

  const payload = {
    trackingId: formattedTrackingId,
    settingTransPageTemplate,
    paymentOption: paymentOption || '',
  };

  const response = await client.post(SESSION_TIMEOUTS_PATH, payload);
  return response;
};


const readSetting = (sessionData, keys) => {
  const settingKey = keys.find((key) => sessionData?.[key] !== undefined && sessionData?.[key] !== null);
  return settingKey ? sessionData[settingKey] : undefined;
};

export const isSettingEnabled = (value) =>
  value === true || String(value || '').trim().toUpperCase() === 'Y';

export const getCheckoutSettings = (sessionData = {}) => ({
  oneClick: isSettingEnabled(readSetting(sessionData, [
    'settingOneClick',
    'settingoneClick',
    'setting_one_click',
    'oneClick',
    'one_click_checkout',
  ])),
  billing: isSettingEnabled(readSetting(sessionData, [
    'settingBillingInformation',
    'settingbillingInformation',
    'setting_billing_information',
    'billingInformation',
    'billing_information',
  ])),
  shipping: isSettingEnabled(readSetting(sessionData, [
    'settingShippingInformation',
    'settingshippingInformation',
    'setting_shipping_information',
    'shippingInformation',
    'shipping_information',
  ])),
});

export const getNextStepAfterContact = (sessionData = {}) => {
  const settings = getCheckoutSettings(sessionData);

  if (settings.oneClick) return 'OTP';
  if (settings.billing) return 'BILLING';
  if (settings.shipping) return 'SHIPPING';
  return 'PAYMENT_SELECTION';
};

export const getNextStepAfterOtp = (sessionData = {}) => {
  const settings = getCheckoutSettings(sessionData);

  if (settings.billing) return 'BILLING';
  if (settings.shipping) return 'SHIPPING';
  return 'PAYMENT_SELECTION';
};

export const getNextStepAfterBilling = (sessionData = {}, options = {}) => {
  const settings = getCheckoutSettings(sessionData);
  return settings.shipping && options.shippingRequired ? 'SHIPPING' : 'PAYMENT_SELECTION';
};

export const getPreviousCheckoutStep = (currentStep, sessionData = {}) => {
  const settings = getCheckoutSettings(sessionData);

  if (currentStep === 'OTP') return 'CONTACT';
  if (currentStep === 'BILLING') return settings.oneClick ? 'OTP' : 'CONTACT';
  if (currentStep === 'SHIPPING') {
    if (settings.billing) return 'BILLING';
    if (settings.oneClick) return 'OTP';
    return 'CONTACT';
  }
  if (currentStep === 'PAYMENT_SELECTION') {
    if (settings.shipping && sessionData?.shipping_required) return 'SHIPPING';
    if (settings.billing) return 'BILLING';
    if (settings.oneClick) return 'OTP';
    return 'CONTACT';
  }

  return null;
};

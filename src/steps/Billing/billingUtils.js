export const getSelectedAddress = (addresses) =>
  addresses.find((address) => address.selected) || addresses[0] || null;

export const createBlankAddress = (defaultCountry) => ({
  id: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  zip: '',
  city: '',
  state: '',
  country: defaultCountry?.name || '',
  countryCode: defaultCountry?.code || defaultCountry?.dialCode || '',
});

export const getOneClickCustomerDTO = (sessionData = {}) =>
  sessionData.oneClickVerifiedCustomer?.customerDTO || null;

export const hasOneClickVerifiedCustomer = (sessionData = {}) =>
  Boolean(sessionData?.oneClickVerifiedCustomer);

export const hasOneClickCustomerAddress = (sessionData = {}) => {
  const customer = getOneClickCustomerDTO(sessionData);
  return Boolean(
    customer?.addrAddress ||
    customer?.addrCity ||
    customer?.addrState ||
    customer?.addrZip ||
    customer?.addrCountry
  );
};

const normalizeCountryCode = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? `+${digits}` : '';
};

export const formatPhone = (phone, countryCode) => {
  const normalizedPhone = String(phone || '').trim();
  if (!normalizedPhone) return '';
  if (normalizedPhone.startsWith('+')) return normalizedPhone;

  const normalizedCountryCode = normalizeCountryCode(countryCode);
  return normalizedCountryCode ? `${normalizedCountryCode} ${normalizedPhone}` : normalizedPhone;
};

export const getAddressFromSession = (sessionData, fallbackAddress) => {
  const customer = getOneClickCustomerDTO(sessionData);

  if (!sessionData?.billing && !sessionData?.contact && !customer) return fallbackAddress;

  const billing = sessionData?.billing || {};
  const firstName = billing.first_name || '';
  const lastName = billing.last_name || '';
  const customerCountryCode = normalizeCountryCode(customer?.customerMobileIsdCode);
  const countryCode = billing.country_code || sessionData?.contact?.country_code || customerCountryCode || fallbackAddress.countryCode;

  return {
    ...fallbackAddress,
    id: billing.address_id ?? billing.id ?? customer?.addrId ?? fallbackAddress?.id ?? 'session-billing',
    name:
      `${firstName} ${lastName}`.trim() ||
      customer?.addrCustomerName ||
      customer?.customerName ||
      fallbackAddress.name,
    phone:
      billing.phone ? formatPhone(billing.phone, countryCode) :
      sessionData?.contact?.phone ? formatPhone(sessionData.contact.phone, sessionData.contact.country_code || countryCode) :
      formatPhone(customer?.addrPhone || customer?.customerMobile, countryCode) ||
      fallbackAddress.phone,
    email: billing.email || sessionData?.contact?.email || customer?.customerEmail || fallbackAddress.email,
    address: billing.address || customer?.addrAddress || fallbackAddress.address,
    zip: billing.postal_code || customer?.addrZip || fallbackAddress.zip,
    city: billing.city || customer?.addrCity || fallbackAddress.city,
    state: billing.state || customer?.addrState || fallbackAddress.state,
    country: billing.country || customer?.addrCountry || fallbackAddress.country,
    countryCode,
    selected: true,
  };
};

export const normalizeMobile = (value) => String(value || '').replace(/\D/g, '').slice(-10);

export const toSessionBilling = (address, diffShipping) => ({
  state: diffShipping ? 'SHIPPING' : 'PAYMENT_SELECTION',
  shipping_required: diffShipping,
  billing: {
    address_id: address.id,
    first_name: address.name.trim().split(' ')[0] || '',
    last_name: address.name.trim().split(' ').slice(1).join(' '),
    address: address.address.trim(),
    city: address.city.trim(),
    state: address.state.trim(),
    postal_code: address.zip.trim(),
    country: address.country.trim(),
    email: address.email.trim(),
    phone: normalizeMobile(address.phone),
    country_code: address.dialCode || address.countryCode || address.country_code || '',
  },
  contact: {
    phone: normalizeMobile(address.phone),
    email: address.email.trim(),
    country_code: address.countryCode || '+91',
  },
});

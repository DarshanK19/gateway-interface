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
  if (!customer) return false;

  const firstCustomer = Array.isArray(customer) ? customer[0] : customer;
  return Boolean(
    firstCustomer?.addrAddress ||
    firstCustomer?.addrCity ||
    firstCustomer?.addrState ||
    firstCustomer?.addrZip ||
    firstCustomer?.addrCountry
  );
};

export const getOneClickBillingAddresses = (sessionData, fallbackAddress) => {
  const customerData = getOneClickCustomerDTO(sessionData);
  if (!customerData) return [];

  const customers = Array.isArray(customerData) ? customerData : [customerData];
  
  return customers.filter(c => c.addrAddress || c.addrCity || c.addrState || c.addrZip || c.addrCountry).map((c, index) => {
    const customerCountryCode = normalizeCountryCode(c.customerMobileIsdCode);

    return {
      ...fallbackAddress,
      id: c.addrId ?? fallbackAddress?.id ?? `oneclick-billing-${index}`,
      name: c.addrCustomerName || c.customerName || fallbackAddress.name,
      // Strictly use API data for phone, email and countryCode, no contact fallback
      phone: formatPhone(c.addrPhone || c.customerMobile, customerCountryCode),
      email: c.customerEmail || '',
      address: c.addrAddress || fallbackAddress.address,
      zip: c.addrZip || fallbackAddress.zip,
      city: c.addrCity || fallbackAddress.city,
      state: c.addrState || fallbackAddress.state,
      country: c.addrCountry || fallbackAddress.country,
      countryCode: customerCountryCode || '',
      selected: false,
    };
  });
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
  const isFlatBilling = Boolean(sessionData?.billName || sessionData?.billAddress || sessionData?.billZip);
  const billing = sessionData?.billing || (isFlatBilling ? {
    address_id: sessionData.billId || 'session-billing',
    first_name: sessionData.billName?.split(' ')[0] || '',
    last_name: sessionData.billName?.split(' ').slice(1).join(' ') || '',
    address: sessionData.billAddress || '',
    city: sessionData.billCity || '',
    state: sessionData.billState || '',
    postal_code: sessionData.billZip || '',
    country: sessionData.billCountry || '',
    email: sessionData.billEmail || '',
    phone: sessionData.billTel || '',
    country_code: sessionData.billCountryCode || '',
  } : null);
  
  if (billing) {
    const firstName = billing.first_name || '';
    const lastName = billing.last_name || '';
    
    let customerArray = getOneClickCustomerDTO(sessionData);
    let customer = null;
    let isApiAddress = false;

    if (customerArray) {
      if (!Array.isArray(customerArray)) {
        customerArray = [customerArray];
      }
      
      const billingId = String(billing.address_id);
      
      // Find the exact customer object by strict or loose ID, or by the fallback oneclick-billing index
      customer = customerArray.find((c, index) => {
        const expectedId = c.addrId ? String(c.addrId) : `oneclick-billing-${index}`;
        return expectedId === billingId;
      });

      if (customer) {
        isApiAddress = true;
      } else {
        // If not found, fall back to first customer just in case, but it's NOT an API address
        customer = customerArray[0];
      }
    }

    let countryCode;
    if (isApiAddress) {
      countryCode = normalizeCountryCode(customer?.customerMobileIsdCode) || '';
      console.log('DEBUG getAddressFromSession: isApiAddress=true, forced countryCode=', countryCode);
    } else {
      countryCode = billing.country_code || sessionData?.contact?.country_code || fallbackAddress.countryCode;
      console.log('DEBUG getAddressFromSession: isApiAddress=false, evaluated countryCode=', countryCode, 'billing.country_code=', billing.country_code);
    }
    
    let email;
    if (isApiAddress) {
      email = customer?.customerEmail || '';
    } else {
      email = billing.email || sessionData?.contact?.email || fallbackAddress.email;
    }

    let phone;
    if (isApiAddress) {
      phone = customer?.addrPhone || customer?.customerMobile || '';
    } else {
      phone = billing.phone || sessionData?.contact?.phone || fallbackAddress.phone;
    }

    const finalPhone = formatPhone(phone, countryCode);
    console.log('DEBUG getAddressFromSession: returning phone=', finalPhone, 'countryCode=', countryCode);

    return {
      ...fallbackAddress,
      id: billing.address_id ?? billing.id ?? 'session-billing',
      name: `${firstName} ${lastName}`.trim() || fallbackAddress.name,
      phone: finalPhone,
      email: email,
      address: billing.address || fallbackAddress.address,
      zip: billing.postal_code || fallbackAddress.zip,
      city: billing.city || fallbackAddress.city,
      state: billing.state || fallbackAddress.state,
      country: billing.country || fallbackAddress.country,
      countryCode: countryCode,
      selected: true,
    };
  }

  let customer = getOneClickCustomerDTO(sessionData);
  if (Array.isArray(customer)) customer = customer[0];

  if (customer) {
    const customerCountryCode = normalizeCountryCode(customer.customerMobileIsdCode);
    return {
      ...fallbackAddress,
      id: customer.addrId ?? 'session-billing',
      name: customer.addrCustomerName || customer.customerName || fallbackAddress.name,
      phone: formatPhone(customer.addrPhone || customer.customerMobile, customerCountryCode),
      email: customer.customerEmail || '',
      address: customer.addrAddress || fallbackAddress.address,
      zip: customer.addrZip || fallbackAddress.zip,
      city: customer.addrCity || fallbackAddress.city,
      state: customer.addrState || fallbackAddress.state,
      country: customer.addrCountry || fallbackAddress.country,
      countryCode: customerCountryCode || '',
      selected: true,
    };
  }

  return fallbackAddress;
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

});

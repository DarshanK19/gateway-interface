import { normalizeMobile } from './billingUtils';

export const emailPattern = /^[a-zA-Z0-9_%+-]+(\.[a-zA-Z0-9_%+-]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
export const namePattern = /^\s*[\p{L}]([\p{L}\s'-]*[\p{L}])?\s*$/u;
export const addressPattern = /^[\p{L}0-9#,()/.\-\s]+$/u;
export const validateCityField = (value) => {
  const trimmed = String(value || '').trim();
  if (!/^[\p{L}0-9\s.-]+$/u.test(trimmed)) return 'valid_city';
  if (!/[\p{L}]/u.test(trimmed)) return 'invalid_city_format';
  if (trimmed.startsWith('-') || trimmed.startsWith('.') || trimmed.endsWith('-') || trimmed.endsWith('.') || /[-.]{2}/.test(trimmed)) return 'invalid_city_format';
  return true;
};

export const validateStateField = (value) => {
  const trimmed = String(value || '').trim();
  if (!/^[\p{L}\s.-]+$/u.test(trimmed)) return 'valid_state';
  if (trimmed.startsWith('-') || trimmed.startsWith('.') || trimmed.endsWith('-') || trimmed.endsWith('.') || /[-.]{2}/.test(trimmed)) return 'invalid_state_format';
  return true;
};
export const zipPattern = /^[\p{L}0-9\-\s]+$/u;

export const validateMobile = (mobile, countryCode) => {
  if (!mobile) return 'enter_mobile';

  if (countryCode === '+91' || countryCode === 'IN') {
    if (mobile.length !== 10) return 'valid_10_digit_mobile';
    if (!/^[6-9]\d{9}$/.test(mobile)) return 'mobile_start_validation';
    return true;
  }

  if (mobile.length < 6 || mobile.length > 15) return 'valid_mobile_number';
  return true;
};

export const validateZipField = (value, countryContext = '') => {
  const trimmed = String(value || '').trim();
  if (trimmed.length < 2) return 'zip_min_length';
  if (trimmed.startsWith('-') || trimmed.endsWith('-') || /--/.test(trimmed)) return 'zip_invalid_hyphen';
  
  if (countryContext === 'India' || countryContext === '+91' || countryContext === 'IN') {
    if (!/^[0-9]+$/.test(trimmed)) return 'zip_numeric_india';
    if (trimmed.length !== 6) return 'zip_length_india';
  }

  if (!/^[\p{L}0-9\-\s]+$/u.test(trimmed)) return 'valid_zip_format';
  return true;
};

export const validateAddress = (address, isShipping = false) => {
  if (!address.name.trim()) return 'enter_name';
  if (address.name.trim().length > 100) return 'name_max_length';
  if (!namePattern.test(address.name.trim())) return 'valid_name';
  const mobileError = validateMobile(normalizeMobile(address.phone), address.countryCode || '+91');
  if (mobileError !== true) return mobileError;
  if (!isShipping) {
    if (!address.email || !address.email.trim()) return 'enter_email';
    if (address.email.trim().length > 70) return 'email_max_length';
    if (!emailPattern.test(address.email.trim())) return 'valid_email';
  }
  if (!address.address.trim()) return 'enter_address';
  if (address.address.trim().length < 10) return 'address_min_length';
  if (address.address.trim().length > 200) return 'address_max_length';
  if (!addressPattern.test(address.address.trim())) return 'valid_address';
  if (!/[\p{L}]/u.test(address.address.trim())) return 'address_requires_letters';
  if (!address.zip || !String(address.zip).trim()) return 'enter_zip';
  const zipError = validateZipField(address.zip, address.country || address.countryCode);
  if (zipError !== true) return zipError;
  if (!address.city.trim()) return 'enter_city';
  if (address.city.trim().length > 30) return 'city_max_length';
  const cityError = validateCityField(address.city);
  if (cityError !== true) return cityError;
  if (!address.state.trim()) return 'enter_state';
  if (address.state.trim().length > 30) return 'state_max_length';
  const stateError = validateStateField(address.state);
  if (stateError !== true) return stateError;
  if (!address.country.trim()) return 'enter_country';
  return '';
};

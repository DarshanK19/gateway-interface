import React from 'react';
import { normalizeMobile } from '../Billing/billingUtils';
import { useLabels } from '../../hooks/useLabels';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';

const assetBaseUrl = import.meta.env.BASE_URL;

const shippingFields = [
  { key: 'name', labelKey: 'name_label', type: 'text', full: true, icon: 'name', maxLength: 100 },
  { key: 'phone', labelKey: 'mobile_hash', type: 'tel', full: true, countryCode: true },
  { key: 'address', labelKey: 'address_label', type: 'text', full: true, icon: 'location', maxLength: 200 },
  { key: 'zip', labelKey: 'zip_code', type: 'text', full: false, maxLength: 15 },
  { key: 'city', labelKey: 'city', type: 'text', full: false, maxLength: 30 },
  { key: 'state', labelKey: 'state', type: 'text', full: false, maxLength: 30 },
];

function FieldIcon({ icon }) {
  if (icon === 'name') {
    return (
      <svg viewBox="0 0 448 512" className="cicon-color">
        <use xlinkHref="#user-name" />
      </svg>
    );
  }

  if (icon === 'location') {
    return (
      <svg viewBox="0 0 384 512" className="cicon-color">
        <use xlinkHref="#location-icon" />
      </svg>
    );
  }

  return null;
}

export default function AddNewShippingAddressForm({
  countries = [],
  address,
  defaultCountry,
  registrations,
  onAddressFieldChange,
  onOpenCountryCode,
  onOpenCountryName,
  errors,
  onCityFocus,
  autoFetchedFields = {},
  onBack,
  amount,
  formId = 'add-shipping-form',
  onSubmit,
  onFieldBlur
}) {
  const { getLabel } = useLabels();
  const setAddressField = (field) => (event) => {
    let value = event.target.value;
    const fieldConfig = shippingFields.find(f => f.key === field);
    const mobileMaxLength = address.countryCode === '+91' ? 10 : 15;
    const maxLength = field === 'phone' ? mobileMaxLength : fieldConfig?.maxLength;

    if (field === 'phone') {
      value = value.replace(/\D/g, '');
    }

    let maxLengthError = null;
    if (maxLength && value.length > maxLength) {
      const prevValue = field === 'phone' ? String(address[field] || '').replace(/\D/g, '') : String(address[field] || '');
      if (value.length - prevValue.length === 1) {
        value = prevValue;
      } else {
        value = value.slice(0, maxLength);
      }
      if (field === 'phone') {
        maxLengthError = address.countryCode === '+91' ? 'valid_10_digit_mobile' : 'valid_mobile_number';
      } else {
        maxLengthError = `${field}_max_length`;
      }
    }

    onAddressFieldChange(field, value, maxLengthError);
  };

  const isFieldDisabled = (key) => {
    if (key === 'zip') return autoFetchedFields.zip === true;
    return Boolean(autoFetchedFields[key]);
  };

  const getCountryName = (country) => {
    if (!country) return '';
    const label = getLabel(`${country.name}.name`);
    return label === `${country.name}.name` ? country.name : label;
  };

  const getCountryCode = (country) => {
    if (!country) return '';
    const label = getLabel(`${country.name}.code`);
    return label === `${country.name}.code` ? country.dialCode : label;
  };

  const selectedCountryCode =
    countries.find((country) => country.code === address.countryCode || country.dialCode === address.countryCode) ||
    countries.find((country) => country.code === defaultCountry.code || country.dialCode === defaultCountry.dialCode) ||
    countries[0];
  const selectedCountryName = countries.find((country) => country.name === address.country);

  return (
    <div className="main-template shipping-sec add-new-page">
      <CheckoutHeader title={getLabel('shipping') || 'Shipping'} onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="inner-content">
            <div className="container">
              <div className="address-info-sec">
                <div className="row gutter-6">
                  {shippingFields.map((field) => {
                    const fieldError = errors?.[field.key]?.message;
                    return (
                      <div key={field.key} className={`col ${field.full ? 'col-12' : 'col-6'}`}>
                        {field.countryCode ? (
                          <div className={`form-group input-group mobile-label${address.phone ? ' active' : ''}${fieldError ? ' invalid' : ''}`}>
                            <div className="input-group-text">
                              <button
                                type="button"
                                className="select-container country-code-select selectContainer"
                                data-target="#countryCodeModal"
                                onClick={onOpenCountryCode}
                              >
                                <img className="selected-flag" src={selectedCountryCode?.flag ? `${assetBaseUrl}${selectedCountryCode.flag}` : ''} alt={getCountryName(selectedCountryCode)} />
                                <span className="selected-code">{getCountryCode(selectedCountryCode)}</span>
                              </button>
                            </div>
                            <div className="input-group-filed">
                              <input
                                type="tel"
                                className="form-control"
                                placeholder=" "
                                maxLength={selectedCountryCode?.code === 'IN' || selectedCountryCode?.dialCode === '+91' ? 10 : 15}
                                name={registrations.phone.name}
                                onBlur={(e) => {
                                  registrations.phone.onBlur(e);
                                  if (onFieldBlur) onFieldBlur('phone');
                                }}
                                ref={registrations.phone.ref}
                                value={normalizeMobile(address.phone)}
                                onChange={setAddressField('phone')}
                                aria-invalid={Boolean(fieldError)}
                                aria-describedby={fieldError ? `shipping-${field.key}-error` : undefined}
                              />
                              <label className="control-label">{getLabel(field.labelKey)}</label>
                              {fieldError && <div id={`shipping-${field.key}-error`} className="control-error error-text">{getLabel(fieldError)}</div>}
                            </div>
                          </div>
                        ) : field.icon ? (
                          <div className={`form-group input-group${address[field.key] ? ' active' : ''}${field.key === 'address' ? ' address-label' : ''}${fieldError ? ' invalid' : ''}${isFieldDisabled(field.key) ? ' disabled' : ''}`}>
                            <div className="input-group-text">
                              <span className={`label-icon ${field.icon}-icon`}>
                                <FieldIcon icon={field.icon} />
                              </span>
                            </div>
                            <div className="input-group-filed">
                              <input
                                type={field.type}
                                className="form-control"
                                placeholder=" "
                                name={registrations[field.key].name}
                                onBlur={(e) => {
                                  registrations[field.key].onBlur(e);
                                  if (onFieldBlur) onFieldBlur(field.key);
                                }}
                                ref={registrations[field.key].ref}
                                value={address[field.key]}
                                onChange={setAddressField(field.key)}
                                onFocus={field.key === 'city' || field.key === 'state' ? onCityFocus : undefined}
                                readOnly={isFieldDisabled(field.key)}
                                aria-invalid={Boolean(fieldError)}
                                aria-describedby={fieldError ? `shipping-${field.key}-error` : undefined}
                              />
                              <label className="control-label">{getLabel(field.labelKey)}</label>
                              {fieldError && <div id={`shipping-${field.key}-error`} className="control-error error-text">{getLabel(fieldError)}</div>}
                            </div>
                          </div>
                        ) : (
                          <div className={`form-group${address[field.key] ? ' active' : ''}${fieldError ? ' invalid' : ''}${isFieldDisabled(field.key) ? ' disabled' : ''}`}>
                            <input
                              type={field.type}
                              className="form-control"
                              placeholder=" "
                              name={registrations[field.key].name}
                              onBlur={(e) => {
                                registrations[field.key].onBlur(e);
                                if (onFieldBlur) onFieldBlur(field.key);
                              }}
                              ref={registrations[field.key].ref}
                              value={address[field.key]}
                              onChange={setAddressField(field.key)}
                              onFocus={field.key === 'city' || field.key === 'state' ? onCityFocus : undefined}
                              readOnly={isFieldDisabled(field.key)}
                              aria-invalid={Boolean(fieldError)}
                              aria-describedby={fieldError ? `shipping-${field.key}-error` : undefined}
                            />
                            <label className="control-label">{getLabel(field.labelKey)}</label>
                            {fieldError && <div id={`shipping-${field.key}-error`} className="control-error error-text">{getLabel(fieldError)}</div>}
                          </div>
                        )}
                      </div>
                    )
                  })}

                  <div className="col col-6">
                    <div
                      className={`form-group shipping-select form-select select-country selectCountry${address.country ? ' select-top active' : ''}${errors?.country?.message ? ' invalid' : ''}${autoFetchedFields.country ? ' disabled' : ''}`}
                      data-target="#countryNameModal"
                      role="button"
                      tabIndex={0}
                      style={{ backgroundImage: `url(${assetBaseUrl}svg/icons/angle-down.svg)` }}
                      onClick={autoFetchedFields.country ? undefined : onOpenCountryName}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          if (!autoFetchedFields.country) onOpenCountryName();
                        }
                      }}
                    >
                      <img
                        className="selected-flag"
                        src={selectedCountryName ? `${assetBaseUrl}${selectedCountryName.flag}` : ''}
                        alt={getCountryName(selectedCountryName)}
                        style={{ display: selectedCountryName ? undefined : 'none' }}
                      />
                      <span className="selected-country-name">{selectedCountryName ? getCountryName(selectedCountryName) : getLabel('country')}</span>
                      <input
                        type="hidden"
                        name={registrations.country.name}
                        onBlur={(e) => {
                          registrations.country.onBlur(e);
                          if (onFieldBlur) onFieldBlur('country');
                        }}
                        ref={registrations.country.ref}
                        value={address.country}
                        readOnly
                      />
                      {errors?.country?.message && <div id="shipping-country-error" className="control-error error-text">{getLabel(errors.country.message)}</div>}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        {amount && <FooterAmount amount={amount} />}

        <div className="action">
          <button type="submit" form={formId} onClick={onSubmit} className="btn btn-fill btn-loading-effect">
            {getLabel('proceed') || 'Proceed'}
          </button>
        </div>
      </div>
    </div>
  );
}

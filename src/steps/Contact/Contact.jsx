import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { client } from '../../api/client';
import {
  buildValidateCustomerPayload,
  logOneClickDebug,
  validateOneClickCustomer,
  validateOneClickCustomerPayload,
} from '../../api/oneClick';
import { useCheckoutStore } from '../../context/CheckoutContext';
import ClosePaymentButton from '../../components/ClosePaymentButton/ClosePaymentButton';
import FooterAmount from '../../components/FooterAmount/FooterAmount';

import { getCheckoutSettings, getNextStepAfterContact } from '../../utils/checkoutStepRules';
import { getCountryDisplay } from '../../utils/sessionConfigHelpers';
import '../shared/steps.scss';
import { useLabels } from '../../hooks/useLabels';

const assetBaseUrl = import.meta.env.BASE_URL;
const userIconUrl = `${assetBaseUrl}svg/icons/user.svg`;
const emailPattern = /^[a-zA-Z0-9_%+-]+(\.[a-zA-Z0-9_%+-]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;


const validateMobile = (mobile, countryCode) => {
  if (!mobile) return '';

  if (countryCode === '+91' || countryCode === 'IN') {
    if (mobile.length !== 10) return 'valid_10_digit_mobile';
    if (!/^[6-9]\d{9}$/.test(mobile)) return 'mobile_start_validation';

    return '';
  }


  if (mobile.length < 6 || mobile.length > 15) {
    return 'valid_mobile_number';

  }

  return '';
};

export default function Contact({ sessionId }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);
  const countries = sessionData?.countryList?.length ? sessionData.countryList : [];
  const defaultCountry = countries.length > 0
    ? getCountryDisplay(countries.find((c) => c.code === 'IN' || c.dialCode === '+91') || countries[0])
    : getCountryDisplay();
  const [selectedCountry, setSelectedCountry] = useState(null);

  useEffect(() => {
    if (!selectedCountry && countries.length > 0) {
      const defaultOption = countries.find((country) => country.code === defaultCountry.code) || countries[0];
      if (defaultOption) {
        setSelectedCountry(defaultOption);
      }
    }
  }, [countries, selectedCountry, defaultCountry.code]);

  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [error, setError] = useState('');
  const {
    clearErrors,
    formState: { errors, isSubmitted },
    getValues,
    handleSubmit,
    register,
    setValue,
    watch,
    trigger,
    setError: setFormError,
  } = useForm({
    defaultValues: {
      mobile: '',
      email: '',
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });
  const mobile = watch('mobile');
  const email = watch('email');
  const mobileError = errors.mobile?.message;
  const emailError = errors.email?.message;
  const settings = getCheckoutSettings(sessionData);
  const isOneClick = settings.oneClick;
  const { getLabel, language } = useLabels();

  useEffect(() => {
    const apiMobile = sessionData?.eNachCustMob ?? sessionData?.mobileNumber ?? sessionData?.contact?.mobile ?? '';
    if (apiMobile) {
      setValue('mobile', String(apiMobile).replace(/\D/g, ''));
    }
  }, [sessionData?.eNachCustMob, sessionData?.mobileNumber, sessionData?.contact?.mobile, setValue]);

  useEffect(() => {
    const apiEmail = sessionData?.eNachCustEmail ?? sessionData?.email ?? sessionData?.contact?.email ?? '';
    if (apiEmail) {
      setValue('email', apiEmail);
    }
  }, [sessionData?.eNachCustEmail, sessionData?.email, sessionData?.contact?.email, setValue]);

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

  const filteredCountries = countries.filter((country) => {
    const searchValue = countrySearch.trim().toLowerCase();
    if (!searchValue) return true;
    const translatedName = getCountryName(country);
    return `${translatedName} ${country.code}`.toLowerCase().includes(searchValue);
  });

  const mutation = useMutation({
    mutationFn: async (payload) => {
      if (!payload.isOneClick) {
        logOneClickDebug('contact submit skipped one-click API', {
          sessionId,
          reason: 'one-click checkout disabled',
        });
        return Promise.resolve({
          contact: payload.contactPayload
        });
      }

      logOneClickDebug('contact validate start', {
        sessionId,
        payload: payload.oneClickPayload,
      });

      const validationError = validateOneClickCustomerPayload(payload.oneClickPayload);
      if (validationError) {
        logOneClickDebug('contact frontend validation failed', {
          error: validationError,
          payload: payload.oneClickPayload,
        });
        throw new Error(validationError);
      }

      return validateOneClickCustomer(payload.oneClickPayload);
    },
    onSuccess: (data) => {
      logOneClickDebug('contact validate success', {
        isOneClick,
        responseData: data,
      });

      const contactData = {
        mobile: getValues('mobile').trim(),
        email: getValues('email').trim().toLowerCase(),
        country_code: selectedCountry?.dialCode || selectedCountry?.code || '',
      };
      const mergedSession = {
        ...(sessionData || {}),
        ...(data || {}),
        contact: {
          ...(sessionData?.contact || {}),
          ...(data?.contact || {}),
          mobile: contactData.mobile,
          phone: contactData.mobile,
          email: contactData.email,
        },
        mobile: contactData.mobile,
        mobileNumber: contactData.mobile,
        email: contactData.email,
        country_code: contactData.country_code,
        oneClickCustomer: isOneClick ? data : sessionData?.oneClickCustomer,
      };

      setSessionData({
        ...mergedSession,
        state: getNextStepAfterContact(mergedSession),
      });
    },
    onError: (e) => {
      logOneClickDebug('contact validate error', {
        isOneClick,
        error: e.message,
      });
      setError(e.message);
    },
  });

  const submitContact = ({ mobile = '', email = '' }) => {
    setError('');
    const trimmedMobile = mobile.trim();
    const trimmedEmail = email.trim().toLowerCase();

    const contactPayload = {
      contact: trimmedMobile,
      mobile: trimmedMobile,
      country_code: selectedCountry?.dialCode || selectedCountry?.code || '',
      email: trimmedEmail,
    };

    const oneClickPayload = buildValidateCustomerPayload({
      mobile: trimmedMobile,
      email: trimmedEmail,
      countryCode: selectedCountry?.dialCode || selectedCountry?.code || '',
      sessionData,
    });

    logOneClickDebug('contact submit clicked', {
      isOneClick,
      contactPayload,
      oneClickPayload,
      selectedCountry: selectedCountry?.dialCode || selectedCountry?.code,
    });

    mutation.mutate({
      isOneClick,
      contactPayload,
      oneClickPayload,
    });
  };

  const handleCountrySelect = (country) => {
    setSelectedCountry(country);
    setCountrySearch('');
    clearErrors('mobile');
    setIsCountryModalOpen(false);
  };

  const handleMobileChange = (event) => {
    let nextMobile = event.target.value.replace(/\D/g, '');
    const maxLength = selectedCountry?.code === 'IN' || selectedCountry?.dialCode === '+91' ? 10 : 15;
    let maxLengthError = null;

    if (nextMobile.length > maxLength) {
      const prevValue = (getValues('mobile') || '').replace(/\D/g, '');
      if (nextMobile.length - prevValue.length === 1) {
        nextMobile = prevValue;
      } else {
        nextMobile = nextMobile.slice(0, maxLength);
      }
      maxLengthError = selectedCountry?.code === 'IN' || selectedCountry?.dialCode === '+91' ? 'valid_10_digit_mobile' : 'valid_mobile_number';
    }

    setValue('mobile', nextMobile, { 
      shouldDirty: true, 
      shouldTouch: true, 
      shouldValidate: (isSubmitted || Boolean(errors.mobile)) && !maxLengthError 
    });
    setError('');
    
    if (maxLengthError) {
      setFormError('mobile', { type: 'manual', message: maxLengthError });
    } else if (errors.mobile?.type === 'manual') {
      clearErrors('mobile');
    }
  };

  const handleEmailChange = (event) => {
    let value = event.target.value.replace(/\s/g, '');
    let maxLengthError = null;
    if (value.length > 70) {
      const prevValue = getValues('email') || '';
      if (value.length - prevValue.length === 1) {
        value = prevValue;
      } else {
        value = value.slice(0, 70);
      }
      maxLengthError = 'email_max_length';
    }

    setValue('email', value, { 
      shouldDirty: true, 
      shouldTouch: true, 
      shouldValidate: (isSubmitted || Boolean(errors.email)) && !maxLengthError 
    });
    setError(''); // clear local generic error

    if (maxLengthError) {
      setFormError('email', { type: 'manual', message: maxLengthError });
    } else if (errors.email?.type === 'manual') {
      clearErrors('email');
    }
  };

  const mobileRegistration = register('mobile', {
    validate: (value) => {
      const trimmedMobile = value.trim();
      if (!trimmedMobile) return 'enter_mobile';
      return validateMobile(trimmedMobile, selectedCountry?.code) || true;
    },
  });
  const emailRegistration = register('email', {
    validate: (value) => {
      const trimmedEmail = value.trim();
      if (!trimmedEmail) return 'enter_email';
      if (trimmedEmail && trimmedEmail.length > 70) return 'email_max_length';
      if (trimmedEmail && !emailPattern.test(trimmedEmail)) return 'valid_email';
      return true;
    },
  });

  const formattedAmount = sessionData?.pricing?.total ?? sessionData?.amount ?? '';
  const formId = 'contact-step-form';

  return (
    <>
      <div className="main-template customer-info no-login" id="customer-info">
        <ClosePaymentButton />
        <div className="customer-artworks">
          <span className="bg-customer-artwork customer-art-top-1" />
          <span className="bg-customer-artwork customer-art-top-2" />
        </div>

        <div className="main-body">
          <div className="inner">
            <div className="customer-content inner-content">
              <div className="container">
                <div className="customer-login-sec">
                  <div className="cutomer-main-title fade-in">
                    <span className="customer-login-icon">
                      <img src={userIconUrl} alt="" />
                      <span className="customer-login-bg" />
                    </span>
                    <span className="customer-login-text">{getLabel("customer_details")}</span>
                  </div>
                </div>

                <form id={formId} onSubmit={handleSubmit(submitContact)} noValidate>
                  <div className="row">
                    <div className="col col-12">
                      <div className={`form-group input-group mobile-label${mobile ? ' active' : ''}${mobileError ? ' invalid' : ''}`}>
                        <div className="input-group-text">
                          <button
                            type="button"
                            className="select-container country-code-select selectContainer"
                            data-target="#countryCodeModal"
                            onClick={() => setIsCountryModalOpen(true)}
                          >
                            <img className="selected-flag" src={selectedCountry?.flag ? `${assetBaseUrl}${selectedCountry.flag}` : ''} alt={getCountryName(selectedCountry)} />
                            <span className="selected-code">{getCountryCode(selectedCountry)}</span>
                          </button>
                        </div>
                        <div className="input-group-filed">
                          <input
                            type="tel"
                            className="form-control"
                            placeholder=" "
                            maxLength={selectedCountry?.code === 'IN' || selectedCountry?.dialCode === '+91' ? 10 : 15}
                            name={mobileRegistration.name}
                            onBlur={(e) => {
                              mobileRegistration.onBlur(e);
                              if (errors.mobile?.type === 'manual') {
                                clearErrors('mobile');
                              }
                            }}
                            ref={mobileRegistration.ref}
                            value={mobile}
                            onChange={handleMobileChange}
                            aria-invalid={Boolean(mobileError)}
                            aria-describedby={mobileError ? 'contact-mobile-error' : undefined}
                          />
                          <label className="control-label">{getLabel('mobile')} #</label>
                          {mobileError && <div id="contact-mobile-error" className="control-error error-text">{getLabel(mobileError)}</div>}
                        </div>
                      </div>
                    </div>

                    <div className="col col-12">
                      <div className={`form-group input-group${email ? ' active' : ''}${emailError ? ' invalid' : ''}`}>
                        <div className="input-group-text">
                          <span className="label-icon email-icon">
                            <svg viewBox="0 0 512 512" width="16" height="16" className="cicon-color">
                              <path d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48H48zM0 176V384c0 35.3 28.7 64 64 64H448c35.3 0 64-28.7 64-64V176L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z" fill="currentColor" />
                            </svg>
                          </span>
                        </div>
                        <div className="input-group-filed">
                          <input
                            type="email"
                            className="form-control"
                            placeholder=" "
                            name={emailRegistration.name}
                            onBlur={(e) => {
                              emailRegistration.onBlur(e);
                              if (errors.email?.type === 'manual') {
                                clearErrors('email');
                              }
                            }}
                            ref={emailRegistration.ref}
                            value={email}
                            onChange={handleEmailChange}
                            aria-invalid={Boolean(emailError)}
                            aria-describedby={emailError ? 'contact-email-error' : undefined}
                          />
                          <label className="control-label">{getLabel('email')} #</label>
                          {emailError && <div id="contact-email-error" className="control-error error-text">{getLabel(emailError)}</div>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {error && <div className="form__error" style={{ marginTop: 8 }}>{getLabel(error)}</div>}
                </form>
              </div>
            </div>
          </div>

          <div className="customer-artworks artwork-bottom">
            <span className="bg-customer-artwork customer-art-bottom-1" />
            <span className="bg-customer-artwork customer-art-bottom-2" />
            <span className="bg-customer-artwork customer-art-bottom-3" />
          </div>
        </div>

        <div className="main-footer">
          {formattedAmount && (
            <FooterAmount amount={formattedAmount} />
          )}
          <div className="action">
            <button form={formId} type="submit" className="btn btn-fill btn-loading-effect" disabled={mutation.isPending}>

              {mutation.isPending ? <span className="btn-loader" /> : getLabel('proceed')}
            </button>
          </div>
        </div>
      </div>

      {isCountryModalOpen && (
        <div
          className="modal country-modal active show"
          id="countryCodeModal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="country-code-modal-title"
          style={{ display: 'block' }}
          onClick={() => setIsCountryModalOpen(false)}
        >
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header" id="country-code-modal-title">
              {getLabel('select_country_code')}
              <button type="button" className="close countryCodeModalClose" onClick={() => setIsCountryModalOpen(false)}>
                &#x2715;
              </button>
            </div>
            <div className="modal-body">
              <div className="inner-content">
                <div className="container">
                  <div className={`form-group${countrySearch ? ' active' : ''}`}>
                    <input
                      type="text"
                      className="search-box form-control"
                      placeholder=" "
                      value={countrySearch}
                      onChange={(event) => setCountrySearch(event.target.value)}
                    />
                    <label className="control-label">{getLabel('search_country')}</label>
                  </div>

                  <div className="country-list" id="countryList">
                    {filteredCountries.map((country, index) => (
                      <div
                        className={`country-item${country.name === selectedCountry?.name && country.code === selectedCountry?.code ? ' active' : ''}`}
                        data-code={country.code}
                        data-flag={country.flag}
                        key={`${country.name}-${country.code}-${index}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleCountrySelect(country)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            handleCountrySelect(country);
                          }
                        }}
                      >
                        <img src={`${assetBaseUrl}${country.flag}`} alt={getCountryName(country)} /> ({getCountryCode(country)}) {getCountryName(country)}
                      </div>
                    ))}
                    {!filteredCountries.length && <div className="country-empty">{getLabel('no_countries_found')}</div>}
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

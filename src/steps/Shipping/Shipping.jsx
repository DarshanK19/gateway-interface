import { useMemo, useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useCheckoutStore } from '../../context/CheckoutContext';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import Modal from '../../components/Modals/BaseModal/BaseModal';
import { getCountryDisplay } from '../../utils/sessionConfigHelpers';
import CountryPickerModal from '../Billing/CountryPickerModal';
import {
  createBlankAddress,
  getOneClickCustomerDTO,
  getSelectedAddress,
  hasOneClickCustomerAddress,
  hasOneClickVerifiedCustomer,
  normalizeMobile,
} from '../Billing/billingUtils';
import { addressPattern, emailPattern, namePattern, validateAddress, validateMobile, validateZipField, validateCityField, validateStateField } from '../Billing/billingValidation';
import { client } from '../../api/client';

import { useLabels } from '../../hooks/useLabels';
import ShippingAddressForm from './ShippingAddressForm';
import AddNewShippingAddressForm from './AddNewShippingAddressForm';
import ShippingAddressList from './ShippingAddressList';
import '../shared/steps.scss';

const normalizeSavedAddress = (address, defaultCountry) => ({
  ...createBlankAddress(defaultCountry),
  ...(address || {}),
  id: address?.id || '',
  phone: address?.phone || '',
  country: address?.country || defaultCountry.name,
  countryCode: address?.countryCode || address?.country_code || defaultCountry.dialCode,
});

const normalizeCountryCode = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? `+${digits}` : '';
};

const formatPhone = (phone, countryCode) => {
  const normalizedPhone = String(phone || '').trim();
  if (!normalizedPhone) return '';
  if (normalizedPhone.startsWith('+')) return normalizedPhone;

  const normalizedCountryCode = normalizeCountryCode(countryCode);
  return normalizedCountryCode ? `${normalizedCountryCode} ${normalizedPhone}` : normalizedPhone;
};

const getOneClickShippingAddresses = (sessionData, defaultCountry) => {
  const verifiedCustomer = sessionData?.oneClickVerifiedCustomer || {};
  const shippingAddresses = verifiedCustomer.custShipAddrList;
  const customer = getOneClickCustomerDTO(sessionData);

  if (!Array.isArray(shippingAddresses) || shippingAddresses.length === 0) {
    return [];
  }

  const countryCode =
    normalizeCountryCode(customer?.customerMobileIsdCode) ||
    sessionData?.contact?.country_code ||
    defaultCountry.dialCode;
  const email = sessionData?.contact?.email || customer?.customerEmail || '';

  return shippingAddresses.map((address, index) =>
    normalizeSavedAddress(
      {
        id: address.addrId ?? `oneclick-shipping-${index}`,
        name: address.addrCustomerName || customer?.customerName || '',
        phone: formatPhone(address.addrPhone || customer?.customerMobile, countryCode),
        email,
        address: address.addrAddress || '',
        city: address.addrCity || '',
        zip: address.addrZip || '',
        country: address.addrCountry || defaultCountry.name,
        countryCode,
        selected: address.addrDefault === 'Y' || index === 0,
      },
      defaultCountry
    )
  );
};

const getCustomerDTOAddress = (sessionData, defaultCountry) => {
  const customer = getOneClickCustomerDTO(sessionData);
  if (!customer) return null;

  const countryCode =
    normalizeCountryCode(customer.customerMobileIsdCode) ||
    sessionData?.contact?.country_code ||
    defaultCountry.dialCode;

  return normalizeSavedAddress(
    {
      id: customer.addrId ?? 'oneclick-customer-address',
      name: customer.addrCustomerName || customer.customerName || '',
      phone: formatPhone(customer.addrPhone || customer.customerMobile, countryCode),
      email: sessionData?.contact?.email || customer.customerEmail || '',
      address: customer.addrAddress || '',
      city: customer.addrCity || '',
      zip: customer.addrZip || '',
      country: customer.addrCountry || defaultCountry.name,
      countryCode,
      selected: true,
    },
    defaultCountry
  );
};

const getAddressFromSession = (sessionData, fallbackAddress, defaultCountry) => {
  if (!sessionData?.shipping && !sessionData?.contact) {
    return normalizeSavedAddress(fallbackAddress, defaultCountry);
  }

  const shipping = sessionData?.shipping || {};
  const firstName = shipping.first_name || '';
  const lastName = shipping.last_name || '';

  const shippingCountryCode = shipping.country_code || sessionData?.contact?.country_code || defaultCountry.dialCode;

  return {
    ...normalizeSavedAddress(fallbackAddress, defaultCountry),
    id: shipping.address_id || shipping.id || fallbackAddress?.id || 'session-shipping',
    name: `${firstName} ${lastName}`.trim() || fallbackAddress.name,
    phone: shipping.phone ? formatPhone(shipping.phone, shippingCountryCode) :
      sessionData?.contact?.phone ? formatPhone(sessionData.contact.phone, sessionData.contact.country_code || defaultCountry.dialCode) :
        fallbackAddress.phone,
    email: shipping.email || sessionData?.contact?.email || fallbackAddress.email,
    address: shipping.address || fallbackAddress.address,
    zip: shipping.postal_code || fallbackAddress.zip,
    city: shipping.city || fallbackAddress.city,
    state: shipping.state || fallbackAddress.state,
    country: shipping.country || fallbackAddress.country || defaultCountry.name,
    countryCode: shippingCountryCode || fallbackAddress.countryCode || defaultCountry.dialCode,
    selected: true,
  };
};

const toSessionShipping = (address) => ({
  shipping_required: true,
  shipping: {
    address_id: address.id,
    first_name: address.name.trim().split(' ')[0] || '',
    last_name: address.name.trim().split(' ').slice(1).join(' '),
    address: address.address.trim(),
    city: address.city.trim(),
    state: address.state.trim(),
    postal_code: address.zip.trim(),
    country: address.country.trim(),
    email: address.email ? address.email.trim() : '',
    phone: normalizeMobile(address.phone),
    country_code: address.dialCode || address.countryCode || address.country_code || '',
  },
});

export default function Shipping({ onBack }) {
  const store = useCheckoutStore();
  const { getLabel } = useLabels();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);
  const zipCache = store((state) => state.zipCache);
  const setZipCache = store((state) => state.setZipCache);
  const countries = sessionData?.countryList?.length ? sessionData.countryList : [];
  const defaultCountry = countries.length > 0
    ? getCountryDisplay(countries.find((c) => c.code === 'IN' || c.dialCode === '+91') || countries[0])
    : getCountryDisplay();

  const initialAddresses = useMemo(() => {
    const oneClickShippingAddresses = getOneClickShippingAddresses(sessionData, defaultCountry);
    let addresses = [...oneClickShippingAddresses];

    if (sessionData?.customShippingAddresses?.length) {
      addresses = [...addresses, ...sessionData.customShippingAddresses];
    }

    if (sessionData?.shipping) {
      const sessionAddress = getAddressFromSession(
        sessionData,
        createBlankAddress(defaultCountry),
        defaultCountry
      );

      const existingIndex = addresses.findIndex((a) => a.id === sessionAddress.id);
      if (existingIndex >= 0) {
        addresses = addresses.map((a) => ({ ...a, selected: a.id === sessionAddress.id }));
      } else {
        addresses = [...addresses.map((a) => ({ ...a, selected: false })), { ...sessionAddress, selected: true }];
      }
      return addresses;
    }

    if (addresses.length) return addresses;

    if (hasOneClickCustomerAddress(sessionData)) {
      const custAddress = getCustomerDTOAddress(sessionData, defaultCountry);
      if (custAddress) return [{ ...custAddress, selected: true }];
    }

    return [];
  }, [defaultCountry, sessionData]);

  const selectedInitialAddress = useMemo(() => getSelectedAddress(initialAddresses), [initialAddresses]);

  const isVerified = hasOneClickVerifiedCustomer(sessionData);

  const defaultModalAddress = useMemo(() => {
    if (!isVerified && initialAddresses.length > 0) {
      return {
        ...initialAddresses[0],
        phone: normalizeMobile(initialAddresses[0].phone),
      };
    }
    return createBlankAddress(defaultCountry);
  }, [isVerified, initialAddresses, defaultCountry]);

  const [addresses, setAddresses] = useState(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState(selectedInitialAddress?.id || '');
  const [modalMode, setModalMode] = useState(() => {
    if (!isVerified) return initialAddresses.length > 0 ? 'edit' : 'add';
    return initialAddresses.length ? null : 'add';
  });
  const [modalAddress, setModalAddress] = useState(defaultModalAddress);
  const [countryPickerType, setCountryPickerType] = useState(null);
  const [countrySearch, setCountrySearch] = useState('');
  const [error, setError] = useState('');
  const [autoFetchedFields, setAutoFetchedFields] = useState({});
  const {
    clearErrors,
    formState: { errors: modalErrors, isSubmitted },
    getValues,
    handleSubmit: handleModalSubmit,
    register,
    reset,
    setValue,
    trigger,
    setError: setFormError,
  } = useForm({
    defaultValues: defaultModalAddress,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const selectedAddress =
    addresses.find((address) => address.id === selectedAddressId) ||
    getSelectedAddress(addresses) ||
    addresses[0] ||
    null;

  const shippingRegistrations = {
    name: register('name', {
      required: 'enter_name',
      maxLength: {
        value: 100,
        message: 'name_max_length',
      },
      pattern: {
        value: namePattern,
        message: 'valid_name',
      },
    }),
    phone: register('phone', {
      validate: (value) => validateMobile(normalizeMobile(value), getValues('countryCode') || defaultCountry.dialCode),
    }),
    address: register('address', {
      required: 'enter_address',
      minLength: {
        value: 10,
        message: 'address_min_length',
      },
      maxLength: {
        value: 200,
        message: 'address_max_length',
      },
      validate: (value) => /[\p{L}]/u.test(value) || 'address_requires_letters',
      pattern: {
        value: addressPattern,
        message: 'valid_address',
      },
    }),
    zip: register('zip', {
      required: 'enter_zip',
      validate: validateZipField,
    }),
    city: register('city', {
      required: 'enter_city',
      maxLength: {
        value: 30,
        message: 'city_max_length',
      },
      validate: validateCityField,
    }),
    state: register('state', {
      required: 'enter_state',
      maxLength: {
        value: 30,
        message: 'state_max_length',
      },
      validate: validateStateField,
    }),
    country: register('country', {
      required: 'enter_country',
    }),
  };

  const openAddModal = () => {
    const blankAddress = createBlankAddress(defaultCountry);
    setError('');
    setAutoFetchedFields({});
    setModalAddress(blankAddress);
    reset(blankAddress);
    setModalMode('add');
  };

  const openEditModal = (address) => {
    const editableAddress = {
      ...address,
      phone: normalizeMobile(address.phone),
    };
    setError('');
    setAutoFetchedFields({});
    setModalAddress(editableAddress);
    reset(editableAddress);
    setModalMode('edit');

    const initialZip = editableAddress.zip;
    const initialCountryCode = editableAddress.countryCode || defaultCountry.dialCode;
    if (initialZip && initialZip.length === 6 && /^\d+$/.test(initialZip) && (initialCountryCode === '+91' || initialCountryCode === 'IN')) {
      handleZipFetch(initialZip);
    }
  };

  const closeModal = () => {
    setModalMode(null);
    setCountryPickerType(null);
    setCountrySearch('');
    setError('');
    setAutoFetchedFields({});
    reset(createBlankAddress(defaultCountry));
  };

  const openCountryPicker = (type) => {
    setCountryPickerType(type);
    setCountrySearch('');
  };

  const closeCountryPicker = () => {
    setCountryPickerType(null);
    setCountrySearch('');
  };

  const handleCountrySelect = (country) => {
    const field = countryPickerType === 'code' ? 'countryCode' : 'country';
    const value = countryPickerType === 'code' ? country.code : country.name;
    setModalAddress((currentAddress) => ({
      ...currentAddress,
      [field]: value,
    }));
    setValue(field, value, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    clearErrors(field === 'countryCode' ? 'phone' : 'country');
    closeCountryPicker();
  };

  const fetchedZipRef = useRef(null);

  const handleZipFetch = async (zipValue) => {
    if (fetchedZipRef.current === zipValue) return;

    // Check global session cache first
    if (zipCache[zipValue]) {
      fetchedZipRef.current = zipValue;
      processZipInfo(zipCache[zipValue], zipValue);
      return;
    }

    fetchedZipRef.current = zipValue;
    try {
      const response = await client.post(
        import.meta.env.VITE_VALIDATE_ZIP_FETCH_PATH || '/api/ccavenue/fetchZipInfo',
        { zipCode: zipValue }
      );
      if (response?.success && response?.data) {
        const info = response.data;
        setZipCache(zipValue, info);
        processZipInfo(info, zipValue);
      }
    } catch (error) {
      console.error('Failed to fetch zip info:', error);
    }
  };

  const processZipInfo = (info, zipValue) => {
    const newFetchedFields = { zip: zipValue };
    if (info.city) {
      handleModalAddressFieldChange('city', info.city);
      newFetchedFields.city = true;
    }
    if (info.state) {
      handleModalAddressFieldChange('state', info.state);
      newFetchedFields.state = true;
    }
    if (info.countryName) {
      const foundCountry = countries.find(c => c.name.toLowerCase() === info.countryName.toLowerCase());
      if (foundCountry) {
        handleModalAddressFieldChange('country', foundCountry.name);
      } else {
        handleModalAddressFieldChange('country', info.countryName);
      }
      newFetchedFields.country = true;
    }
    setAutoFetchedFields(newFetchedFields);
  };

  useEffect(() => {
    const initialZip = defaultModalAddress?.zip;
    const initialCountryCode = defaultModalAddress?.countryCode || defaultCountry.dialCode;
    if (initialZip && initialZip.length === 6 && /^\d+$/.test(initialZip) && (initialCountryCode === '+91' || initialCountryCode === 'IN')) {
      handleZipFetch(initialZip);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModalAddressFieldChange = async (field, value, maxLengthError) => {
    setModalAddress((currentAddress) => ({ ...currentAddress, [field]: value }));
    setValue(field, value, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: (isSubmitted || Boolean(modalErrors[field])) && !maxLengthError,
    });
    setError('');
    if (maxLengthError) {
      setFormError(field, { type: 'manual', message: maxLengthError });
    } else if (modalErrors[field]?.type === 'manual') {
      clearErrors(field);
    }

    if (field === 'zip') {
      if (autoFetchedFields.zip && autoFetchedFields.zip !== value) {
        setAutoFetchedFields({});
      }
      const currentCountryCode = getValues('countryCode') || defaultCountry.dialCode;
      if (value && value.length === 6 && /^\d+$/.test(value) && (currentCountryCode === '+91' || currentCountryCode === 'IN')) {
        if (autoFetchedFields.zip !== value) {
          await handleZipFetch(value);
        }
      }
    }
  };

  const handleCityFocus = async () => {
    const currentZip = getValues('zip');
    if (currentZip && autoFetchedFields.zip !== currentZip) {
      await handleZipFetch(currentZip);
    }
  };

  const handleModalInvalid = (formErrors) => {
    const firstError = Object.values(formErrors).find((fieldError) => fieldError?.message);
    setError(firstError?.message || 'please_complete_shipping_address');
  };

  const handleModalFieldBlur = (field) => {
    if (modalErrors[field]?.type === 'manual') {
      clearErrors(field);
    }
  };



  const saveModalAddress = (formValues) => {
    const normalizedAddress = {
      ...modalAddress,
      ...formValues,
      phone: normalizeMobile(formValues.phone),
    };
    const validationError = validateAddress(normalizedAddress, true);
    if (validationError) {
      setError(validationError);
      return;
    }

    const addressDialCode = countries.find(c => c.code === normalizedAddress.countryCode)?.dialCode || defaultCountry.dialCode;

    const nextAddress = {
      ...normalizedAddress,
      phone: `${addressDialCode} ${normalizeMobile(normalizedAddress.phone)}`,
      dialCode: addressDialCode,
    };

    if (modalMode === 'add') {
      const addedAddress = {
        ...nextAddress,
        id: `shipping-${Date.now()}`,
      };

      const updatedSessionData = {
        ...(sessionData || {}),
        customShippingAddresses: [...(sessionData?.customShippingAddresses || []), addedAddress]
      };
      setSessionData(updatedSessionData);

      setAddresses((currentAddresses) => [...currentAddresses, addedAddress]);
      setSelectedAddressId(addedAddress.id);

      if (!hasOneClickVerifiedCustomer(updatedSessionData)) {
        proceedToNextStep(addedAddress, updatedSessionData);
      }
    }

    if (modalMode === 'edit') {
      const existingCustomAddresses = sessionData?.customShippingAddresses || [];
      const updatedCustomAddresses = existingCustomAddresses.map(a =>
        a.id === nextAddress.id ? nextAddress : a
      );
      const updatedSessionData = {
        ...(sessionData || {}),
        customShippingAddresses: updatedCustomAddresses
      };
      setSessionData(updatedSessionData);

      setAddresses((currentAddresses) =>
        currentAddresses.map((address) => (address.id === nextAddress.id ? nextAddress : address))
      );
      setSelectedAddressId(nextAddress.id);

      if (!hasOneClickVerifiedCustomer(updatedSessionData)) {
        proceedToNextStep(nextAddress, updatedSessionData);
      }
    }

    closeModal();
  };

  const proceedToNextStep = (address, customSessionData = null) => {
    const nextShippingSession = toSessionShipping(address);
    const baseSessionData = customSessionData || sessionData || {};
    setSessionData({
      ...baseSessionData,
      ...nextShippingSession,
      state: 'PAYMENT_SELECTION',
      shipping_required: true,
    });
  };

  const handleProceed = (event) => {
    event.preventDefault();
    setError('');

    if (!selectedAddress) {
      setError('please_add_shipping_address');
      return;
    }

    const validationError = validateAddress(selectedAddress, true);
    if (validationError) {
      setError(validationError);
      return;
    }

    proceedToNextStep(selectedAddress);
  };

  const formattedAmount = sessionData?.amount || '';
  const formId = 'shipping-step-form';
  const modalFormId = 'shipping-address-modal-form';

  if (!isVerified) {
    return (
      <form id={modalFormId} onSubmit={handleModalSubmit(saveModalAddress, handleModalInvalid)} noValidate>
        <AddNewShippingAddressForm
          countries={countries}
          address={modalAddress}
          defaultCountry={defaultCountry}
          registrations={shippingRegistrations}
          errors={modalErrors}
          onAddressFieldChange={handleModalAddressFieldChange}
          onCityFocus={handleCityFocus}
          onOpenCountryCode={() => openCountryPicker('code')}
          onOpenCountryName={() => openCountryPicker('name')}
          autoFetchedFields={autoFetchedFields}
          onBack={onBack}
          amount={formattedAmount}
          formId={modalFormId}
          onFieldBlur={handleModalFieldBlur}
        />
        <CountryPickerModal
          countries={countries}
          type={countryPickerType}
          search={countrySearch}
          selectedCountry={countryPickerType === 'code' ? modalAddress.countryCode : modalAddress.country}
          onSearchChange={setCountrySearch}
          onClose={closeCountryPicker}
          onSelect={handleCountrySelect}
        />
      </form>
    );
  }

  return (
    <div className="main-template shipping-sec">
      <CheckoutHeader title={getLabel('addresses')} onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="inner-content">
            <div className="container">
              <form id={formId} onSubmit={handleProceed} noValidate>
                <div className="address-info-sec">
                  <div className="heading">
                    <span className="title">{getLabel('shipping_details')}</span>
                    <button type="button" className="add-new-btn btn btn-link" onClick={openAddModal}>
                      <i>
                        <svg viewBox="0 0 448 512">
                          <use xlinkHref="#add-icon" />
                        </svg>
                      </i>
                      <span>{getLabel('add_new')}</span>
                    </button>
                  </div>

                  <ShippingAddressList
                    addresses={addresses}
                    selectedAddressId={selectedAddressId}
                    onSelectAddress={setSelectedAddressId}
                    onEditAddress={openEditModal}
                  />
                </div>

                {error && !modalMode ? <div className="form__error" style={{ marginTop: 8 }}>{getLabel(error)}</div> : null}
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        {formattedAmount && <FooterAmount amount={formattedAmount} />}
        <div className="action">
          <button id="shipping-proceed-btn" form={formId} type="submit" className="btn btn-fill btn-loading-effect">
            {getLabel('proceed')}
          </button>
        </div>
      </div>

      <Modal
        title={modalMode === 'edit' ? getLabel('edit_address') : getLabel('add_shipping_address')}
        show={Boolean(modalMode)}
        onClose={closeModal}
        scope="panel"
        className={`${modalMode === 'edit' ? 'edit-billing-modal edit-modal' : 'add-billing-address-modal full-modal add-new-page'} form-modal`}
        footer={(
          <button
            form={modalFormId}
            type="submit"
            className="btn btn-fill btn-block btn-loading-effect"
          >
            {modalMode === 'edit' ? getLabel('update') : getLabel('save')}
          </button>
        )}
      >
        <form id={modalFormId} onSubmit={handleModalSubmit(saveModalAddress, handleModalInvalid)} noValidate>
          <ShippingAddressForm
            countries={countries}
            address={modalAddress}
            defaultCountry={defaultCountry}
            registrations={shippingRegistrations}
            errors={modalErrors}
            onAddressFieldChange={handleModalAddressFieldChange}
            onCityFocus={handleCityFocus}
            onOpenCountryCode={() => openCountryPicker('code')}
            onOpenCountryName={() => openCountryPicker('name')}
            autoFetchedFields={autoFetchedFields}
            onFieldBlur={handleModalFieldBlur}
          />
        </form>
      </Modal>

      <CountryPickerModal
        countries={countries}
        type={countryPickerType}
        search={countrySearch}
        selectedCountry={countryPickerType === 'code' ? modalAddress.countryCode : modalAddress.country}
        onSearchChange={setCountrySearch}
        onClose={closeCountryPicker}
        onSelect={handleCountrySelect}
      />
    </div>
  );
}

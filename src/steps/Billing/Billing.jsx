import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useCheckoutStore } from '../../context/CheckoutContext';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import Modal from '../../components/Modals/BaseModal/BaseModal';
import { getNextStepAfterBilling } from '../../utils/checkoutStepRules';
import { getCountryDisplay } from '../../utils/sessionConfigHelpers';
import BillingAddressForm from './BillingAddressForm';
import AddNewBillingAddressForm from './AddNewBillingAddressForm';
import BillingAddressList from './BillingAddressList';
import CountryPickerModal from './CountryPickerModal';
import GstInformationModal from './GstInformationModal';
import {
  createBlankAddress,
  getAddressFromSession,
  getOneClickBillingAddresses,
  getSelectedAddress,
  hasOneClickCustomerAddress,
  hasOneClickVerifiedCustomer,
  normalizeMobile,
  toSessionBilling,
  formatPhone,
} from './billingUtils';
import { addressPattern, emailPattern, namePattern, validateAddress, validateMobile, validateZipField, validateCityField, validateStateField } from './billingValidation';
import { client } from '../../api/client';

import { useLabels } from '../../hooks/useLabels';
import '../shared/steps.scss';

export default function Billing() {
  const store = useCheckoutStore();
  const { getLabel } = useLabels();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);
  const zipCache = store((state) => state.zipCache);
  const setZipCache = store((state) => state.setZipCache);
  const invalidZipCache = store((state) => state.invalidZipCache);
  const setInvalidZipCache = store((state) => state.setInvalidZipCache);
  const countries = useMemo(() => sessionData?.countryList?.length ? sessionData.countryList : [], [sessionData?.countryList]);
  const contactCountryCode = sessionData?.country_code || sessionData?.contact?.country_code;
  const defaultCountry = useMemo(() => {
    return countries.length > 0
      ? getCountryDisplay(
        (contactCountryCode && countries.find((c) => c.dialCode === contactCountryCode || c.code === contactCountryCode)) ||
        countries.find((c) => c.code === 'IN' || c.dialCode === '+91') ||
        countries[0]
      )
      : getCountryDisplay();
  }, [countries, contactCountryCode]);

  const initialAddresses = useMemo(() => {
    let addresses = [];

    if (hasOneClickCustomerAddress(sessionData)) {
      const apiAddresses = getOneClickBillingAddresses(
        sessionData,
        createBlankAddress(defaultCountry)
      );
      apiAddresses.forEach(apiAddress => {
        if (!addresses.some(a => a.id === apiAddress.id)) {
          addresses.push({ ...apiAddress, selected: false });
        }
      });
    }

    if (sessionData?.customBillingAddresses?.length) {
      addresses = [...addresses, ...sessionData.customBillingAddresses];
    }

    if (sessionData?.billing || sessionData?.billName) {
      const sessionAddress = getAddressFromSession(
        sessionData,
        createBlankAddress(defaultCountry)
      );

      const existingIndex = addresses.findIndex((a) => a.id === sessionAddress.id);

      if (existingIndex >= 0) {
        const originalAddress = addresses[existingIndex];
        const sessionGstRequired = sessionData?.gst_required !== undefined ? Boolean(sessionData.gst_required) : null;
        const sessionGstDetails = sessionData?.gst_details;
        const isSessionGstDetailsEmpty = !sessionGstDetails || (!sessionGstDetails.gstNumber && !sessionGstDetails.legalEntityName);

        sessionAddress.gstRequired = sessionGstRequired !== null ? sessionGstRequired : Boolean(originalAddress.gstRequired);
        sessionAddress.gstDetails = isSessionGstDetailsEmpty ? (originalAddress.gstDetails || { gstNumber: '', legalEntityName: '' }) : sessionGstDetails;

        addresses[existingIndex] = { ...originalAddress, ...sessionAddress, selected: true };
      } else {
        const sessionGstRequired = Boolean(sessionData?.gst_required);
        const sessionGstDetails = sessionData?.gst_details || { gstNumber: '', legalEntityName: '' };
        sessionAddress.gstRequired = sessionGstRequired;
        sessionAddress.gstDetails = sessionGstDetails;

        if (addresses.length === 0) {
          addresses = [{ ...sessionAddress, selected: true }];
        }
      }
      return addresses;
    }

    if (addresses.length) {
      addresses[0].selected = true;
      return addresses;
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
    const blank = createBlankAddress(defaultCountry);

    // Auto-populate from contact for guest users or verified users with no addresses
    if ((!isVerified || initialAddresses.length === 0) && sessionData?.contact) {
      blank.phone = sessionData.contact.phone || blank.phone;
      blank.email = sessionData.contact.email?.toLowerCase() || blank.email;
    }
    return blank;
  }, [isVerified, initialAddresses, defaultCountry, sessionData?.contact]);

  const [addresses, setAddresses] = useState(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState(selectedInitialAddress?.id || '');
  const [diffShipping, setDiffShipping] = useState(Boolean(sessionData?.shipping_required));
  const [showGstModal, setShowGstModal] = useState(false);
  const [editingGstTarget, setEditingGstTarget] = useState(null); // 'list' | 'modal'
  const [modalMode, setModalMode] = useState(() => {
    if (!isVerified) return initialAddresses.length > 0 ? 'edit' : 'add';
    return initialAddresses.length ? null : 'add';
  });
  const [modalAddress, setModalAddress] = useState(defaultModalAddress);
  const [countryPickerType, setCountryPickerType] = useState(null);
  const [countrySearch, setCountrySearch] = useState('');
  const [error, setError] = useState('');
  const calculateAutoFetchedFields = useCallback((address) => {
    const fields = {};
    if ((!isVerified || initialAddresses.length === 0) && sessionData?.contact) {
      if (sessionData.contact.phone) fields.phone = true;
      if (sessionData.contact.email) fields.email = true;
      fields.countryCodeButton = true;
    }
    
    // Disable populated fields if settingEditPopulatedData is 'N'
    if (sessionData?.settingEditPopulatedData === 'N') {
      const isFlatBilling = Boolean(sessionData?.billName || sessionData?.billAddress || sessionData?.billZip);
      if (sessionData?.billing || isFlatBilling) {
        if (address?.name) fields.name = true;
        if (address?.address) fields.address = true;
        if (address?.city) fields.city = true;
        if (address?.state) fields.state = true;
        if (address?.zip) fields.zip = true;
        if (address?.country) fields.country = true;
        if (address?.countryCode) fields.countryCodeButton = true;
        if (address?.email) fields.email = true;
        if (address?.phone) fields.phone = true;
      }
    }
    return fields;
  }, [isVerified, initialAddresses.length, sessionData]);

  const [autoFetchedFields, setAutoFetchedFields] = useState(() => calculateAutoFetchedFields(defaultModalAddress));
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
    getFieldState,
  } = useForm({
    defaultValues: defaultModalAddress,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  // Sync state when sessionData is loaded asynchronously after mount
  useEffect(() => {
    setAddresses(initialAddresses);
    if (!isVerified || initialAddresses.length === 0) {
      setModalAddress(defaultModalAddress);
      reset(defaultModalAddress);
      setAutoFetchedFields((prev) => ({
        ...prev,
        ...calculateAutoFetchedFields(defaultModalAddress)
      }));
    }
    
    // Also update selectedAddressId if needed
    const newSelected = getSelectedAddress(initialAddresses);
    if (newSelected) {
      setSelectedAddressId(newSelected.id);
    }
  }, [initialAddresses, defaultModalAddress, isVerified, reset, calculateAutoFetchedFields]);

  const selectedAddress =
    addresses.find((address) => address.id === selectedAddressId) ||
    getSelectedAddress(addresses) ||
    addresses[0] ||
    null;

  const emptyGstDetails = useMemo(() => ({ gstNumber: '', legalEntityName: '' }), []);
  const activeGstDetails = (editingGstTarget === 'modal' ? modalAddress.gstDetails : selectedAddress?.gstDetails) || emptyGstDetails;

  const syncToCustomAddresses = (addressId, updates) => {
    const existingCustomAddresses = sessionData?.customBillingAddresses || [];
    const index = existingCustomAddresses.findIndex((a) => a.id === addressId);
    if (index >= 0) {
      const updatedCustomAddresses = [...existingCustomAddresses];
      updatedCustomAddresses[index] = { ...updatedCustomAddresses[index], ...updates };
      setSessionData({
        ...sessionData,
        customBillingAddresses: updatedCustomAddresses,
      });
    }
  };

  const billingRegistrations = {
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
    email: register('email', {
      required: 'enter_email',
      maxLength: {
        value: 70,
        message: 'email_max_length',
      },
      pattern: {
        value: emailPattern,
        message: 'valid_email',
      },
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
      validate: (value) => {
        const fieldError = validateZipField(value, getValues('country') || defaultCountry.name);
        if (fieldError !== true) return fieldError;

        const currentCountryName = getValues('country') || defaultCountry.name;
        if (currentCountryName === 'India' && invalidZipCache[value]) {
          return 'invalid_zip_code';
        }
        return true;
      },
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
    const blankAddress = { ...defaultModalAddress };
    const newAutoFetchedFields = {};
    blankAddress.gstRequired = false;
    blankAddress.gstDetails = null;
    setError('');
    setAutoFetchedFields(newAutoFetchedFields);
    setModalAddress(blankAddress);
    reset(blankAddress);
    setModalMode('add');
    fetchedZipRef.current = null;
  };

  const openEditModal = (address) => {
    const editableAddress = {
      ...address,
      phone: normalizeMobile(address.phone),
    };
    const newAutoFetchedFields = {};
    // DO NOT auto-fetch and disable phone/email when editing an existing address
    // We only want this in AddNewBillingAddressForm
    // if (sessionData?.contact) {
    //   if (sessionData.contact.phone) newAutoFetchedFields.phone = true;
    //   if (sessionData.contact.email) newAutoFetchedFields.email = true;
    //   newAutoFetchedFields.countryCodeButton = true;
    // }
    setError('');
    setAutoFetchedFields(newAutoFetchedFields);
    setModalAddress(editableAddress);
    reset(editableAddress);
    setModalMode('edit');
    fetchedZipRef.current = null;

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
    fetchedZipRef.current = null;
  };

  const openCountryPicker = (type) => {
    setCountryPickerType(type);
    setCountrySearch('');
  };

  const closeCountryPicker = () => {
    setCountryPickerType(null);
    setCountrySearch('');
  };

  const openGstModal = (target = 'list') => {
    setEditingGstTarget(target);
    setShowGstModal(true);
  };

  const closeGstModal = () => {
    setEditingGstTarget(null);
    setShowGstModal(false);
  };

  const saveGstDetails = (newDetails) => {
    if (editingGstTarget === 'modal') {
      setModalAddress((currentAddress) => ({ ...currentAddress, gstRequired: true, gstDetails: newDetails }));
    } else {
      setAddresses((prev) =>
        prev.map((a) => (a.id === selectedAddressId ? { ...a, gstRequired: true, gstDetails: newDetails } : a))
      );
      syncToCustomAddresses(selectedAddressId, { gstRequired: true, gstDetails: newDetails });
    }
    closeGstModal();
  };

  const handleGstRequiredChange = (checked, target = 'list', addressId = selectedAddressId) => {
    if (target === 'modal') {
      setModalAddress((currentAddress) => ({ ...currentAddress, gstRequired: checked }));
    } else {
      setAddresses((prev) =>
        prev.map((a) => (a.id === addressId ? { ...a, gstRequired: checked } : a))
      );
      syncToCustomAddresses(addressId, { gstRequired: checked });
    }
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
    if (field === 'country') {
      trigger('zip');
    }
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

    if (invalidZipCache[zipValue]) {
      fetchedZipRef.current = zipValue;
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
        setInvalidZipCache(zipValue, false);
        processZipInfo(info, zipValue);
        clearErrors('zip');
      } else {
        setInvalidZipCache(zipValue, true);
        const { isTouched } = getFieldState('zip');
        if (isTouched || isSubmitted) {
          trigger('zip');
        }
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
    setAutoFetchedFields((prev) => ({
      ...prev,
      ...newFetchedFields,
      zip: prev.zip === true ? true : zipValue
    }));
  };

  useEffect(() => {
    const initialZip = defaultModalAddress?.zip;
    const initialCountryName = defaultModalAddress?.country || defaultCountry.name;
    if (initialZip && initialZip.length === 6 && /^\d+$/.test(initialZip) && initialCountryName === 'India') {
      if (fetchedZipRef.current !== initialZip) {
        handleZipFetch(initialZip);
      }
    }
  }, [defaultModalAddress?.zip, defaultModalAddress?.country]);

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
        setAutoFetchedFields((prev) => ({
          ...(prev.phone ? { phone: true } : {}),
          ...(prev.email ? { email: true } : {}),
          ...(prev.countryCodeButton ? { countryCodeButton: true } : {}),
        }));
        fetchedZipRef.current = null;
      }
      const currentCountryName = getValues('country') || defaultCountry.name;
      if (value && value.length === 6 && /^\d+$/.test(value) && currentCountryName === 'India') {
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
    setError(firstError?.message || 'please_complete_billing_address');
  };

  const handleModalFieldBlur = (field) => {
    if (modalErrors[field]?.type === 'manual') {
      clearErrors(field);
    }
    trigger(field);
  };



  const saveModalAddress = (formValues) => {
    // React Hook Form's initial reset() might leave stale gstRequired/gstDetails in formValues.
    // We must exclude them to prevent overwriting the live modalAddress state.
    const { gstRequired: _formGstReq, gstDetails: _formGstDet, ...cleanFormValues } = formValues;

    const normalizedAddress = {
      ...modalAddress,
      ...cleanFormValues,
      email: formValues.email ? formValues.email.toLowerCase() : '',
      phone: normalizeMobile(formValues.phone),
    };
    const validationError = validateAddress(normalizedAddress);
    if (validationError) {
      setError(validationError);
      return;
    }

    const currentCountryName = normalizedAddress.country || defaultCountry.name;
    if (currentCountryName === 'India' && invalidZipCache[normalizedAddress.zip]) {
      setError('invalid_zip_code');
      setFormError('zip', { type: 'manual', message: 'invalid_zip_code' });
      return;
    }

    const addressDialCode = countries.find(c => c.code === normalizedAddress.countryCode || c.dialCode === normalizedAddress.countryCode)?.dialCode || defaultCountry.dialCode;

    if (modalMode === 'add') {
      const nextAddress = {
        ...normalizedAddress,
        id: `billing-${Date.now()}`,
        phone: `${addressDialCode} ${normalizeMobile(normalizedAddress.phone)}`,
        dialCode: addressDialCode,
      };

      const updatedSessionData = {
        ...(sessionData || {}),
        customBillingAddresses: [...(sessionData?.customBillingAddresses || []), nextAddress]
      };
      setSessionData(updatedSessionData);

      setAddresses((currentAddresses) => [...currentAddresses, nextAddress]);
      setSelectedAddressId(nextAddress.id);

      if (!hasOneClickVerifiedCustomer(updatedSessionData) || addresses.length === 0) {
        proceedToNextStep(nextAddress, updatedSessionData);
      }
    }

    if (modalMode === 'edit') {
      const nextAddress = {
        ...normalizedAddress,
        phone: `${addressDialCode} ${normalizeMobile(normalizedAddress.phone)}`,
        dialCode: addressDialCode,
      };

      const existingCustomAddresses = sessionData?.customBillingAddresses || [];
      const updatedCustomAddresses = existingCustomAddresses.map(a =>
        a.id === nextAddress.id ? nextAddress : a
      );
      const updatedSessionData = {
        ...(sessionData || {}),
        customBillingAddresses: updatedCustomAddresses
      };
      setSessionData(updatedSessionData);

      setAddresses((currentAddresses) =>
        currentAddresses.map((address) => (address.id === nextAddress.id ? nextAddress : address))
      );
      setSelectedAddressId(nextAddress.id);

      if (!hasOneClickVerifiedCustomer(updatedSessionData) || addresses.length === 0) {
        proceedToNextStep(nextAddress, updatedSessionData);
      }
    }

    closeModal();
  };

  const proceedToNextStep = (address, customSessionData = null) => {
    const shippingRequired = diffShipping;
    const baseSessionData = customSessionData || sessionData || {};
    const nextBillingSession = {
      ...baseSessionData,
      ...toSessionBilling(address, shippingRequired),
      gst_required: Boolean(address.gstRequired),
      gst_details: address.gstDetails || { gstNumber: '', legalEntityName: '' },
    };

    setSessionData({
      ...nextBillingSession,
      state: getNextStepAfterBilling(nextBillingSession, { shippingRequired }),
      shipping_required: shippingRequired,
    });
  };

  const handleProceed = (event) => {
    event.preventDefault();
    setError('');

    if (!selectedAddress) {
      setError('please_add_billing_details');
      return;
    }

    const validationError = validateAddress(selectedAddress);
    if (validationError) {
      setError(validationError);
      return;
    }

    const currentCountryName = selectedAddress.country || defaultCountry.name;
    if (currentCountryName === 'India' && invalidZipCache[selectedAddress.zip]) {
      setError('invalid_zip_code');
      return;
    }

    proceedToNextStep(selectedAddress);
  };

  const formattedAmount = sessionData?.amount || '';
  const formId = 'billing-step-form';
  const modalFormId = 'billing-address-modal-form';

  if (!isVerified || addresses.length === 0) {
    return (
      <form id={modalFormId} onSubmit={handleModalSubmit(saveModalAddress, handleModalInvalid)} noValidate>
        <AddNewBillingAddressForm
          showGst={sessionData?.settingEnableGst === 'Y'}
          contactCountryCode={sessionData?.country_code}
          countries={countries}
          address={modalAddress}
          defaultCountry={defaultCountry}
          diffShipping={diffShipping}
          showShippingCheckbox={sessionData?.settingShippingInformation !== 'N'}
          gstRequired={Boolean(modalAddress.gstRequired)}
          registrations={billingRegistrations}
          errors={modalErrors}
          onAddressFieldChange={handleModalAddressFieldChange}
          onCityFocus={handleCityFocus}
          onDiffShippingChange={setDiffShipping}
          onGstRequiredChange={(checked) => handleGstRequiredChange(checked, 'modal')}
          onOpenGstModal={() => openGstModal('modal')}
          onOpenCountryCode={() => openCountryPicker('code')}
          onOpenCountryName={() => openCountryPicker('name')}
          autoFetchedFields={autoFetchedFields}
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
        <GstInformationModal
          show={showGstModal}
          values={activeGstDetails}
          onClose={closeGstModal}
          onSave={saveGstDetails}
        />
      </form>
    );
  }

  return (
    <div className="main-template billing-information-sec" id="billing-information">
      <CheckoutHeader title={getLabel('addresses')} />

      <div className="main-body">
        <div className="inner">
          <div className="inner-content">
            <div className="container">
              <form id={formId} onSubmit={handleProceed} noValidate>
                <div className="address-info-sec">
                  <div className="heading">
                    <span className="title">{getLabel('billing_details')}</span>
                    <button type="button" className="add-new-btn btn btn-link" onClick={openAddModal}>
                      <i>
                        <svg viewBox="0 0 448 512">
                          <use xlinkHref="#add-icon" />
                        </svg>
                      </i>
                      <span>{getLabel('add_new')}</span>
                    </button>
                  </div>

                  {sessionData?.settingShippingInformation !== 'N' && (
                    <div className="checkbox shipping-checkbox shipping-address-checkbox">
                      <input
                        type="checkbox"
                        id="shipping-address"
                        checked={diffShipping}
                        onChange={(event) => setDiffShipping(event.target.checked)}
                      />
                      <label htmlFor="shipping-address">
                        {getLabel('different_shipping_address')}
                        <span className="checkbox-before" />
                        <span className="tick-before" />
                        <span className="tick-after" />
                      </label>
                    </div>
                  )}

                  <BillingAddressList
                    showGst={sessionData?.settingEnableGst === 'Y'}
                    addresses={addresses}
                    selectedAddressId={selectedAddressId}
                    contactPhone={sessionData?.contact?.phone ? formatPhone(sessionData.contact.phone, sessionData.contact.country_code) : undefined}
                    contactEmail={sessionData?.contact?.email?.toLowerCase()}
                    onSelectAddress={setSelectedAddressId}
                    onEditAddress={openEditModal}
                    onGstRequiredChange={(checked, addressId) => handleGstRequiredChange(checked, 'list', addressId)}
                    onOpenGstModal={() => openGstModal('list')}
                  />
                </div>

                {error && !modalMode ? <div className="form__error" style={{ marginTop: 8 }}>{getLabel(error)}</div> : null}
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        {formattedAmount && <FooterAmount label={getLabel('Amount')} amount={formattedAmount} />}
        <div className="action">
          <button id="billing-proceed-btn" form={formId} type="submit" className="btn btn-fill btn-loading-effect">
            {getLabel('proceed')}
          </button>
        </div>
      </div>

      <Modal
        title={modalMode === 'edit' ? getLabel('edit_address') : getLabel('add_billing_address')}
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
          <BillingAddressForm
            showGst={sessionData?.settingEnableGst === 'Y'}
            contactCountryCode={sessionData?.country_code}
            countries={countries}
            address={modalAddress}
            defaultCountry={defaultCountry}
            diffShipping={diffShipping}
            showShippingCheckbox={false}
            gstRequired={Boolean(modalAddress.gstRequired)}
            registrations={billingRegistrations}
            errors={modalErrors}
            onAddressFieldChange={handleModalAddressFieldChange}
            onCityFocus={handleCityFocus}
            onDiffShippingChange={setDiffShipping}
            onGstRequiredChange={(checked) => handleGstRequiredChange(checked, 'modal')}
            onOpenGstModal={() => openGstModal('modal')}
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

      <GstInformationModal
        show={showGstModal}
        values={activeGstDetails}
        onClose={closeGstModal}
        onSave={saveGstDetails}
      />
    </div>
  );
}

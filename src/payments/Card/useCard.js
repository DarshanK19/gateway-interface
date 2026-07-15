import { useState, useEffect, useRef, useMemo } from 'react';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import {
  buildUpdateTransactionPayload,
  getBankRedirectUrl,
  getBankPageHtml,
  getCardBinNumber,
  getCardIconClassFromBrand,
  getCardTrackingId,
  getSettingSeamlessIntegration,
  getSettingVault,
  updateTransaction,
  validateCardBin,
  validateCardType,
  checkCvvlessEligibility,
  checkSiMidEligibility,
  getEmiPlan,
  deleteCustomerCard,
  splitExpiry,
} from '../../api/card';
import { isOfferValidForCard } from '../../utils/offerValidationHelpers';
import { MODAL_TYPES } from '../../components/Modals/modalTypes';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { useOffers } from '../../hooks/useOffers';
import { sessionConfig, mapApiSavedCards, getBankIconByBankName } from "../../utils/sessionConfigHelpers";
import { useCardPaymentResponse } from './useCardPaymentResponse';

const CARD_PAYMENT_OTP_LENGTH = 6;
const CARD_PAYMENT_OTP_PATTERN = /^\d{4,8}$/;
const configuredDefaultOtp = String(import.meta.env.VITE_DEFAULT_OTP || '').trim();
const DEFAULT_PAYMENT_OTP = new RegExp(`^\\d{${CARD_PAYMENT_OTP_LENGTH}}$`).test(configuredDefaultOtp)
  ? configuredDefaultOtp
  : '';
const SHOULD_BYPASS_DEFAULT_OTP =
  import.meta.env.VITE_BYPASS_DEFAULT_OTP === 'true' && Boolean(DEFAULT_PAYMENT_OTP);

/**
 * The primary custom hook managing the state, validation, and API flow for the Card Payment option.
 * Handles both Saved Cards (Vault) and New Card entries, integrating securely with CCAvenue's APIs.
 * 
 * @param {Object} props
 * @param {string} props.sessionId - The active checkout session ID.
 * @param {Function} props.onBack - Callback to return to previous payment step.
 * @returns {Object} Extracted state and handler methods for the Card UI components.
 */
export function useCard({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const updateSession = store((state) => state.updateSession);
  const sessionData = store((state) => state.sessionData);
  const isVaultEnabled = getSettingVault(sessionData) === 'Y';
  const trackingId = getCardTrackingId(sessionData);
  const settingSeamlessIntegration = getSettingSeamlessIntegration(sessionData);

  const dynamicSavedCards = useMemo(() => {
    const apiCards = sessionData?.custPayOptListApi?.length > 0 ? sessionData.custPayOptListApi : [];
    return mapApiSavedCards(apiCards) || [];
  }, [sessionData]);

  const [showAddNewCardForm, setShowAddNewCardForm] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [name, setName] = useState('');
  const [saveCard, setSaveCard] = useState(false);
  const [selectedSavedCard, setSelectedSavedCard] = useState(dynamicSavedCards[0]?.id || '');

  useEffect(() => {
    if (dynamicSavedCards.length > 0 && !dynamicSavedCards.find(c => c.id === selectedSavedCard)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedSavedCard(dynamicSavedCards[0].id);
    }
  }, [dynamicSavedCards, selectedSavedCard]);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [redirectUrl, setRedirectUrl] = useState('');
  const [bankPageHtml, setBankPageHtml] = useState('');
  const [cardApiBrand, setCardApiBrand] = useState('');
  const [cardTypeDetails, setCardTypeDetails] = useState(null);
  const [lastValidatedBin, setLastValidatedBin] = useState('');
  const [lastValidatedCardNumber, setLastValidatedCardNumber] = useState('');
  const [hasEmiPlans, setHasEmiPlans] = useState(false);
  const [emiPlanId, setEmiPlanId] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [cardOtpStage, setCardOtpStage] = useState('sending');
  const [showInternationalModal, setShowInternationalModal] = useState(false);
  const [cardFlowStep, setCardFlowStep] = useState('idle');
  const [ddcArtifact, setDdcArtifact] = useState(null);
  const [challengeArtifact, setChallengeArtifact] = useState(null);
  const [responseStatus, setResponseStatus] = useState('processing');
  const [paymentResult, setPaymentResult] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [showOfferRemoveModal, setShowOfferRemoveModal] = useState(false);
  const [showAppliedOfferSuccessModal, setShowAppliedOfferSuccessModal] = useState(false);
  const [isOfferApplied, setIsOfferApplied] = useState(false);
  const [focusedField, setFocusedField] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [activeTab, setActiveTab] = useState('offers');
  const [expandedOffer, setExpandedOffer] = useState(null);
  const [expandedRemoveOffer, setExpandedRemoveOffer] = useState(false);
  const [invalidBinError, setInvalidBinError] = useState('');
  const [invalidCardTypeError, setInvalidCardTypeError] = useState('');
  const [isCvvlessEligible, setIsCvvlessEligible] = useState(false);
  const [isSiMidAvailable, setIsSiMidAvailable] = useState(null);
  const [siMidError, setSiMidError] = useState('');
  const isAddNewCardMode = showAddNewCardForm || !isVaultEnabled || dynamicSavedCards.length === 0;

  const setActiveCardDetails = store((state) => state.setActiveCardDetails);
  const openModal = store((state) => state.openModal);

  useEffect(() => {
    if (isAddNewCardMode) {
      if (cardNumber.replace(/\D/g, '').length >= 6) {
        setActiveCardDetails({
          payOptType: cardTypeDetails?.paymentOption || 'OPTCRDC',
          issuingBank: cardTypeDetails?.issuingBank || cardApiBrand || '',
          bin: cardNumber.replace(/\D/g, '').substring(0, 6)
        });
      } else {
        setActiveCardDetails(null);
      }
    } else {
      const card = dynamicSavedCards.find((c) => String(c.id) === String(selectedSavedCard));
      if (card) {
        setActiveCardDetails({
          payOptType: card.apiData?.payOption,
          issuingBank: card.apiData?.payCardIssuingBank,
          bin: card.apiData?.payCardNo ? String(card.apiData.payCardNo).substring(0, 6) : null
        });
      } else {
        setActiveCardDetails(null);
      }
    }
  }, [isAddNewCardMode, cardNumber, cardTypeDetails, cardApiBrand, selectedSavedCard, dynamicSavedCards, setActiveCardDetails]);

  const expiryRef = useRef(null);
  const cvvRef = useRef(null);
  const nameRef = useRef(null);
  const externalCardWindowRef = useRef(null);
  const siLastCheckedBinRef = useRef('');
  const emiLastCheckedBinRef = useRef('');

  useEffect(() => {
    if (cardFlowStep !== 'ddc-profiling' || !ddcArtifact) return;

    let isCompleted = false;
    let fallbackTimer = null;

    const handleDdcCompletion = async (eventData = null) => {
      if (isCompleted) return;
      isCompleted = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('message', messageListener);

      console.log('[3DS DDC] Profiling completed. Submitting verification payload to:', ddcArtifact.redirectUrl || '/api/v1/3ds/verify-enrollment', {
        referenceId: ddcArtifact.referenceId,
        provider: ddcArtifact.provider,
        trackingId,
        hasEventData: !!eventData,
      });
      try {
        const verifyPayload = {
          referenceId: ddcArtifact.referenceId,
          provider: ddcArtifact.provider,
          jwt: ddcArtifact.jwt,
          trackingId: trackingId,
          ddcEventData: eventData ? JSON.stringify(eventData) : null
        };
        const response = await client.post(ddcArtifact.redirectUrl || '/api/v1/3ds/verify-enrollment', verifyPayload);
        const data = response?.data ?? response ?? {};
        console.log('[3DS VERIFY ENROLLMENT] Response received from gateway:', data);
        
        if ((data?.status === 'CUSTOMER_ACTION' || data?.status === 'REQUIRES_CUSTOMER_ACTION' || data?.nextAction === 'SHOW_CHALLENGE') && data?.artifacts?.challenge) {
          console.log('[3DS CHALLENGE] Step-up challenge required from verify-enrollment. Transitioning UI to "bank-page"', {
            provider: data.artifacts.challenge.provider,
            referenceId: data.artifacts.challenge.referenceId,
            url: data.artifacts.challenge.url,
            dimensions: `${data.artifacts.challenge.width || 'auto'}x${data.artifacts.challenge.height || 'auto'}`,
          });
          setChallengeArtifact(data.artifacts.challenge);
          setRedirectUrl(data.artifacts.challenge.url || '');
          setCardFlowStep('bank-page');
        } else if (data?.status === 'successful' || data?.status === 'completed' || data?.status === 'success') {
          setPaymentResult('success');
          setCardFlowStep('status-loader');
        } else if (data?.iFrame || getBankRedirectUrl(data)) {
          const bankUrl = getBankRedirectUrl(data);
          if (data?.iFrame) {
            window.document.open();
            window.document.write(data.iFrame);
            window.document.close();
          } else if (bankUrl) {
            window.location.assign(bankUrl);
          }
        } else {
          setError(data?.message || '3DS Verification failed');
          setCardFlowStep('idle');
        }
      } catch (err) {
        console.error('--- DDC VERIFICATION ERROR ---', err);
        setError(err?.message || 'Failed to verify 3DS enrollment');
        setCardFlowStep('idle');
      }
    };

    const messageListener = (event) => {
      if (ddcArtifact.provider === 'CYBS' && event.origin.includes('cardinalcommerce.com')) {
        try {
          const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (data && (data.Status || data.status || data.SessionId)) {
            console.log('[3DS DDC] CardinalCommerce postMessage received from Cardinal ACS:', data);
            handleDdcCompletion(data);
          }
        } catch {
          // ignore non-json messages
        }
      }
    };

    window.addEventListener('message', messageListener);

    if (import.meta.env.VITE_USE_API_MOCKS === 'true') {
      console.log('[3DS DDC - MOCK MODE] Simulating DDC profiling completion in 5000ms...');
      const mockTimer = setTimeout(() => {
        handleDdcCompletion({ Status: true, SessionId: 'MOCK_SESSION_12345', mock: true });
      }, 5000);
      return () => {
        clearTimeout(mockTimer);
        window.removeEventListener('message', messageListener);
      };
    }

    const timeoutMs = ddcArtifact.provider === 'MPGS' ? 7000 : 10000;
    fallbackTimer = setTimeout(() => {
      console.log(`[3DS DDC] Fallback timeout (${timeoutMs}ms) reached for ${ddcArtifact.provider}. Auto-proceeding to verify-enrollment.`);
      handleDdcCompletion();
    }, timeoutMs);

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('message', messageListener);
    };
  }, [cardFlowStep, ddcArtifact, trackingId]);

  useEffect(() => {
    if (window.location.search.includes('mock_payment_status=success')) {
      console.log('[3DS CHALLENGE - MOCK MODE] Returned from Bank ACS tab replacement with success!');
      window.history.replaceState({}, document.title, window.location.pathname);
      setTimeout(() => {
        setPaymentResult('success');
        setCardFlowStep('status-loader');
      }, 0);
    }
  }, []);

  const formattedAmount = sessionData?.pricing?.total ?? sessionData?.amount ?? '';
  const selectedSavedCardConfig = dynamicSavedCards.find((card) => card.id === selectedSavedCard);

  const mutation = useMutation({
    mutationFn: async (payload) => {
      return updateTransaction(payload);
    },
    onSuccess: (data) => {
      if (data && typeof data === 'object') {
        try {
          const rawStr =
            typeof data?.renderedContent === 'string' && data.renderedContent.trim().startsWith('{')
              ? data.renderedContent
              : typeof data?.v2Response?.renderedContent === 'string' && data.v2Response.renderedContent.trim().startsWith('{')
                ? data.v2Response.renderedContent
                : typeof data?.iFrame === 'string' && data.iFrame.trim().startsWith('{')
                  ? data.iFrame
                  : null;
          if (rawStr) {
            const parsedMeta = JSON.parse(rawStr);
            console.log('[3DS / JSON PAYLOAD UNWRAPPING] Extracted JSON payload from renderedContent/iFrame string:', parsedMeta);
            if (parsedMeta && typeof parsedMeta === 'object') {
              if (parsedMeta.actionUrl || parsedMeta.loaderPage || parsedMeta.formFields || parsedMeta.creq || parsedMeta.url) {
                data.actionUrl = data.actionUrl || parsedMeta.actionUrl;
                data.loaderPage = data.loaderPage || parsedMeta.loaderPage;
                data.formFields = data.formFields || parsedMeta.formFields;
                data.method = data.method || parsedMeta.method;
                data.autoSubmit = data.autoSubmit ?? parsedMeta.autoSubmit;
                data.provider = data.provider || parsedMeta.provider;
                data.artifacts = data.artifacts || {};
                data.artifacts.challenge = data.artifacts.challenge || parsedMeta;
              }
              if (parsedMeta.status === 'COMPLETED' || parsedMeta.challengeRequired === false) {
                data.status = data.status || parsedMeta.status || 'COMPLETED';
              }
            }
          }
        } catch (e) {
          console.warn('Could not parse JSON string inside iFrame/renderedContent:', e);
        }

        // Promote bankRedirect artifact to top-level or challenge if present
        if (data.artifacts?.bankRedirect && typeof data.artifacts.bankRedirect === 'object') {
          const br = data.artifacts.bankRedirect;
          data.actionUrl = data.actionUrl || br.actionUrl;
          data.loaderPage = data.loaderPage || br.loaderPage;
          data.formFields = data.formFields || br.formFields;
          data.method = data.method || br.method;
          data.autoSubmit = data.autoSubmit ?? br.autoSubmit;
          data.provider = data.provider || br.provider;
          data.artifacts.challenge = data.artifacts.challenge || br;
        }
      }
      setError('');
      setFieldErrors({});

      updateSession({
        state: 'PROCESSING',
        payment: {
          method: 'CARD',
          status: 'BANK_REDIRECT',
        },
        cardBankResponse: data,
      });

      if ((data?.status === 'CUSTOMER_ACTION' || data?.status === 'REQUIRES_CUSTOMER_ACTION' || data?.nextAction === 'SHOW_DDC') && data?.artifacts?.ddc) {
        console.log('[3DS DDC] Profiling required from updateTransaction. Transitioning UI to "ddc-profiling"', {
          provider: data.artifacts.ddc.provider,
          referenceId: data.artifacts.ddc.referenceId,
          url: data.artifacts.ddc.url,
          redirectUrl: data.artifacts.ddc.redirectUrl,
        });
        setDdcArtifact(data.artifacts.ddc);
        setCardFlowStep('ddc-profiling');
        return;
      }

      const challengeObj = data?.artifacts?.challenge || data?.artifacts?.bankRedirect || data;
      const requiresRedirectOrChallenge =
        Boolean(data?.actionUrl || data?.loaderPage || challengeObj?.actionUrl || challengeObj?.loaderPage || challengeObj?.formFields?.tranportalId || challengeObj?.creq || challengeObj?.url) ||
        ((data?.status === 'CUSTOMER_ACTION' || data?.status === 'REQUIRES_CUSTOMER_ACTION' || data?.nextAction === 'SHOW_CHALLENGE' || data?.nextAction === 'EXECUTE_TC') && Boolean(data?.artifacts?.challenge || data?.artifacts?.bankRedirect));

      if (requiresRedirectOrChallenge) {
        const isChallenge =
          challengeObj.provider !== 'INHOUSE' &&
          !challengeObj.formFields?.tranportalId &&
          (data?.nextAction === 'SHOW_CHALLENGE' ||
            challengeObj.type === 'CREQ' ||
            'creq' in challengeObj ||
            'jwt' in challengeObj ||
            'token' in challengeObj ||
            'PaReq' in challengeObj ||
            (Array.isArray(challengeObj.formFields) && challengeObj.formFields.some(f => ['creq', 'jwt', 'token', 'pareq'].includes((f.name || f.key || '').toLowerCase()))) ||
            (challengeObj.formFields && typeof challengeObj.formFields === 'object' && !Array.isArray(challengeObj.formFields) && Object.keys(challengeObj.formFields).some(k => ['creq', 'jwt', 'token', 'pareq'].includes(k.toLowerCase()))) ||
            (challengeObj.url && (
              challengeObj.url.toLowerCase().includes('/creq/') ||
              challengeObj.url.toLowerCase().includes('/stepup') ||
              challengeObj.url.toLowerCase().includes('/challenge') ||
              challengeObj.url.toLowerCase().includes('3ds') ||
              challengeObj.url.toLowerCase().includes('iframecall')
            )));
        
        challengeObj.isChallenge = isChallenge;
        setChallengeArtifact(challengeObj);
        setRedirectUrl(challengeObj.url || challengeObj.actionUrl || '');
        setCardFlowStep('bank-page');
        
        if (isChallenge) {
          updateSession({
            state: 'PROCESSING',
            payment: { method: 'CARD', status: 'BANK_REDIRECT' },
            cardBankResponse: data,
          });
        } else {
          updateSession({
            state: 'PROCESSING',
            actionUrl: challengeObj.actionUrl || challengeObj.url || '',
            method: challengeObj.method || 'POST',
            formFields: challengeObj.formFields || {},
            loaderPage: challengeObj.loaderPage || {},
            payment: { method: 'CARD', status: 'BANK_REDIRECT' },
            cardBankResponse: data,
          });
        }
        return;
      }

      const bankUrl = getBankRedirectUrl(data);
      if (bankUrl) {
        console.log('[3DS URL REDIRECT] Redirecting directly to bank URL via React loader:', bankUrl);
        const redirectObj = {
          actionUrl: bankUrl,
          method: 'GET',
          formFields: {},
          loaderPage: {
            heading: `Redirecting to ${cardTypeDetails?.issuingBank || cardApiBrand || 'your Bank'}`,
            subHeading: 'Please wait while we process your request',
            merchantName: sessionData?.merchant?.name || sessionData?.merchantName || 'Merchant Store',
            merchantLogo: sessionData?.merchant?.logo || sessionData?.merchantLogo || '',
            bankName: cardTypeDetails?.issuingBank || cardApiBrand || 'your Bank',
            amount: formattedAmount,
            currency: sessionData?.order?.currency || sessionData?.currency || 'INR',
          },
        };
        setChallengeArtifact(redirectObj);
        setRedirectUrl(bankUrl);
        setCardFlowStep('bank-page');
        updateSession({
          state: 'PROCESSING',
          actionUrl: bankUrl,
          method: 'GET',
          formFields: {},
          loaderPage: redirectObj.loaderPage,
          payment: { method: 'CARD', status: 'BANK_REDIRECT' },
          cardBankResponse: data,
        });
        return;
      }

      const bankHtml = getBankPageHtml(data);
      if (bankHtml && bankHtml !== 'Error') {
        setBankPageHtml(bankHtml);
        setChallengeArtifact(null);
        setRedirectUrl('');
        setCardFlowStep('bank-page');
        updateSession({
          state: 'PROCESSING',
          payment: { method: 'CARD', status: 'BANK_REDIRECT' },
          cardBankResponse: data,
        });
        return;
      }

      // Check if transaction completed instantly (e.g., frictionless 3DS or gateway rejection/completion without redirection)
      let parsedMeta = null;
      try {
        if (typeof data?.v2Response?.renderedContent === 'string' && data.v2Response.renderedContent.trim().startsWith('{')) {
          parsedMeta = JSON.parse(data.v2Response.renderedContent);
        } else if (typeof data?.iFrame === 'string' && data.iFrame.trim().startsWith('{')) {
          parsedMeta = JSON.parse(data.iFrame);
        }
      } catch (e) {
        console.warn('Could not parse renderedContent JSON string:', e);
      }

      const isRejected =
        data?.status === 'REJECTED' ||
        data?.status === 'rejected' ||
        data?.v2Response?.status === 'REJECTED' ||
        (data?.error && data?.error?.errorMessage);

      if (isRejected) {
        console.error('[CARD PAYMENT REJECTED]', data);
        const errText = data?.error?.errorMessage || data?.errorMessage || 'Unable to process your transaction. Please contact support.';
        setError(errText);
        setCardFlowStep('idle');
        return;
      }

      const isCompleted =
        data?.status === 'COMPLETED' ||
        data?.v2Response?.status === 'COMPLETED' ||
        data?.v2Response?.nextAction === 'NONE' ||
        parsedMeta?.status === 'COMPLETED';

      if (isCompleted) {
        console.log('[3DS / CARD PAYMENT] Transaction completed directly without step-up redirect:', { data, parsedMeta });
        const orderStatus =
          data?.v2Response?.transaction?.orderStatus ||
          data?.orderStatus ||
          (parsedMeta?.status === 'COMPLETED' && parsedMeta?.transStatus === '590' ? 'Unsuccessful' : 'COMPLETED');
        const isSuccessful =
          orderStatus === 'Successful' || orderStatus === 'Success' || orderStatus === 'COMPLETED' || orderStatus === '0';
        
        updateSession({
          state: isSuccessful ? 'SUCCESS' : 'FAILURE',
          payment: {
            method: 'CARD',
            status: isSuccessful ? 'SUCCESS' : 'FAILURE',
          },
          orderStatus: orderStatus,
          cardBankResponse: data,
          failureReason:
            data?.v2Response?.transaction?.failureReason ||
            data?.errorMessage ||
            (orderStatus === 'Unsuccessful' ? 'Transaction unsuccessful at bank/gateway' : ''),
        });
        setCardFlowStep('idle');
        return;
      }

      if (!bankUrl && !data) {
        setError('Missing bank page response');
        setCardFlowStep('idle');
        return;
      }

      console.warn('Unhandled bank response format:', data);
      setError('Unable to process bank redirection');
      setCardFlowStep('idle');
    },
    onError: (e) => {
      console.error('--- API ERROR RESPONSE ---', e);
      setCardFlowStep('idle');
      setError(e.message);
    },
  });

  const cvvlessEligibilityMutation = useMutation({
    mutationFn: checkCvvlessEligibility,
    onSuccess: (data) => {
      setIsCvvlessEligible(data?.cvvlessMidEligible === 'Y');
      if (data?.cvvlessMidEligible === 'Y') {
        setCvv('');
        clearFieldError('cvv');
      }
    },
    onError: () => {
      setIsCvvlessEligible(false);
    },
  });

  const deleteCardMutation = useMutation({
    mutationFn: deleteCustomerCard,
    onSuccess: (data, variables) => {
      const updatedCards = sessionData.custPayOptListApi.filter(c => String(c.payOptId) !== String(variables.customerCardId));
      updateSession({ custPayOptListApi: updatedCards });
      
      if (String(selectedSavedCard) === String(variables.customerCardId)) {
        const nextCard = updatedCards[0];
        setSelectedSavedCard(nextCard ? String(nextCard.payOptId) : '');
      }
    },
    onError: (e) => {
      setError(e.message || 'Failed to delete card');
    },
  });

  const handleDeleteCard = (card) => {
    openModal(MODAL_TYPES.CONFIRMATION_MODAL, {
      title: 'Are you sure you want to delete this card?',
      message: 'You can easily add it back later if needed.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: () => {
        deleteCardMutation.mutate({
          customerCardId: card.apiData.payOptId || card.id,
          tokenNumber: card.apiData.tokenNumber || '',
          customerIdVault: sessionData?.customerIdVault || sessionData?.customerId || '',
          merchantId: sessionData?.merchant?.id || sessionData?.merchantId || sessionConfig.merchant?.id || ''
        });
      }
    });
  };

  const cardBinMutation = useMutation({
    mutationFn: validateCardBin,
    onSuccess: (data) => {
      setCardApiBrand(data.cardBrand || data.cardName || '');
      setInvalidBinError('');
      setFieldErrors((current) => {
        if (!current.cardNumber) return current;
        const next = { ...current };
        delete next.cardNumber;
        return next;
      });
    },
    onError: (e) => {
      setCardApiBrand('');
      setInvalidBinError(e.message);
      setFieldErrors((current) => ({ ...current, cardNumber: e.message }));
    },
  });

  const cardTypeMutation = useMutation({
    mutationFn: validateCardType,
    onSuccess: (data, variables) => {
      setCardTypeDetails(data);
      setCardApiBrand(data.cardName || data.cardBrand || cardApiBrand);
      setInvalidCardTypeError('');
      setHasEmiPlans((prev) =>
        prev ||
        data.emiEnabled === 'Y' ||
        data.emi_enabled === 'Y' ||
        (Array.isArray(data.plans) && data.plans.length > 0) ||
        (Array.isArray(data.emiPlans) && data.emiPlans.length > 0)
      );

      if (data?.country && data.country.toLowerCase() !== 'india') {
        cvvlessEligibilityMutation.mutate({
          trackingId,
          cardNumber: variables.fullCardNumber || lastValidatedCardNumber || variables.cardNumber,
          cardType: data.cardType || data.status || 'CRDC',
          paymentOption: data.paymentOption || 'OPTCRDC',
          cardName: data.cardName || data.cardBrand,
          netAmt: sessionData?.pricing?.total ?? sessionData?.amount ?? 0.0,
          currency: sessionData?.order?.currency ?? 'INR',
          enableCVVLessTransaction: 'Y',
        });
      } else {
        setIsCvvlessEligible(false);
      }

      setFieldErrors((current) => {
        if (!current.cardNumber) return current;
        const next = { ...current };
        delete next.cardNumber;
        return next;
      });
    },
    onError: (e) => {
      setCardTypeDetails(null);
      setInvalidCardTypeError(e.message);
      setHasEmiPlans(false);
      setIsCvvlessEligible(false);
      setFieldErrors((current) => ({ ...current, cardNumber: e.message }));
    },
  });

  const siMidMutation = useMutation({
    mutationFn: checkSiMidEligibility,
    onSuccess: (data) => {
      if (data?.success === true) {
        setIsSiMidAvailable(true);
        setSiMidError('');
      } else {
        setIsSiMidAvailable(false);
        const errList = data?.error?.errorList;
        const errMsg = Array.isArray(errList) && errList.length > 0
          ? errList.join(', ')
          : (data?.error?.errorDescription || data?.error?.message || 'Standing instruction not available');
        setSiMidError(errMsg);
      }
    },
    onError: (e) => {
      setIsSiMidAvailable(false);
      setSiMidError(e.message || 'Unable to verify standing instruction');
    },
  });

  const emiPlanMutation = useMutation({
    mutationFn: getEmiPlan,
    onSuccess: (data) => {
      if (data?.emiPlanId || data?.data?.emiPlanId) {
        setHasEmiPlans(true);
        setEmiPlanId(String(data?.emiPlanId || data?.data?.emiPlanId || ''));
      } else {
        setHasEmiPlans(false);
        setEmiPlanId('');
      }
    },
    onError: () => {
      setHasEmiPlans(false);
      setEmiPlanId('');
    },
  });

  const siScenario = useMemo(() => {
    const isSi = sessionData?.isSIAllow === 'Y' || sessionData?.siTransaction === true || sessionData?.siTransaction === 'true' || sessionData?.settingEnableSIHub === 'Y';

    if (!isSi || isSiMidAvailable === false) {
      return isVaultEnabled ? { type: 'VAULT', text: 'Tokenize my card for future payments' } : null;
    }

    if (isSiMidAvailable === null) return null;

    const siType = String(sessionData?.siType || 'ONDEMAND').toUpperCase();
    const isFixed = siType === 'FIXED';

    const amount = sessionData?.siAmount ?? sessionData?.pricing?.total ?? sessionData?.amount ?? '100.00';
    const billCycle = sessionData?.siBillCycle ?? sessionData?.siFrequency ?? '12';
    const freqType = sessionData?.siFreqType ?? sessionData?.siFrequencyType ?? 'months';

    if (isVaultEnabled) {
      if (isFixed) return { type: 'SI_VAULT', text: 'Tokenise my card and enable recurring payment' };
      return { type: 'SI_VAULT', text: 'Tokenise my card and enable on-demand recurring payment.' };
    }

    if (isFixed) return { type: 'SI', text: `Tokenise my card enable recurring payment of INR ${amount} for ${billCycle} ${freqType}` };
    return { type: 'SI', text: `Tokenise my card and enable recurring payment of INR ${amount} for ${billCycle} ${freqType}` };
  }, [sessionData, isSiMidAvailable, isVaultEnabled]);

  const otpMutation = useMutation({
    mutationFn: async (payload) => {
      if (SHOULD_BYPASS_DEFAULT_OTP && payload.otp === DEFAULT_PAYMENT_OTP) {
        return {
          state: 'PROCESSING',
          status: 'OTP_VERIFIED',
          cardPaymentOtpBypassed: true,
          payment: {
            method: 'CARD',
            status: 'OTP_VERIFIED',
          },
        };
      }

      return client.post(`/session/${sessionId}/verify-payment-otp`, payload);
    },
    onSuccess: (data) => {
      updateSession(data);
      setShowOTP(false);
      startCardBankFlow();
    },
    onError: (e) => setError(e.message),
  });

  /**
   * Returns the display class name for the card brand logo.
   * @returns {string} The CSS class for the brand icon.
   */
  const getDisplayCardType = () =>
    getCardIconClassFromBrand(cardApiBrand || cardTypeDetails?.cardName);

  /**
   * Formats a raw digit string into a 16-20 digit card number separated by spaces.
   * @param {string} val - The raw input string.
   * @returns {string} The formatted card number.
   */
  const formatCardNumber = (val) => val.replace(/\D/g, '').slice(0, 20).replace(/(.{4})/g, '$1 ').trim();

  /**
   * Formats a raw digit string into an MM/YY expiry format.
   * @param {string} val - The raw input string.
   * @returns {string} The formatted expiry string.
   */
  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '');
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
    return digits;
  };

  /**
   * Clears a specific field error from the error state.
   * @param {string} field - The name of the field to clear (e.g. 'cardNumber', 'cvv').
   */
  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  /**
   * Validates a card number using the Luhn Algorithm.
   * @param {string} value - The card number to validate.
   * @returns {boolean} True if the card passes Luhn check, false otherwise.
   */
  const isValidCardNumber = (value) => {
    const digits = value.replace(/\D/g, '');
    if (!/^\d{13,20}$/.test(digits) || /^0+$/.test(digits)) return false;

    let sum = 0;
    let shouldDouble = false;

    for (let index = digits.length - 1; index >= 0; index -= 1) {
      let digit = Number(digits[index]);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }

    return sum % 10 === 0;
  };

  /**
   * Validates if the expiry date is in the future.
   * @param {string} value - The MM/YY expiry string.
   * @returns {boolean} True if valid and not expired.
   */
  const isValidExpiry = (value) => {
    const digits = value.replace(/\D/g, '');
    if (!/^\d{4}$/.test(digits)) return false;

    const month = Number(digits.slice(0, 2));
    const year = 2000 + Number(digits.slice(2, 4));
    if (month < 1 || month > 12) return false;

    const expiryDate = new Date(year, month, 0, 23, 59, 59, 999);
    return expiryDate >= new Date();
  };

  /**
   * Checks if the currently active card brand is American Express.
   * @returns {boolean} True if AMEX.
   */
  const isAmexCard = () => getDisplayCardType() === 'amex';

  /**
   * Validates the CVV based on the current card brand (4 digits for Amex, 3 for others).
   * @param {string} value - The CVV string.
   * @returns {boolean} True if length matches required brand length.
   */
  const isValidCvv = (value) => {
    const cvvLength = isAmexCard() ? 4 : 3;
    return new RegExp(`^\\d{${cvvLength}}$`).test(value);
  };

  /**
   * Validates CVV for saved international cards (3 or 4 digits).
   * @param {string} value - The CVV string.
   * @returns {boolean} True if length is 3 or 4.
   */
  const isValidInternationalCvv = (value) => /^\d{3,4}$/.test(value);

  const getCardNumberError = (val = cardNumber) => {
    const digits = val.replace(/\D/g, '');
    if (!digits) return 'Enter card number';
    const currentBin = getCardBinNumber(digits);
    if (invalidBinError && currentBin === lastValidatedBin) return invalidBinError;
    if (invalidCardTypeError && digits === lastValidatedCardNumber) return invalidCardTypeError;
    if (!isValidCardNumber(val)) return 'Enter a valid card number';
    return '';
  };

  const getExpiryError = (val = expiry) => {
    const digits = val.replace(/\D/g, '');
    if (!digits) return 'Enter card expiry date';
    if (!isValidExpiry(val)) {
      const month = Number(digits.slice(0, 2));
      if (!/^\d{4}$/.test(digits) || month < 1 || month > 12) {
        return 'Enter a valid expiry date';
      }
      return 'Card has expired';
    }
    return '';
  };

  const getCvvError = (val = cvv) => {
    if (isCvvlessEligible) return '';
    const digits = val.replace(/\D/g, '');
    if (!digits) return 'Enter CVV';
    if (!isValidCvv(val)) return isAmexCard() ? 'Enter a valid 4-digit CVV' : 'Enter a valid 3-digit CVV';
    return '';
  };

  const handleBlurValidation = (field, val) => {
    if (field === 'cardNumber') {
      const targetVal = val !== undefined ? val : cardNumber;
      if (targetVal.trim()) {
        const err = getCardNumberError(targetVal);
        if (err) {
          setFieldErrors((current) => ({ ...current, cardNumber: err }));
        } else {
          clearFieldError('cardNumber');
        }
      }
    } else if (field === 'expiry') {
      const targetVal = val !== undefined ? val : expiry;
      if (targetVal.trim()) {
        const err = getExpiryError(targetVal);
        if (err) {
          setFieldErrors((current) => ({ ...current, expiry: err }));
        } else {
          clearFieldError('expiry');
        }
      }
    } else if (field === 'cvv') {
      const targetVal = val !== undefined ? val : cvv;
      if (targetVal.trim() && !isCvvlessEligible) {
        const err = getCvvError(targetVal);
        if (err) {
          setFieldErrors((current) => ({ ...current, cvv: err }));
        } else {
          clearFieldError('cvv');
        }
      }
    }
  };

  const handleExpiryChange = (value) => {
    const val = formatExpiry(value);
    setExpiry(val);
    setError('');

    if (val.length === 5) {
      const err = getExpiryError(val);
      if (err) {
        setFieldErrors((current) => ({ ...current, expiry: err }));
      } else {
        clearFieldError('expiry');
        cvvRef.current?.focus();
      }
    } else {
      clearFieldError('expiry');
    }
  };

  /**
   * Performs full client-side validation on a new card before submission.
   * Validates card number, expiry, CVV, and name.
   * @returns {boolean} True if all fields are valid.
   */
  const validateNewCard = () => {
    const nextErrors = {};

    const cardNumberErr = getCardNumberError(cardNumber);
    if (cardNumberErr) nextErrors.cardNumber = cardNumberErr;

    const expiryErr = getExpiryError(expiry);
    if (expiryErr) nextErrors.expiry = expiryErr;

    const cvvErr = getCvvError(cvv);
    if (cvvErr) nextErrors.cvv = cvvErr;

    if (name.trim() && !/^[A-Za-z][A-Za-z .'-]{1,}$/.test(name.trim())) {
      nextErrors.name = 'Enter a valid name on card';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  /**
   * Validates if a saved card is selected and currently active/available from the bank.
   * @returns {boolean} True if valid.
   */
  const validateSavedCard = () => {
    const nextErrors = {};

    if (!selectedSavedCard) {
      nextErrors.savedCard = 'Please select a saved card';
    }

    if (selectedSavedCardConfig?.isDown) {
      nextErrors.savedCard = `${selectedSavedCardConfig.bankName} is temporarily down. Please select another payment option.`;
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  /**
   * Validates the CVV input specifically for international saved cards.
   * @returns {boolean} True if CVV is valid.
   */
  const validateInternationalSavedCard = () => {
    const nextErrors = {};

    if (!isValidInternationalCvv(cvv)) {
      nextErrors.savedCardCvv = 'Enter a valid CVV';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  /**
   * Handles user input for the card number field. Formats the string, manages cursor auto-focus,
   * and dispatches API validations for BIN (9 digits) and Card Type (13+ digits).
   * @param {string} value - The raw input from the user.
   */
  const handleCardNumberChange = (value) => {
    const nextCardNumber = formatCardNumber(value);
    const nextDigits = nextCardNumber.replace(/\D/g, '');
    const nextBin = getCardBinNumber(nextDigits);

    setCardNumber(nextCardNumber);
    setError('');

    // Only clear the error if the bin has actually changed, 
    const isAmex = nextDigits.startsWith('34') || nextDigits.startsWith('37');
    const isDiners = nextDigits.startsWith('30') || nextDigits.startsWith('36') || nextDigits.startsWith('38');
    const maxLen = isAmex ? 15 : isDiners ? 14 : 16;

    if (invalidBinError && nextBin === lastValidatedBin) {
      setFieldErrors((current) => ({ ...current, cardNumber: invalidBinError }));
    } else if (invalidCardTypeError && nextDigits === lastValidatedCardNumber) {
      setFieldErrors((current) => ({ ...current, cardNumber: invalidCardTypeError }));
    } else if (nextDigits.length === maxLen && !isValidCardNumber(nextCardNumber)) {
      setFieldErrors((current) => ({ ...current, cardNumber: 'Enter a valid card number' }));
    } else {
      clearFieldError('cardNumber');
    }

    if (nextDigits.length === maxLen && isValidCardNumber(nextCardNumber)) {
      expiryRef.current?.focus();
    }

    if (nextDigits.length < 9 || nextBin !== lastValidatedBin) {
      setCardApiBrand('');
      setLastValidatedBin('');
    }

    if (nextDigits.length < 8) {
      siLastCheckedBinRef.current = '';
      emiLastCheckedBinRef.current = '';
      setIsSiMidAvailable(null);
      setSiMidError('');
      setHasEmiPlans(false);
      setEmiPlanId('');
    }

    if (nextDigits.length < 13 || nextDigits !== lastValidatedCardNumber) {
      setCardTypeDetails(null);
      setLastValidatedCardNumber('');
      setIsCvvlessEligible(false);
    }

    if (trackingId && nextBin.length === 9 && nextBin !== lastValidatedBin) {
      setLastValidatedBin(nextBin);
      cardBinMutation.mutate({ trackingId, cardBinNumber: nextBin });
    }

    const isSiSession = sessionData?.isSIAllow === 'Y' || sessionData?.siTransaction === true || sessionData?.siTransaction === 'true' || sessionData?.settingEnableSIHub === 'Y';
    if (isSiSession && trackingId && nextDigits.length >= 8) {
      const si8Bin = nextDigits.slice(0, 8);
      if (si8Bin !== siLastCheckedBinRef.current) {
        siLastCheckedBinRef.current = si8Bin;
        setIsSiMidAvailable(null);
        setSiMidError('');
        siMidMutation.mutate({
          trackingId: String(trackingId),
          cardType: sessionData?.cardType || 'CRDC',
          paymentOption: sessionData?.paymentOption || 'OPTCRDC',
          cardNumber: si8Bin,
          netAmt: Number(sessionData?.pricing?.total ?? sessionData?.amount ?? 1.0),
          cardName: cardApiBrand || 'MasterCard',
          currency: sessionData?.order?.currency || sessionData?.currency || 'INR',
          siTransaction: true,
          siType: sessionData?.siType || 'ONDEMAND',
        });
      }
    }

    if (trackingId && nextDigits.length >= 8) {
      const emi8Bin = nextDigits.slice(0, 8);
      if (emi8Bin !== emiLastCheckedBinRef.current) {
        emiLastCheckedBinRef.current = emi8Bin;
        emiPlanMutation.mutate({
          trackingId,
          cardBinNumber: emi8Bin,
          merchantId: sessionData?.merchant?.id || sessionData?.merchantId || sessionConfig.merchant?.id || '',
          netAmt: Number(sessionData?.pricing?.total ?? sessionData?.amount ?? 0.0),
        });
      }
    }

    if (
      trackingId &&
      nextDigits.length >= 13 &&
      nextDigits !== lastValidatedCardNumber &&
      isValidCardNumber(nextCardNumber)
    ) {
      setLastValidatedCardNumber(nextDigits);
      cardTypeMutation.mutate({
        trackingId,
        cardNumber: nextBin,
        fullCardNumber: nextDigits,
        settingSeamlessIntegration,
      });
    }
  };

  /**
   * Validates the inline OTP input format.
   * @returns {boolean} True if OTP matches required numeric pattern.
   */
  const validateOtp = () => {
    if (CARD_PAYMENT_OTP_PATTERN.test(otp.trim())) {
      setFieldErrors((current) => {
        const next = { ...current };
        delete next.otp;
        return next;
      });
      return true;
    }

    setFieldErrors((current) => ({ ...current, otp: 'Please enter a valid OTP' }));
    return false;
  };

  /**
   * Initiates the simulated external 3D Secure bank authentication flow.
   * Closes any inline OTP modals and prepares the UI loaders.
   */
  const startCardBankFlow = () => {
    setShowOTP(false);
    setCardFlowStep('confirming');
    setResponseStatus('processing');
    setPaymentResult('');
    openExternalCardWindow();
  };

  /**
   * Handles the response status returned from the external bank popup window.
   * @param {string} status - The payment status (e.g. 'success', 'failure', 'decline').
   */
  function handleExternalPaymentStatus(status) {
    externalCardWindowRef.current?.close();
    externalCardWindowRef.current = null;
    setResponseStatus(status);
    setPaymentResult(status);
    setCardFlowStep('status-loader');
  }

  /**
   * Cleans up the external window, removes legacy overlay DOM elements, 
   * and resets the UI state back to idle or triggers the success callback.
   */
  const closePaymentResult = () => {
    externalCardWindowRef.current?.close();
    externalCardWindowRef.current = null;
    document.getElementById('card-jsp-response-modal')?.remove();
    document.body.classList.remove('wallet-result-active');
    setCardFlowStep('idle');
    setResponseStatus('processing');
    setPaymentResult('');

    if (paymentResult === 'success') {
      onBack?.();
    }
  };

  /**
   * Opens the external 3D Secure bank popup window and injects the simulated Bank loader HTML.
   * Also injects the developer debugging buttons for mocking payment responses.
   */
  const openExternalCardWindow = () => {
    const externalWidth = 726;
    const externalHeight = 654;
    const left = (window.screen.width - externalWidth) / 2;
    const top = (window.screen.height - externalHeight) / 2;
    const amountText = formattedAmount || `${sessionConfig.order.currencySymbol}${sessionConfig.order.amount}`;
    const merchantName = sessionConfig.merchant?.name || 'Merchant';

    const externalWindow = window.open(
      '',
      'cardExternalPayment',
      `width=${externalWidth},height=${externalHeight},left=${left},top=${top},status=no,resizable=yes,toolbar=no,menubar=no,scrollbars=yes,location=no,directories=no`,
    );

    if (!externalWindow) {
      setResponseStatus('failure');
      setPaymentResult('failure');
      return;
    }

    externalCardWindowRef.current = externalWindow;
    externalWindow.document.open();
    externalWindow.document.write(`
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Card Payment Authentication</title>
          <style>
            body { margin: 0; font-family: "Open Sans", Arial, sans-serif; background: #fff; color: #101010; }
            .button-show { margin: 10px; display: none; }
            .button-show button { padding: 10px; border: 0; border-radius: 5px; color: #fff; text-transform: uppercase; margin: 0 5px 8px 0; cursor: pointer; }
            .payment-banks-popup-container { display: block; min-height: 100vh; }
            .payment-banks-popup { padding: 18px; }
            .response-popup-header { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 18px; border-bottom: 1px solid #dcdfe4; }
            .brand-section { display: flex; gap: 12px; align-items: center; }
            .brand-logo img { width: 44px; height: 44px; object-fit: contain; }
            .brand-logo span { display: block; margin-top: 4px; font-size: 10px; color: #787878; text-align: center; }
            .brand-name { max-width: 380px; font-size: 13px; line-height: 18px; font-weight: 600; }
            .response-paying { text-align: right; font-size: 14px; font-weight: 700; }
            .pay-heading { display: block; font-size: 12px; font-weight: 400; color: #787878; }
            .bank-loader-page { min-height: 410px; display: flex; align-items: center; justify-content: center; text-align: center; }
            .progress-icons { position: relative; width: 96px; height: 96px; margin: 0 auto 18px; display: flex; align-items: center; justify-content: center; }
            .progress-circle { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#0b68ff var(--progress), #e7ecf5 0deg); transition: background 60ms linear; }
            .progress-circle-inner { position: absolute; inset: 8px; border-radius: 50%; background: #fff; }
            .card-icon { position: relative; z-index: 1; width: 36px; height: 36px; object-fit: contain; }
            h4 { margin: 0 0 6px; font-size: 18px; font-weight: 600; }
            p { margin: 0; font-size: 13px; color: #787878; }
          </style>
        </head>
        <body class="response-body">
          <div class="button-show">
            <button style="background-color: green" type="button" onclick="sendStatus('success')">if Successful Payment</button>
            <button style="background-color: red" type="button" onclick="sendStatus('failure')">if unsuccessful Payment</button>
            <button style="background-color: orange" type="button" onclick="sendStatus('awaited')">if awaited Payment</button>
            <button style="background-color: red" type="button" onclick="sendStatus('decline')">if Declined Payment</button>
            <button style="background-color: blue" type="button" onclick="sendStatus('retry')">Retry</button>
          </div>
          <div class="payment-banks-popup-container">
            <div class="payment-banks-popup">
              <div class="response-popup-header">
                <div class="brand-section">
                  <div class="brand-logo">
                    <img src="/checkout/images/make-my-trip-logo.png" alt="Merchant logo" />
                    <span>ESC</span>
                  </div>
                  <div class="brand-name paymenttext-color"><span>${merchantName}</span></div>
                </div>
                <div class="response-paying">
                  <span class="pay-heading">Paying</span>
                  <span>${amountText}</span>
                </div>
              </div>
              <div class="bank-loader-page">
                <div class="payment-details-data">
                  <div class="progress-icons">
                    <div class="progress-circle" id="progressCircle" style="--progress: 0deg"></div>
                    <img src="/checkout/svg/cards/credit-card.svg" alt="" class="card-icon" />
                    <div class="progress-circle-inner"></div>
                  </div>
                  <h4>Redirecting to Bank Page</h4>
                  <p>Please wait while we process your request</p>
                </div>
              </div>
            </div>
          </div>
          <script>
            const progressCircle = document.getElementById('progressCircle');
            const paymentBankPopup = document.querySelector('.payment-banks-popup-container');
            const actionScreen = document.querySelector('.button-show');
            let progress = 0;

            function updateProgress() {
              progress += 1;
              if (progress <= 100) {
                progressCircle.style.setProperty('--progress', ((progress / 100) * 360) + 'deg');
                if (progress === 100) {
                  actionScreen.style.display = 'block';
                  paymentBankPopup.style.display = 'none';
                  return;
                }
                setTimeout(updateProgress, 30);
              }
            }

            function sendStatus(status) {
              try { window.opener && window.opener.localStorage.setItem('card-payment-status', status); } catch (error) {}
              window.opener?.postMessage({ type: 'card-payment-status', status }, window.location.origin);
              window.close();
            }

            updateProgress();
          </script>
        </body>
      </html>
    `);
    externalWindow.document.close();
  };

  useEffect(() => {
    const handleCardWindowMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== 'card-payment-status') return;
      handleExternalPaymentStatus(event.data.status);
    };

    window.addEventListener('message', handleCardWindowMessage);
    return () => window.removeEventListener('message', handleCardWindowMessage);
  }, []);

  useEffect(() => {
    if (cardFlowStep !== 'confirming' && cardFlowStep !== 'status-loader') {
      return undefined;
    }

    const normalizeStatus = (status) => {
      if (status === 'failed' || status === 'fail') return 'failure';
      if (status === 'declined') return 'decline';
      return status;
    };

    const intervalId = window.setInterval(() => {
      const storedStatus = window.localStorage.getItem('card-payment-status');
      if (!storedStatus) return;

      window.localStorage.removeItem('card-payment-status');
      handleExternalPaymentStatus(normalizeStatus(storedStatus));
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [cardFlowStep]);

  useEffect(() => {
    if (!showOTP) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setCardOtpStage('entry');
    }, 1200);

    return () => window.clearTimeout(timerId);
  }, [showOTP]);

  useEffect(() => {
    const terminalStatuses = ['success', 'failure', 'awaited', 'decline'];

    if (!terminalStatuses.includes(responseStatus)) {
      document.body.classList.remove('wallet-result-active');
      return;
    }

    document.body.classList.add('wallet-result-active');

    return () => {
      document.body.classList.remove('wallet-result-active');
    };
  }, [responseStatus]);

  /**
   * Assembles the final dynamic payload to be sent to the backend.
   * Pulls the latest session tracking IDs and parses the card data correctly
   * depending on if it's a Vault (Saved Card) transaction or a New Card transaction.
   * @param {Object} sessionOverride - Optional override for the session state.
   * @returns {Object} The complete payload object for the updateTransaction API.
   */
  const buildCardBankPayload = (sessionOverride) => {
    const latestSessionData = sessionOverride || store.getState().sessionData || sessionData || {};
    const latestTrackingId = getCardTrackingId(latestSessionData);
    const cardDigits = cardNumber.replace(/\D/g, '');
    const cardBinNumber = getCardBinNumber(cardDigits);

    if (isVaultEnabled && selectedSavedCard && !isAddNewCardMode) {
      return buildUpdateTransactionPayload({
        sessionData: latestSessionData,
        trackingId: latestTrackingId,
        cardBinNumber,
        cardName: selectedSavedCardConfig?.cardType || cardTypeDetails?.cardName || cardApiBrand,
        issuingBank: selectedSavedCardConfig?.bankName,
        cardHolderName: name.trim(),
        saveCard: isVaultEnabled ? saveCard : undefined,
        isSiEligible: Boolean(siScenario && isSiMidAvailable !== false && siScenario.type !== 'VAULT'),
        emiPlanId,
      });
    }

    const { expiryMonth, expiryYear } = splitExpiry(expiry);

    return buildUpdateTransactionPayload({
      sessionData: latestSessionData,
      trackingId: latestTrackingId,
      cardBinNumber,
      cardNumber: cardDigits,
      cvvNumber: cvv,
      expiryMonth,
      expiryYear,
      cardName: cardTypeDetails?.cardName || cardApiBrand,
      issuingBank: cardTypeDetails?.issuingBank,
      cardHolderName: name.trim(),
      saveCard,
      isSiEligible: isSiMidAvailable === true,
    });
  };

  /**
   * Finalizes the state before handing off the payload to the updateTransaction API.
   * Clears any previous redirect/bank page state.
   */
  const submitUpdateTransaction = () => {
    setRedirectUrl('');
    setBankPageHtml('');
    setCardFlowStep('confirming');
    mutation.mutate(buildCardBankPayload());
  };

  /**
   * Intercepts the final form submission for the payment button.
   * Executes validation gates, halts if errors exist, and triggers the updateTransaction flow.
   * @param {Event} e - The form submission event.
   */
  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const latestTrackingId = getCardTrackingId(store.getState().sessionData || sessionData || {});
    if (!latestTrackingId) {
      setError('Missing tracking id');
      return;
    }

    if (isVaultEnabled && selectedSavedCard && !isAddNewCardMode) {
      if (selectedSavedCardConfig?.isInternational && !isValidInternationalCvv(cvv)) {
        setShowInternationalModal(true);
        return;
      }
      if (!validateSavedCard()) return;
      submitUpdateTransaction();
      return;
    }

    if (!validateNewCard()) return;
    if (fieldErrors.cardNumber) return;
    if (cardBinMutation.isPending || cardTypeMutation.isPending) {
      setError('Please wait while we validate your card');
      return;
    }

    const currentState = store.getState();
    if (currentState.appliedOffer && currentState.activeCardDetails) {
      if (!isOfferValidForCard(currentState.activeCardDetails, currentState.appliedOffer)) {
        openModal(MODAL_TYPES.OFFER_NOT_APPLICABLE);
        return;
      }
    }

    submitUpdateTransaction();
  };

  const responseOrder = sessionConfig.order || {};
  const responseDetails = {
    amount: responseOrder.amount || '11,995.00',
    orderId: responseOrder.orderId || 'MMTpay_IIgq8hVeek12785',
    reference: responseOrder.referenceId || 'CCAV56987120340',
    date: responseOrder.date || '25.02.2019 17.09',
    merchant: 'www.seasonsindia.com',
  };

  const retrySameCardOption = () => {
    setPaymentResult('');
    setResponseStatus('processing');
    setCardFlowStep('confirming');
    openExternalCardWindow();
  };

  useCardPaymentResponse({
    paymentResult,
    responseStatus,
    sessionConfig,
    responseDetails,
    closePaymentResult,
    retrySameCardOption,
  });

  const selectedCardForOtp = selectedSavedCardConfig || dynamicSavedCards[0] || {};
  const otpCardBankIcon = selectedCardForOtp.bankIcon || getBankIconByBankName(cardTypeDetails?.issuingBank);
  const otpCardBankName = selectedCardForOtp.bankName || cardTypeDetails?.issuingBank || 'HDFC BANK';
  const otpCardType = (selectedCardForOtp.cardType || cardTypeDetails?.cardName || cardApiBrand || 'VISA')
    .replace(/-card-l$/i, '')
    .replace(/-/g, ' ')
    .toUpperCase();
  const otpCardLast4 =
    selectedCardForOtp.last4 || cardNumber.replace(/\D/g, '').slice(-4).padStart(4, 'X');

  /**
   * Simulates resending an inline OTP by clearing the current input and
   * toggling the UI loader state for 1.2 seconds.
   */
  const resendCardOtp = () => {
    setOtp('');
    setError('');
    clearFieldError('otp');
    setCardOtpStage('sending');
    window.setTimeout(() => {
      setCardOtpStage('entry');
    }, 1200);
  };

  const { availableOffers, availableCoupons } = useOffers();
  const hasOffers = (availableOffers && availableOffers.length > 0) || (availableCoupons && availableCoupons.length > 0);

  return {
    appliedOffer: store.getState().appliedOffer,
    hasOffers,
    isAddNewCardMode,
    sessionConfig,
    dynamicSavedCards,
    sessionData,
    isOfferApplied,
    setShowOfferRemoveModal,
    setShowCouponModal,
    cardNumber,
    handleCardNumberChange,
    focusedField,
    setFocusedField,
    fieldErrors,
    getDisplayCardType,
    expiry,
    setExpiry,
    formatExpiry,
    clearFieldError,
    setError,
    cvv,
    setCvv,
    isAmexCard,
    name,
    setName,
    isVaultEnabled,
    saveCard,
    setSaveCard,
    hasEmiPlans,
    emiPlanId,
    emiPlanMutationPending: emiPlanMutation.isPending,
    setShowAddNewCardForm,
    setSelectedSavedCard,
    error,
    expiryRef,
    cvvRef,
    nameRef,
    selectedSavedCard,
    setFieldErrors,
    setShowInternationalModal,
    setCardNumber,
    redirectUrl,
    mutationPending: mutation.isPending,
    cardBinMutationPending: cardBinMutation.isPending,
    cardTypeMutationPending: cardTypeMutation.isPending,
    cardTypeDetails,
    cardApiBrand,
    deleteCardMutationPending: deleteCardMutation.isPending,
    handleDeleteCard,
    handleSubmit,
    formattedAmount,
    showOTP,
    cardOtpStage,
    otpCardBankIcon,
    otpCardBankName,
    otpCardType,
    otpCardLast4,
    otp,
    setOtp,
    startCardBankFlow,
    resendCardOtp,
    otpMutation,
    validateOtp,
    cardFlowStep,
    bankPageHtml,
    showInternationalModal,
    selectedCurrency,
    setSelectedCurrency,
    validateInternationalSavedCard,
    showCouponModal,
    couponCode,
    setCouponCode,
    setIsOfferApplied,
    setShowAppliedOfferSuccessModal,
    activeTab,
    setActiveTab,
    expandedOffer,
    setExpandedOffer,
    showOfferRemoveModal,
    expandedRemoveOffer,
    setExpandedRemoveOffer,
    showAppliedOfferSuccessModal,
    isCvvlessEligible,
    siScenario,
    siMidError,
    handleBlurValidation,
    handleExpiryChange,
    ddcArtifact,
    challengeArtifact,
  };
}

import { createContext, useContext, useMemo } from 'react';
import { create } from 'zustand';

const isPresent = (value) => value !== undefined && value !== null && value !== '';

const getLatestTrackingValue = (currentValue, nextValue) => {
  if (!isPresent(currentValue)) return nextValue;
  if (!isPresent(nextValue)) return currentValue;

  try {
    const currentNumber = BigInt(String(currentValue));
    const nextNumber = BigInt(String(nextValue));
    return nextNumber >= currentNumber ? nextValue : currentValue;
  } catch {
    return nextValue;
  }
};

const mergeTrackingFields = (current, next) => {
  const currentSession = current || {};
  const nextSession = next || {};
  const currentTrackingId = currentSession.trackingId ?? currentSession.tracking_id;
  const nextTrackingId = nextSession.trackingId ?? nextSession.tracking_id;
  const trackingId = getLatestTrackingValue(currentTrackingId, nextTrackingId);

  return isPresent(trackingId)
    ? {
        trackingId,
        tracking_id: trackingId,
      }
    : {};
};

const createCheckoutStore = (sessionId) =>
  create((set) => ({
    sessionId,
    // Core state as per spec
    session: null,
    user: null,
    currentStep: 'CONTACT',
    uiConfig: {},
    pricing: {},
    payment: { status: null, method: null },
    offers: [],
    appliedOffer: null,
    language: 'en',
    timer: { expiresAt: null, remaining: null },
    modal: { type: null, props: {} },
    zipCache: {},
    invalidZipCache: {},

    sessionData: null,
    selectedPaymentMethod: null,
    activeCardDetails: null,
    error: null,
    isExpired: false,

    // Actions
    setSessionId: (id) => set({ sessionId: id }),
    setSessionData: (data) =>
      set((state) => {
        // Some endpoints return partial session updates (e.g. contact/otp).
        // Merge them so we don't lose fields like order_id/booking_id/merchant.
        const merged = {
          ...(state.sessionData || {}),
          ...(data || {}),
          ...mergeTrackingFields(state.sessionData, data),
        };

        if (typeof window !== 'undefined') {
          window.__CHECKOUT_SESSION_DATA__ = merged;
        }

        // Ensure settingEditPopulatedData sticks if it was 'N'
        if (state.sessionData?.settingEditPopulatedData === 'N') {
          merged.settingEditPopulatedData = 'N';
        }
        const nextExpiresAt = state.timer.expiresAt ?? null;
        const nextStep = data?.state || state.currentStep || 'CONTACT';
        return {
          sessionData: merged,
          session: merged,
          currentStep: nextStep,
          uiConfig: merged?.uiConfig || state.uiConfig || {},
          pricing: merged?.pricing || state.pricing || {},
          payment: { ...state.payment, ...(merged?.payment || {}) },
          offers: merged?.offers ?? state.offers ?? [],
          // Keep the original countdown once it starts so later partial API
          // updates do not unexpectedly reset the merchant timer.
          timer: { ...state.timer, expiresAt: nextExpiresAt },
          language: (merged?.language || state.language || 'en').toLowerCase(),
          error: null,
        };
      }),
    setCurrentStep: (step) => set({ currentStep: step }),
    setSelectedPaymentMethod: (method) => set((state) => {
      const isOfferValid = !state.appliedOffer || (state.appliedOffer.paymentMethod && state.appliedOffer.paymentMethod === method);
      return { 
        selectedPaymentMethod: method, 
        payment: { ...state.payment, method },
        // Remove offer if it's no longer valid for the selected payment method
        appliedOffer: isOfferValid ? state.appliedOffer : null,
        pricing: isOfferValid ? state.pricing : { ...state.pricing, couponDiscount: 0 }
      };
    }),
    applyOffer: (offer) => set((state) => {
      // If the API doesn't provide a specific discount amount in the offer object, mock a standard discount
      const discountAmount = offer.discountAmount || 50;
      return { 
        appliedOffer: offer,
        pricing: { ...state.pricing, couponDiscount: discountAmount }
      };
    }),
    removeOffer: () => set((state) => ({ 
      appliedOffer: null,
      pricing: { ...state.pricing, couponDiscount: 0 }
    })),
    openModal: (type, props = {}) => set({ modal: { type, props } }),
    closeModal: () => set({ modal: { type: null, props: {} } }),
    // Error handling
    setError: (error) => set({ error }),
    setActiveCardDetails: (details) => set({ activeCardDetails: details }),
    setZipCache: (zip, data) => set((state) => ({ zipCache: { ...state.zipCache, [zip]: data } })),
    setInvalidZipCache: (zip, isInvalid) => set((state) => ({ invalidZipCache: { ...state.invalidZipCache, [zip]: isInvalid } })),
    clearError: () => set({ error: null }),
    setPaymentError: (error) => set((state) => ({
      error,
      payment: { ...state.payment, status: 'FAILURE' }
    })),
    setSessionExpired: () => set({
      isExpired: true,
      error: { type: 'SESSION_EXPIRED', code: 'SESSION_EXPIRED', message: 'Session has expired. Please restart the checkout process.' }
    }),
    updateSession: (newData) => set((state) => {
      const trackingFields = mergeTrackingFields(state.sessionData, newData);
      
      const mergedSessionData = { ...state.sessionData, ...newData, ...trackingFields };
      if (state.sessionData?.settingEditPopulatedData === 'N') {
        mergedSessionData.settingEditPopulatedData = 'N';
      }

      return {
        session: { ...state.session, ...newData, ...trackingFields },
        sessionData: mergedSessionData
      };
    }),
    updatePricing: (pricing) => set({ pricing }),
    setLanguage: (language) => set({ language: String(language).toLowerCase() }),
    setTimer: (timer) => set({ timer }),
    reset: () =>
      set({
        session: null,
        user: null,
        currentStep: 'CONTACT',
        uiConfig: {},
        pricing: {},
        payment: { status: null, method: null },
        offers: [],
        appliedOffer: null,
        language: 'en',
        timer: { expiresAt: null, remaining: null },
        modal: { type: null, props: {} },
        zipCache: {},
        invalidZipCache: {},
        sessionData: null,
        selectedPaymentMethod: null,
        activeCardDetails: null,
        error: null,
      }),
  }));

const CheckoutContext = createContext(null);

export const CheckoutProvider = ({ sessionId, children }) => {
  const store = useMemo(() => createCheckoutStore(sessionId), [sessionId]);
  return (
    <CheckoutContext.Provider value={store}>{children}</CheckoutContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCheckoutStore = () => {
  const store = useContext(CheckoutContext);
  if (!store) {
    throw new Error('useCheckoutStore must be used inside CheckoutProvider');
  }
  return store;
};

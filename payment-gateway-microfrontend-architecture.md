# Payment Gateway Microfrontend Architecture

## 1. Introduction

This document defines the proposed microfrontend architecture for the payment gateway checkout system built with **React**, **Vite**, **Zustand**, **React Query**, and **Module Federation**.

The existing project already has a strong modular structure:
- a session-driven checkout lifecycle
- step-based flow management
- payment-method-specific components
- shared components such as header, summary, loader, and modal
- centralized state through Zustand

Because of that, the project is already well-positioned for a microfrontend migration.

The target architecture keeps the **checkout journey unified in one host application** and splits **payment-method-specific experiences into independent remote applications**.

---

## 2. Architecture Goals

### 2.1 Primary Goals
- Split payment methods into independent deployable applications.
- Keep the checkout journey consistent for users and merchants.
- Prevent one payment method failure from breaking the whole checkout UI.
- Allow teams to build and deploy payment methods independently.
- Reduce host bundle size by loading payment applications only when needed.

### 2.2 Secondary Goals
- Reuse the current React + Zustand architecture instead of rewriting the whole project.
- Keep all system-level UX controls centralized.
- Define a clean communication contract between host and remotes.
- Make future payment methods easier to add.

---

## 3. Core Architecture Principle

> The shell app controls the checkout journey.
> Payment remotes behave like plug-in applications.

That means:
- **Host / Shell** owns the flow, shared state, summary, modals, and routing.
- **Remote apps** own only the payment-method-specific UI and local payment state.

---

## 4. High-Level Architecture Diagram

```text
┌──────────────────────┐
│    Merchant Site     │
│----------------------│
│ User clicks Pay Now  │
│ Sends token/request  │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────────────┐
│        Backend / BFF         │
│------------------------------│
│ - Validate merchant request  │
│ - Create payment session     │
│ - Return session_id          │
│ - Return payment methods     │
│ - Return service status      │
│ - Orchestrate provider APIs  │
└──────────┬───────────────────┘
           │
           ▼
┌────────────────────────────────────────┐
│         Shell App (Host App)           │
│----------------------------------------│
│ - Session Initialization               │
│ - Contact / OTP / Billing / Shipping   │
│ - Order Summary                        │
│ - Payment Selection                    │
│ - Global Zustand Stores                │
│ - Global Modals                        │
│ - Result Page                          │
│ - Remote Loader                        │
└──────────┬─────────────────────────────┘
           │
           ▼
┌────────────────────────────────────────┐
│      Payment Microfrontends            │
│----------------------------------------│
│  UPI  |  Card  |  Netbanking | Wallet  │
│----------------------------------------│
│ Loaded dynamically only when needed    │
└───────┬───────────┬────────────┬───────┘
        │           │            │
        ▼           ▼            ▼
   ┌────────┐   ┌────────┐   ┌────────────┐
   │  UPI   │   │  Card  │   │ Netbanking │
   │ Remote │   │ Remote │   │   Remote   │
   └────┬───┘   └────┬───┘   └──────┬─────┘
        │            │              │
        └────────────┴──────┬───────┘
                             ▼
                 ┌──────────────────────┐
                 │ Payment Providers    │
                 │ UPI / Bank / Gateway │
                 └──────────────────────┘
```

---

## 5. Host vs Remote Responsibility Matrix

### 5.1 Host Responsibilities
The host application is the source of truth for the overall checkout journey.

It owns:
- session bootstrapping
- step flow and step transitions
- merchant and order information
- customer contact information
- billing and shipping state
- selected payment method
- available payment methods and service status
- global modals
- global loader and error states
- result page and post-payment flow
- remote loading and fallback rendering

### 5.2 Remote Responsibilities
Each remote payment application owns only payment-method-specific behavior.

It owns:
- local payment form UI
- local validation rules
- local loading state
- payment-method-specific API submission
- payment-method-specific helper UI
- returning success, failure, or cancel events to the host

### 5.3 Why This Split Matters
This keeps the architecture simple:
- the host remains the brain
- each remote remains a feature plugin
- state does not become fragmented across multiple apps

---

## 6. State Management Strategy

### 6.1 Recommended Rule
> Global checkout state stays in the host.
> Local payment form state stays in the remote.

### 6.2 Host-Owned State
Keep these in host Zustand stores:
- sessionId
- merchant information
- customer information
- amount and currency
- order summary
- selected step
- selected payment method
- available methods
- payment status
- modal state
- result state

### 6.3 Remote-Owned State
Keep these in remote local stores or component state:
- card number input
- expiry input
- CVV input
- VPA input
- selected bank
- selected wallet
- local validation errors
- local submit button loading state

### 6.4 Recommended Communication Pattern
- Host passes data into remote through props.
- Remote returns events through callbacks.
- Host updates the global state.

---

## 7. Overall Repository Structure

```text
payment-gateway-mfe/
│
├── apps/
│   ├── shell-app/
│   ├── payment-upi/
│   ├── payment-card/
│   ├── payment-netbanking/
│   ├── payment-wallet/
│   ├── payment-emi/
│   ├── payment-paylater/
│   └── payment-enach/
│
├── packages/
│   ├── shared-ui/
│   ├── shared-utils/
│   ├── shared-types/
│   └── shared-config/
│
├── docs/
│   └── architecture/
│       └── payment-gateway-microfrontend-architecture.md
│
├── scripts/
│   ├── start-all.sh
│   ├── build-all.sh
│   └── clean.sh
│
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

---

## 8. Detailed Shell App Structure

```text
apps/
  shell-app/
    public/
      favicon.ico
      index.html
      manifest.json

    src/
      app/
        main.jsx
        App.jsx
        bootstrap.jsx
        AppProviders.jsx

      assets/
        icons/
        images/
        fonts/
        svg/

      styles/
        main.scss
        _variables.scss
        _mixins.scss
        _reset.scss
        _theme.scss
        _typography.scss
        _animations.scss

      config/
        env.js
        appConfig.js
        paymentConfig.js
        federationConfig.js
        featureFlags.js
        routeConfig.js

      api/
        client.js
        sessionApi.js
        contactApi.js
        otpApi.js
        billingApi.js
        shippingApi.js
        paymentMethodsApi.js
        resultApi.js

      store/
        checkoutStore.js
        sessionStore.js
        stepStore.js
        paymentSelectionStore.js
        modalStore.js
        resultStore.js

      hooks/
        useCheckoutInit.js
        useSession.js
        useContactSubmit.js
        useOtpVerify.js
        useBillingSubmit.js
        useShippingSubmit.js
        usePaymentMethods.js
        useRemoteLoader.js
        useResultPolling.js
        useLabels.js

      router/
        StepRouter.jsx
        ProtectedStepRoute.jsx
        stepResolver.js

      layout/
        CheckoutLayout.jsx
        CheckoutMain.jsx
        CheckoutSidebar.jsx
        MobileFooterBar.jsx
        DesktopSummaryPanel.jsx

      steps/
        Contact/
          Contact.jsx
          ContactForm.jsx
          contact.schema.js
          contact.utils.js
          contact.scss

        OTP/
          OTP.jsx
          OTPInput.jsx
          otp.utils.js
          otp.scss

        Billing/
          Billing.jsx
          BillingForm.jsx
          billing.schema.js
          billing.utils.js
          billing.scss

        Shipping/
          Shipping.jsx
          ShippingForm.jsx
          shipping.schema.js
          shipping.utils.js
          shipping.scss

        PaymentSelection/
          PaymentSelection.jsx
          PaymentMethodsList.jsx
          PaymentMethodTabs.jsx
          PaymentMethodItem.jsx
          PaymentRemoteRenderer.jsx
          payment-selection.utils.js
          payment-selection.scss

        Result/
          Result.jsx
          ResultSummary.jsx
          ResultActions.jsx
          result.utils.js
          result.scss

      components/
        common/
          Button/
            Button.jsx
            button.scss
          Input/
            Input.jsx
            input.scss
          Select/
            Select.jsx
            select.scss
          Radio/
            Radio.jsx
            radio.scss
          Checkbox/
            Checkbox.jsx
            checkbox.scss
          Loader/
            Loader.jsx
            loader.scss
          ErrorBanner/
            ErrorBanner.jsx
            error-banner.scss
          EmptyState/
            EmptyState.jsx
          Skeleton/
            Skeleton.jsx
          Badge/
            Badge.jsx
          Tooltip/
            Tooltip.jsx

        checkout/
          CheckoutHeader/
            CheckoutHeader.jsx
            checkout-header.scss
          CheckoutSummary/
            CheckoutSummary.jsx
            checkout-summary.scss
          FooterAmount/
            FooterAmount.jsx
            footer-amount.scss
          OffersPanel/
            OffersPanel.jsx
            offers-panel.scss
          StepWrapper/
            StepWrapper.jsx
            step-wrapper.scss
          MerchantInfo/
            MerchantInfo.jsx
          SupportInfo/
            SupportInfo.jsx

      modals/
        ModalRoot.jsx
        modalRegistry.js
        modalTypes.js
        PaymentCancellationModal.jsx
        SessionTimeoutModal.jsx
        GenericErrorModal.jsx
        RetryPaymentModal.jsx
        OrderSummaryModal.jsx
        InfoModal.jsx
        modals.scss

      mfe/
        federation/
          remotes.js
          remoteLoader.js
          remoteContracts.js
          RemoteErrorBoundary.jsx
          RemoteFallback.jsx
          remoteUtils.js

        adapters/
          upiAdapter.js
          cardAdapter.js
          netbankingAdapter.js
          walletAdapter.js
          emiAdapter.js
          paylaterAdapter.js
          enachAdapter.js

      services/
        analyticsService.js
        monitoringService.js
        featureFlagService.js
        loggerService.js

      utils/
        constants.js
        currency.js
        amount.js
        logger.js
        storage.js
        errorMapper.js
        paymentMethodMapper.js
        sessionConfigHelpers.js
        responseMappers.js

      types/
        checkout.types.js
        payment.types.js
        modal.types.js
        remote.types.js

      tests/
        unit/
        integration/
        e2e/

    .env
    .env.development
    .env.production
    vite.config.js
    package.json
    README.md
```

---

## 9. Detailed Remote App Structure

Each remote follows the same design pattern. Below is the detailed example for **UPI**.

```text
apps/
  payment-upi/
    public/
      index.html

    src/
      app/
        main.jsx
        App.jsx
        bootstrap.jsx

      styles/
        main.scss
        upi.scss
        upi-form.scss
        upi-qr.scss

      config/
        env.js
        upiConfig.js
        routeConfig.js

      api/
        upiApi.js
        upiStatusApi.js
        upiIntentApi.js

      store/
        upiLocalStore.js

      hooks/
        useUPIPayment.js
        useUPIValidation.js
        useUPIIntentApps.js
        useUPIStatusPolling.js

      components/
        UPIContainer.jsx
        UPIForm.jsx
        UPIVPAInput.jsx
        UPIIntentList.jsx
        UPIQRCode.jsx
        UPISavedHandles.jsx
        UPIActionFooter.jsx
        UPIErrorState.jsx
        UPILoader.jsx

      validators/
        vpaValidator.js

      utils/
        formatVPA.js
        mapUPIResponse.js
        upiConstants.js
        upiErrorMapper.js

      contracts/
        exposedProps.js
        remoteEvents.js

      tests/
        unit/
        integration/

    .env
    vite.config.js
    package.json
    README.md
```

---

## 10. Remote Structures by Payment Type

### 10.1 Card Remote

```text
apps/payment-card/src/
  app/
  api/
    cardApi.js
    cardBinApi.js
  store/
    cardLocalStore.js
  hooks/
    useCardPayment.js
    useCardValidation.js
    useBinLookup.js
  components/
    CardContainer.jsx
    CardForm.jsx
    CardNumberInput.jsx
    CardExpiryInput.jsx
    CardCVVInput.jsx
    SavedCards.jsx
    CardOffers.jsx
    CardErrorState.jsx
  utils/
    cardUtils.js
    cardErrorMapper.js
  contracts/
    exposedProps.js
```

### 10.2 Netbanking Remote

```text
apps/payment-netbanking/src/
  app/
  api/
    netbankingApi.js
  store/
    netbankingLocalStore.js
  hooks/
    useNetbankingPayment.js
    useBankSearch.js
  components/
    NetbankingContainer.jsx
    PopularBanks.jsx
    BankSearch.jsx
    BankList.jsx
    BankRedirectNotice.jsx
  utils/
    bankUtils.js
  contracts/
    exposedProps.js
```

### 10.3 Wallet Remote

```text
apps/payment-wallet/src/
  app/
  api/
    walletApi.js
  store/
    walletLocalStore.js
  hooks/
    useWalletPayment.js
  components/
    WalletContainer.jsx
    WalletList.jsx
    WalletOffers.jsx
    WalletRedirectNotice.jsx
  utils/
    walletUtils.js
  contracts/
    exposedProps.js
```

### 10.4 EMI Remote

```text
apps/payment-emi/src/
  app/
  api/
    emiApi.js
    emiPlanApi.js
  store/
    emiLocalStore.js
  hooks/
    useEMIPayment.js
    useEMIPlans.js
  components/
    EMIContainer.jsx
    EMIPlanList.jsx
    EMITenureSelector.jsx
    EMIBankSelector.jsx
    EMIBreakup.jsx
  utils/
    emiUtils.js
  contracts/
    exposedProps.js
```

### 10.5 PayLater Remote

```text
apps/payment-paylater/src/
  app/
  api/
  store/
  hooks/
  components/
    PayLaterContainer.jsx
    PayLaterProviders.jsx
    PayLaterTerms.jsx
```

### 10.6 ENach Remote

```text
apps/payment-enach/src/
  app/
  api/
  store/
  hooks/
  components/
    ENachContainer.jsx
    MandateOptions.jsx
    MandateSummary.jsx
```

---

## 11. Shared Packages Structure

Shared packages are for reusable code, not for shared live runtime state.

```text
packages/
  shared-ui/
    src/
      components/
        Button/
        Input/
        Select/
        Radio/
        Checkbox/
        Loader/
        ModalShell/
        Tabs/
        Badge/
      styles/
        tokens.scss
        theme.scss
      index.js
    package.json

  shared-utils/
    src/
      currency.js
      amount.js
      validators.js
      errorMapper.js
      logger.js
      storage.js
      index.js
    package.json

  shared-types/
    src/
      checkout.types.js
      payment.types.js
      modal.types.js
      api.types.js
      remote.types.js
      index.js
    package.json

  shared-config/
    src/
      constants.js
      paymentMethodCodes.js
      modalTypes.js
      eventNames.js
      featureFlags.js
      index.js
    package.json
```

---

## 12. Host Zustand Store Design

The host keeps the global checkout state.

### 12.1 Store File Structure

```text
apps/shell-app/src/store/
  checkoutStore.js
  sessionStore.js
  stepStore.js
  paymentSelectionStore.js
  modalStore.js
  resultStore.js
```

### 12.2 `checkoutStore.js`
Owns shared business data.

```js
import { create } from 'zustand';

export const useCheckoutStore = create((set) => ({
  sessionId: '',
  orderId: '',
  amount: 0,
  currency: 'INR',
  merchantInfo: null,
  customer: {
    name: '',
    email: '',
    phone: '',
  },
  billingAddress: null,
  shippingAddress: null,
  paymentStatus: 'IDLE',

  setCheckoutData: (payload) => set((state) => ({
    ...state,
    ...payload,
  })),

  setCustomer: (customer) => set({ customer }),
  setBillingAddress: (billingAddress) => set({ billingAddress }),
  setShippingAddress: (shippingAddress) => set({ shippingAddress }),
  setPaymentStatus: (paymentStatus) => set({ paymentStatus }),
  resetCheckout: () => set({
    sessionId: '',
    orderId: '',
    amount: 0,
    currency: 'INR',
    merchantInfo: null,
    customer: { name: '', email: '', phone: '' },
    billingAddress: null,
    shippingAddress: null,
    paymentStatus: 'IDLE',
  }),
}));
```

### 12.3 `stepStore.js`
Owns step navigation.

```js
import { create } from 'zustand';

export const useStepStore = create((set) => ({
  currentStep: 'CONTACT',
  visitedSteps: ['CONTACT'],

  setCurrentStep: (currentStep) =>
    set((state) => ({
      currentStep,
      visitedSteps: state.visitedSteps.includes(currentStep)
        ? state.visitedSteps
        : [...state.visitedSteps, currentStep],
    })),

  goToStep: (currentStep) => set({ currentStep }),
  resetSteps: () => set({ currentStep: 'CONTACT', visitedSteps: ['CONTACT'] }),
}));
```

### 12.4 `paymentSelectionStore.js`
Owns method selection and availability.

```js
import { create } from 'zustand';

export const usePaymentSelectionStore = create((set) => ({
  selectedMethod: null,
  availableMethods: [],
  disabledMethods: [],

  setSelectedMethod: (selectedMethod) => set({ selectedMethod }),
  setAvailableMethods: (availableMethods) => set({ availableMethods }),
  setDisabledMethods: (disabledMethods) => set({ disabledMethods }),
}));
```

### 12.5 `modalStore.js`
Owns all common modal state.

```js
import { create } from 'zustand';

export const useModalStore = create((set) => ({
  isOpen: false,
  modalType: null,
  modalProps: {},

  openModal: (modalType, modalProps = {}) =>
    set({ isOpen: true, modalType, modalProps }),

  closeModal: () =>
    set({ isOpen: false, modalType: null, modalProps: {} }),
}));
```

### 12.6 `resultStore.js`
Owns transaction result state.

```js
import { create } from 'zustand';

export const useResultStore = create((set) => ({
  transactionId: '',
  resultStatus: 'PENDING',
  resultMessage: '',

  setResult: (payload) => set((state) => ({
    ...state,
    ...payload,
  })),

  resetResult: () => set({
    transactionId: '',
    resultStatus: 'PENDING',
    resultMessage: '',
  }),
}));
```

---

## 13. Remote Zustand Store Design

Each remote may use its own local Zustand store if the UI is complex enough.

### Example: `payment-upi/src/store/upiLocalStore.js`

```js
import { create } from 'zustand';

export const useUPILocalStore = create((set) => ({
  vpa: '',
  selectedIntentApp: null,
  loading: false,
  validationError: '',

  setVpa: (vpa) => set({ vpa }),
  setSelectedIntentApp: (selectedIntentApp) => set({ selectedIntentApp }),
  setLoading: (loading) => set({ loading }),
  setValidationError: (validationError) => set({ validationError }),
  resetUPIState: () => set({
    vpa: '',
    selectedIntentApp: null,
    loading: false,
    validationError: '',
  }),
}));
```

This store should never become the source of truth for global checkout data.

---

## 14. Modal Architecture

### 14.1 Rule
All **common/system-level modals** live in the host.

### 14.2 Host Modal Structure

```text
apps/shell-app/src/modals/
  ModalRoot.jsx
  modalRegistry.js
  modalTypes.js
  PaymentCancellationModal.jsx
  SessionTimeoutModal.jsx
  GenericErrorModal.jsx
  RetryPaymentModal.jsx
  OrderSummaryModal.jsx
  InfoModal.jsx
```

### 14.3 `modalTypes.js`

```js
export const MODAL_TYPES = {
  PAYMENT_CANCELLATION: 'PAYMENT_CANCELLATION',
  SESSION_TIMEOUT: 'SESSION_TIMEOUT',
  GENERIC_ERROR: 'GENERIC_ERROR',
  RETRY_PAYMENT: 'RETRY_PAYMENT',
  ORDER_SUMMARY: 'ORDER_SUMMARY',
  INFO: 'INFO',
};
```

### 14.4 `modalRegistry.js`

```js
import { MODAL_TYPES } from './modalTypes';
import PaymentCancellationModal from './PaymentCancellationModal';
import SessionTimeoutModal from './SessionTimeoutModal';
import GenericErrorModal from './GenericErrorModal';
import RetryPaymentModal from './RetryPaymentModal';
import OrderSummaryModal from './OrderSummaryModal';
import InfoModal from './InfoModal';

export const modalRegistry = {
  [MODAL_TYPES.PAYMENT_CANCELLATION]: PaymentCancellationModal,
  [MODAL_TYPES.SESSION_TIMEOUT]: SessionTimeoutModal,
  [MODAL_TYPES.GENERIC_ERROR]: GenericErrorModal,
  [MODAL_TYPES.RETRY_PAYMENT]: RetryPaymentModal,
  [MODAL_TYPES.ORDER_SUMMARY]: OrderSummaryModal,
  [MODAL_TYPES.INFO]: InfoModal,
};
```

### 14.5 `ModalRoot.jsx`

```jsx
import { useModalStore } from '../store/modalStore';
import { modalRegistry } from './modalRegistry';

export default function ModalRoot() {
  const { isOpen, modalType, modalProps, closeModal } = useModalStore();

  if (!isOpen || !modalType) return null;

  const ActiveModal = modalRegistry[modalType];
  if (!ActiveModal) return null;

  return <ActiveModal {...modalProps} onClose={closeModal} />;
}
```

### 14.6 How Remotes Use Common Modals
The remote should never render the system modal directly.
It should request the host to open it.

```jsx
function UPIContainer({ openModal, onCancel }) {
  const handleCancelClick = () => {
    openModal('PAYMENT_CANCELLATION', {
      title: 'Cancel payment?',
      message: 'Are you sure you want to cancel this payment?',
      onConfirm: onCancel,
    });
  };

  return <button onClick={handleCancelClick}>Cancel</button>;
}
```

---

## 15. Modal Flow Diagram

```text
┌─────────────────────┐
│  Remote App         │
│---------------------│
│ User clicks cancel  │
└─────────┬───────────┘
          │ requests modal
          ▼
┌─────────────────────┐
│ Host openModal()    │
│---------------------│
│ modalStore updates  │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ ModalRoot           │
│---------------------│
│ Reads modalType     │
│ Renders common UI   │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ User confirms       │
└─────────┬───────────┘
          │ callback
          ▼
┌─────────────────────┐
│ Remote / Host flow  │
│ continues           │
└─────────────────────┘
```

---

## 16. Host-Remote Communication Contract

### 16.1 Recommended Base Contract

```js
export const basePaymentRemoteProps = {
  sessionId: '',
  orderId: '',
  amount: 0,
  currency: 'INR',
  merchantInfo: {},
  customer: {},
  openModal: () => {},
  closeModal: () => {},
  onSuccess: () => {},
  onFailure: () => {},
  onCancel: () => {},
};
```

### 16.2 Example Remote Usage Contract

```jsx
<UPIRemote
  sessionId={sessionId}
  orderId={orderId}
  amount={amount}
  currency={currency}
  merchantInfo={merchantInfo}
  customer={customer}
  openModal={openModal}
  closeModal={closeModal}
  onSuccess={handlePaymentSuccess}
  onFailure={handlePaymentFailure}
  onCancel={handlePaymentCancel}
/>
```

### 16.3 Why This Contract Works
It prevents tight coupling.
The remote gets only what it needs.
The host remains the source of truth.

---

## 17. State Flow Diagram

```text
┌──────────────────────────────┐
│      Host Zustand Stores     │
│------------------------------│
│ session / step / selection   │
│ order / customer / modal     │
└──────────────┬───────────────┘
               │ props
               ▼
┌──────────────────────────────┐
│       Remote Application     │
│------------------------------│
│ local form state             │
│ local validation             │
│ submit payment               │
└──────────────┬───────────────┘
               │ callbacks
               ▼
┌──────────────────────────────┐
│      Host updates state      │
│------------------------------│
│ payment status               │
│ result state                 │
│ next step / result page      │
└──────────────────────────────┘
```

---

## 18. Module Federation Structure

### 18.1 Shell Federation Files

```text
apps/shell-app/src/mfe/federation/
  remotes.js
  remoteLoader.js
  remoteContracts.js
  RemoteErrorBoundary.jsx
  RemoteFallback.jsx
  remoteUtils.js
```

### 18.2 `remotes.js`

```js
export const remotes = {
  UPI: {
    scope: 'upiApp',
    module: './App',
  },
  CARD: {
    scope: 'cardApp',
    module: './App',
  },
  NETBANKING: {
    scope: 'netbankingApp',
    module: './App',
  },
  WALLET: {
    scope: 'walletApp',
    module: './App',
  },
  EMI: {
    scope: 'emiApp',
    module: './App',
  },
  PAYLATER: {
    scope: 'paylaterApp',
    module: './App',
  },
  ENACH: {
    scope: 'enachApp',
    module: './App',
  },
};
```

### 18.3 `remoteLoader.js`

```js
import React from 'react';

export const createRemoteComponent = (loader) => React.lazy(loader);
```

### 18.4 `RemoteFallback.jsx`

```jsx
export default function RemoteFallback({ methodName = 'payment method' }) {
  return (
    <div className="remote-fallback">
      <p>{methodName} is temporarily unavailable.</p>
      <p>Please try another payment method.</p>
    </div>
  );
}
```

### 18.5 `RemoteErrorBoundary.jsx`

```jsx
import React from 'react';
import RemoteFallback from './RemoteFallback';

export default class RemoteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <RemoteFallback methodName={this.props.methodName} />;
    }

    return this.props.children;
  }
}
```

---

## 19. Module Federation Config: Host App

The official Module Federation docs show a Vite plugin for configuring federation in Vite, and the configuration model still uses familiar concepts like `name`, `remotes`, `exposes`, and `shared`. Shared dependencies are used to reuse common libraries and reduce duplicate downloads. citeturn905027search0turn905027search6turn905027search15

### 19.1 `apps/shell-app/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { federation } from '@module-federation/vite';

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'checkoutShell',
      remotes: {
        upiApp: 'http://localhost:3001/remoteEntry.js',
        cardApp: 'http://localhost:3002/remoteEntry.js',
        netbankingApp: 'http://localhost:3003/remoteEntry.js',
        walletApp: 'http://localhost:3004/remoteEntry.js',
        emiApp: 'http://localhost:3005/remoteEntry.js',
        paylaterApp: 'http://localhost:3006/remoteEntry.js',
        enachApp: 'http://localhost:3007/remoteEntry.js',
      },
      shared: {
        react: {
          singleton: true,
          requiredVersion: '^18.0.0',
        },
        'react-dom': {
          singleton: true,
          requiredVersion: '^18.0.0',
        },
        zustand: {
          singleton: true,
          requiredVersion: '^4.0.0',
        },
      },
    }),
  ],
  build: {
    target: 'esnext',
  },
});
```

### 19.2 Host Remote Rendering Example

```jsx
import React, { Suspense } from 'react';
import RemoteErrorBoundary from '../../mfe/federation/RemoteErrorBoundary';
import RemoteFallback from '../../mfe/federation/RemoteFallback';

const UPIApp = React.lazy(() => import('upiApp/App'));

export default function PaymentRemoteRenderer(props) {
  return (
    <RemoteErrorBoundary methodName="UPI">
      <Suspense fallback={<RemoteFallback methodName="UPI" />}>
        <UPIApp {...props} />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
```

---

## 20. Module Federation Config: Remote App

The current Vite Module Federation documentation supports registering the plugin in `vite.config` and configuring remotes or exposed modules there. The configuration overview also keeps `exposes` and `shared` as core concepts across build plugins. citeturn905027search0turn905027search3turn905027search15

### 20.1 `apps/payment-upi/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { federation } from '@module-federation/vite';

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'upiApp',
      filename: 'remoteEntry.js',
      exposes: {
        './App': './src/app/App.jsx',
      },
      shared: {
        react: {
          singleton: true,
          requiredVersion: '^18.0.0',
        },
        'react-dom': {
          singleton: true,
          requiredVersion: '^18.0.0',
        },
      },
    }),
  ],
  build: {
    target: 'esnext',
  },
  server: {
    port: 3001,
  },
});
```

### 20.2 `apps/payment-upi/src/app/App.jsx`

```jsx
export default function UPIApp({
  sessionId,
  amount,
  currency,
  customer,
  openModal,
  onSuccess,
  onFailure,
  onCancel,
}) {
  return (
    <div>
      <h3>UPI Payment</h3>
      <p>Session: {sessionId}</p>
      <p>
        Amount: {amount} {currency}
      </p>

      <button
        onClick={() =>
          openModal('PAYMENT_CANCELLATION', {
            title: 'Cancel payment?',
            onConfirm: onCancel,
          })
        }
      >
        Cancel
      </button>

      <button onClick={() => onSuccess({ status: 'SUCCESS' })}>
        Mock Success
      </button>

      <button onClick={() => onFailure({ status: 'FAILED' })}>
        Mock Failure
      </button>
    </div>
  );
}
```

---

## 21. Alternative Vite Plugin Note

There is also a long-running OriginJS Vite federation plugin that supports Vite and Rollup and uses the familiar `name`, `filename`, `exposes`, `remotes`, and `shared` model. Its README and examples show equivalent concepts for remote exposure and host consumption. citeturn905027search1turn905027search17

If your team already uses that plugin internally, the architecture in this document still applies; only the exact plugin import and a few plugin-specific options change.

---

## 22. Important Runtime Notes

Module Federation is designed for runtime code sharing and dynamic module loading across JavaScript applications. The current docs also note that dependencies can be shared to reduce runtime download size. Official guidance also includes runtime access patterns and retry/error-handling tooling for remote loading. citeturn905027search8turn905027search6turn905027search18turn905027search10

For this payment gateway, that means:
- remotes should always have a loading fallback
- remotes should always have an error fallback
- host should allow switching to another method if a remote fails
- the backend should still decide which methods are available or degraded

---

## 23. Suggested Payment Selection Rendering Flow

```text
PaymentSelection.jsx
    │
    ├── fetch available methods from backend
    │
    ├── render tabs / list of payment methods
    │
    ├── user selects one method
    │
    └── PaymentRemoteRenderer.jsx
            │
            ├── loads remote by method code
            ├── wraps in Suspense
            ├── wraps in ErrorBoundary
            └── passes host-owned props + callbacks
```

---

## 24. Example `PaymentSelection.jsx`

```jsx
import { useCheckoutStore } from '../../store/checkoutStore';
import { usePaymentSelectionStore } from '../../store/paymentSelectionStore';
import { useModalStore } from '../../store/modalStore';
import PaymentRemoteRenderer from './PaymentRemoteRenderer';

export default function PaymentSelection() {
  const { sessionId, orderId, amount, currency, merchantInfo, customer } = useCheckoutStore();
  const { selectedMethod } = usePaymentSelectionStore();
  const { openModal, closeModal } = useModalStore();

  const handlePaymentSuccess = (result) => {
    console.log('Payment success', result);
  };

  const handlePaymentFailure = (error) => {
    console.error('Payment failure', error);
  };

  const handlePaymentCancel = () => {
    console.log('Payment cancelled');
  };

  if (!selectedMethod) return null;

  return (
    <PaymentRemoteRenderer
      method={selectedMethod}
      sessionId={sessionId}
      orderId={orderId}
      amount={amount}
      currency={currency}
      merchantInfo={merchantInfo}
      customer={customer}
      openModal={openModal}
      closeModal={closeModal}
      onSuccess={handlePaymentSuccess}
      onFailure={handlePaymentFailure}
      onCancel={handlePaymentCancel}
    />
  );
}
```

---

## 25. What Stays in Host from the Existing Project

Based on the current README structure, the following should remain in the shell:
- App shell and providers
- Step orchestration
- Contact
- OTP
- Billing
- Shipping
- Payment selection wrapper
- Result page
- Header
- Summary
- Footer amount
- Loader
- Error system
- Generic modal system
- Zustand global state
- React Query providers and session hooks

---

## 26. What Moves to Remotes from the Existing Project

These are the natural remote candidates:
- UPI
- Card
- Netbanking
- Wallet
- EMI
- PayLater
- ENach

---

## 27. Migration Plan

### Phase 1
- Keep the current shell app mostly unchanged.
- Introduce `PaymentRemoteRenderer`.
- Introduce host modal registry and modal store.

### Phase 2
- Move only `UPI` into the first remote application.
- Configure Vite Module Federation between shell and UPI remote.
- Validate props and callback contract.

### Phase 3
- Move Card remote.
- Move Netbanking remote.
- Move Wallet remote.

### Phase 4
- Move EMI, PayLater, and ENach.
- Harden monitoring and fallback.
- Optimize bundle splitting and deployment pipeline.

---

## 28. Final Summary

### 28.1 One-Line Architecture Definition
> The shell app controls the checkout journey, global Zustand state, common modals, and remote loading, while each payment method is a separate Vite microfrontend loaded through Module Federation and managing only its local payment UI state.

### 28.2 One-Line State Definition
> Global journey state belongs to the host, local payment form state belongs to the remote.

### 28.3 One-Line Modal Definition
> Common modals live in the host, and remotes only request them through host-provided actions.




https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=e8696efe483382726c56ed4b6ab203ab68ad1faa2f7cb91f2946e8e90aca22778cd65402db6f5363cc9631f4713a2b8ac238f060d9339b4f2c40c2ea30ec69c6e23862568ee9fa01daedc4c7d54146e70d47639b70898ca40ca4c9aac94d43207cbb2484a73efb4eba808748331b61139a1bfc9444b88be5fd77f572871091cc2e6b367b5a2504496ac5c5815303d1b468176a7f70491fecb8b59e612e56019b571190ceb4ef11acd680284de0eec9483f54a20fd4e99a17177c741d58b69264ac8af4516a6fe21cb656ad460f2591bb4524aab440a5ab3eb71cd80a13e64a70080efc54f76aea9d2dbaaafdec90f5b076978e35ebd3c5e7f91ee895bcd4117e963791da3765d9f07c681c02cadc4d250c24fd5a3b25631c083371d00a7ac5ae22a52b27cbc3bbe67a3fecf1edc2e4a12443316a89f454a5f9456c13d3bc54227a08fe22270b46fe1d8c11059543c7adf2015da7bd42e042bd61d3a97968d65f0909b6fe01da8de714b2cd36a1fea2baca06a26618dfd37177b8c0317937acefe39674cfba514e2f33e93c5c6a2f07bbb836b95154ef85b1cc51e920fd61c4ee6af10cfbcbda5fd38f1f9011ffd53a9dfc4ff7d39d279671d624f4e42f935756d820cd2955e1945b461a612037077c5164050c178eb5b6629f518b4583925177435c07e1003bfab9a509e4cbcc46e36ddd24aa2307a76bebc5ce8682f360f38acafe508ae213c492a0cfae1ea2913046611b96927762d3b8dc3dee11f51e2b591b7d520b6678699dee00bd80f60aec91626028d2fa755a37128edfb9c0203f4fcdb62b606014f8771efd856a326a69dfec89509c119c22f1988b8f50094b798cac945a48a4160c43dfc60a92e8b690c19b5a90018e93cd8f3b4f5a0936ac9cbd815b6d177ad860ccbfd0f3f95c1441030b18b07674d8dd40b3256c03e5515ffac07c4508cd180aa978f65e21571f04c10a65e04fc463b06db1c756143d215cd9480ca446bfd774d9542c2bdf1a3e107aef5828bc9a3d3f10f010d6a1a8c93b1406226fcae8cc3402444001b772a06976db1bc40e34a8dce8da4ebb1d731ac0e95f1a04e6fc2b049374ad4ed246b7ca01d388ad3ec75ec5e34c796edd39416bd52f83156e3112f854f68d0bfd63309e3731861dfd39188ceaea7775c273ebeba00a8da4c5d6a9feb57c59ab2feaa25dbf248e597b019e1bb6ce29679733bb0b80f36dea918c1cff0a7617cf55836889952be3c14dba7c8df021db6f74b1c99ea9c7b7b7e905bf2a72c11c139faca768eefd2057d38540d1a297f721102130dafaa6bba991e3bc1ed9fac6fbfc79aa89d79768460a847e3d9a089f2d8dd64bafe46f872929f69e467cfce8ac7b0656e96b0d108f12dc7087c37352341d5517af96a7f3112f808f4aeb8b3d83019eff7280c8ee7e12971a0f082499175e6aa53eedea3efe2b3ac1e2bbea66e4e5f591c78aa4e7c41334e014e241700190cb6fd2dff73fd3fd173b1102209bea6e7efe69b50d4196599e74031d5f70b7176a981e2b69ef5a3021183d53503b38fb71a2d23cc7f9320aafcd286635e296eb585acfbdbd9c0fa88f97a2f4e6aef470dcce75461f4b9ef41bbfd2d7aa1074571b6a5e6c9b26bd6345992ecd5503c9e530dad0ee24cf55c7ba3e572a9f4473b1e5306eb66275e14e2966d9a2d781c3cb1cb20d8f35892a1527272196cd14fdd1a3802f03eaf6e2040f25dbc62b0213c99ba204d4934743057cc269e916998ba4dc9bc2003ae53cbcb79a42c373edf880170ab3642dab1b41c3ddb3709491ae038a3425d7d5296d9782fc426deb120765e43eaf5aaa4b6f2d18af8da402a4e9c6752c8db893bd250b4c1d243745e9e3b93e21822b745c48ec684933d18be3ed7b79cbc804fa217430cad2d4be4e5bcb06c9c943626f5d41d7885209d5eb6f822295537c7e6ad0be724d5e4b9efe6c11ed0e009e793e7d5b4dbad8ced3596db309020f82c4039c061c14ab9fd053d096c04bea6bf01a4f072a32a292c89cc16648b43d4b445f4b607f703c53f88b72fdf34bc65e2180aca1937a292ad3126d29ee6836d225606f84eea1b9059cfb9ad53c5d3551c06dc4ed7793562ceba5daa82c229e74ba95b80e462779551e4d185f041d1aa5a1f5c84709e29eed21dc71ac8541513ccc05702a02012436606d7f68dad74b95649ad5bd4b6ab4cbd645deceec70e488d8b0d9438f7c18758f64d0e4213cab406300a9cafcd5d0f5dceaebb8cd51e0ca5a8127b129638405f3d8ae0eae1bd4b7fd5dd0ad6fdd32644c600b310b8917596513f5030753c339c46e0c34d6966ec7616283847b1233300ae2ab01e318e35f8481316a8d5148bf220ea434380cf4bba08537c310fa84a3fe1c127939892e658c91bdab104c19e366c1bba78ffdf8284c7f0b7a400ba5fc8c4d702f1c5c0a3aed0009f36e0cf432f93ced5c7e97f5e3428b529d55e9b30977ac77059f876e81104c654ac712335cfd98e852a8b62e3f25377e28790f4bb131f82d58fef78049870c693c23b33f538f77191546ba852a404977852cda361e94a95a26c65a176c006d397f211bb611fedc1dee5bb43bc978812ec6f723af6abb64e2325286ac3f58791548433710097c57e9c4759b77142878fffc49bd0f1e976f31ecb03533a9da226be0a7e98bb930e01d81cf0a743df64e29116f5b8ff0508d6866d8894914376611470960013426e41bac0b2e00c27bb18e8044fdc641babc42491c9d8553aae90bf969aec1551fb249d7bd4d839a1c257faae29007d3865022694d3c21daa20d3019d2976399efb618b0d1d3d8a24c3c9279f2fc9778b1857bf94f8de00580614283accaabca305ef2d2df58db29544ab9c35b09eb9ece50266f7bdea09b55&access_code=AVVB39JF78BU38BVUB&return_url=http://192.168.1.226:5173



OneClick = Y

https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=4c648062ac6ea7ed9eedc1454e32ec9ce4eae04c1a2e5f9ea6beec6874fa551c389a279f0b4d0c9005a7cdde254ac5a2c02549e5552de1e6b55a14e693fa5c87679057cf9e375ac7cb919e2f96d8cff042da20b5dece6af51cd80d584e6f5501e6ce0ce956ae9a2450b049cdc2651736bed6f00fe236344f1d7f879617252ae4182253d1084ca6c364d8ae4fe49c17c2e6b8a9bccbfa9d3ee18adba4c97de3433f1819ecad8b672ae73d3e86cdbdef48d48cf41eb53e4d74bf79afe9c49b364d1fc7ed21321593ac28e8d4314b87d30fd3dbfd8be6252351a0dea45b8d4fd57157f394e2d21184446153e4131ba006c6fdad59cb7cae96d5b9a126e729a6ffb6190964e8a60fdf1d78912949cf1497410db587fd0ed95aba898a23e53aa9b39e5143b46fd183a346b3404f97c548d9a85a9962d514d6d630074d6942c5416dd5300b8f2188641cb90d7def5234e17647fab6a1e95c72bb01d60fc788200cd40c8b0323a97fc2a0bbf78f2ad27ef16edfdc3049435a1b212791f89dcd026d7171fa7072d662369e3af86d8e0901e1cd369e597b227375de2dd959b50f46303845b79287040a17708debfdd50849321abb71b2989a5c4c981e055b26f86c8daf85ad5fadff40b8e23682aca5e66dd390037203ed31fd6f1135ba98fa3999231c0efceef75d7115c1e4b38e8bedefa692ff5aaa2ee7ffe58bce187ddf9d6a0866dc3d55429e75944510f0c37dcaceb1fdaad8d6cbdfc1ffe2f3d7d0d58eb5e8dc3fe0b19c19f1e555b5d48dae3ecd241dc0e54f4404e1d7d143337f9b5a1a298497b366d65c59d39ccaf52cfb485e9742e319e0105ad7b3bb7fb3e2b6ad672b453a352d356acdf714e2c101a8b0ed81d935af988d2e75bdc6ab6b87acd3d4b1ed6e3bb30627fe2970cd1efd81f1974f1169fca4b0269d8d29dedc41f5dbe965f8e173464a2695f323e62244e7d64218561d1a9844e4c1ee161c360f2ffa953aed1155173eb3c029203566f8a9aea28d042c9e1f631415290eb7c56830c5aef034ad6f7ee1d61b5a6c19f810a484b19035a0478333d7bcac85385366fd64fe2ecb83513d21414ea88b82feac3a3e095d5179ff892477394e274bf3dcd2dc35a0d05f5d1eb0b1800cad2d5a572ebb175a1ef4770842b98d59f5e26fb27d710673e506e4a0722762c3680effac52cdf1ccf1e706b7bed32759b40aa58c43dde15543b765a1e93245ae19c10f461292d87efbc68207034e41ec942e5132cbf5d8c19a8bae3a8c8489ac1697b63fca721c4606be95bce3999bba7f489e874763a1a5144ac89b5ede6a698c20efb3eae0bfde958614de642a98567111698294d13282da2b3920a7db0dafc9a00ace6e0ce02e2b7f69a95677f31f156b3d8c7b595544a5aab34f5ea98e4624ac47f37e03819bdf002fce0cb794b6d74e709e0faa5e9fd54cf3abbf1b0a583337dd64e4488b1d95d055b70063edb92ed6290acee3c707b2ac8f57cd075f9e49bda2070c3196bd7c849b18ac482d212c38a9f422bf03e583d2f5a4900c0b0e1f8da21d298564282892a501c8cccfe3f90614a4b965895456cdd6eb48832e8585ace237698ee620d43eb4c470057cf3990f1669af9f4ab38e78fac6dec7d4dbc7c7de8f49cbfe61a1c1e3a5e9b0516e58f31da9fae1db59770ec68cd3ca340100a1fd437d25369eff194b3bb28d62c80565c7c6f2be04b4f466896bb0fc99850346449ac9fc6755a28b01dd6196278868f749f93f909bb3dbb45612366ccafc05dddec3816cff1bc6cc3d08bc18b4b2025e06812d6586312cbad4448c1012c5e7a7a19cf78db5ff78c52fe73d67d008a714b5969cd7a5e6c73c423daf03c6b28966e35a119de86782aa62fb0c379839600a63f9ab747585c3e47cd7eb0da754ba7c0110d1f6300f49f2aef37a2787888bd652f75914d0274c6286af694cbbd37529409cac56ac221f900e08835a098152c51adafa7d8e91e6958f4d64ae0c080388d7bb6350cca387efa401e638535eca4a80f4cc08000eb0e437d2e448543aff34d2e188ad6b9dd2e2fd81df592ea8ba3a17f4c22d7959119a2b252a74284d9ab32fb0780d17ae008f59d16822741eece932909f77f0dfbc443b2194abd1613916ee5a21502fa3298b8817259b0b5570533b76a89c17c5d6325e9ab36909258f68bcf27a620c294105c98bd6d5aea65a2268c676bb2bf15a9c011f8279144039a0e7325a2601cf1f7cbb4045ea1138dca68c5e98c068b6094d79fbda277c6687bf0042534eb2f2de3640d552e01f70205357faf700296dbb6929a969d66bc7d014d569eefd3ae78db1ea1cd74c6e62a52bf343db83c15e5abf0548826be09c7a73e9bc23c2223b60d5406f9568bcb425f840627888189b07f3a498210101b3f3f8387322dd2e1c7ddd6018be46218da0f5adb9ec82a269753a11e8580eef8b129b5dee88718403bde5d127a7fc2198da377f1103dc2499ea08f3448c211f61087c82fc883bcaa3994b2073faa2c78e4dee1149b2dad7047e134ede0edf52a19eb9de1597bab01433fbf8ac64b7984d1a290d5432424a5d715933a5f6682424c7fd6b4ef61a05ee3fccd83296fa3377bb03ebb51db25c8d9ce33efb1e7b27071355ff06dca2397d59682b1f7e4ea768f8d24bdab9dc687605968d7cb784e0d8c591cae187fdcb8311d6e3271472f6449f195f03ff10f43fe3b1651f26f8c10742cf493243280d2bf1123e74e1b598f154907cac1aa15a4e2b5c9d55bb73db3b26068e41a918a78ea2160ea31bc6b95615e515458a2dd07841680fd61acfc13650871d0157f35782111dce27920877fae053ce6aaa24eea74dc29e22d8b5c98e535d4920e5008c95e362&access_code=AVET28GH11BN14TENB&return_url=http://192.168.1.226:5173


https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=4c648062ac6ea7ed9eedc1454e32ec9ce4eae04c1a2e5f9ea6beec6874fa551c389a279f0b4d0c9005a7cdde254ac5a2c02549e5552de1e6b55a14e693fa5c87679057cf9e375ac7cb919e2f96d8cff042da20b5dece6af51cd80d584e6f5501e6ce0ce956ae9a2450b049cdc2651736bed6f00fe236344f1d7f879617252ae4182253d1084ca6c364d8ae4fe49c17c2e6b8a9bccbfa9d3ee18adba4c97de3433f1819ecad8b672ae73d3e86cdbdef48d48cf41eb53e4d74bf79afe9c49b364d1fc7ed21321593ac28e8d4314b87d30fd3dbfd8be6252351a0dea45b8d4fd57157f394e2d21184446153e4131ba006c6fdad59cb7cae96d5b9a126e729a6ffb6190964e8a60fdf1d78912949cf1497410db587fd0ed95aba898a23e53aa9b39e5143b46fd183a346b3404f97c548d9a85a9962d514d6d630074d6942c5416dd5300b8f2188641cb90d7def5234e17647fab6a1e95c72bb01d60fc788200cd40c8b0323a97fc2a0bbf78f2ad27ef16edfdc3049435a1b212791f89dcd026d7171fa7072d662369e3af86d8e0901e1cd369e597b227375de2dd959b50f46303845b79287040a17708debfdd50849321abb71b2989a5c4c981e055b26f86c8daf85ad5fadff40b8e23682aca5e66dd390037203ed31fd6f1135ba98fa3999231c0efceef75d7115c1e4b38e8bedefa692ff5aaa2ee7ffe58bce187ddf9d6a0866dc3d55429e75944510f0c37dcaceb1fdaad8d6cbdfc1ffe2f3d7d0d58eb5e8dc3fe0b19c19f1e555b5d48dae3ecd241dc0e54f4404e1d7d143337f9b5a1a298497b366d65c59d39ccaf52cfb485e9742e319e0105ad7b3bb7fb3e2b6ad672b453a352d356acdf714e2c101a8b0ed81d935af988d2e75bdc6ab6b87acd3d4b1ed6e3bb30627fe2970cd1efd81f1974f1169fca4b0269d8d29dedc41f5dbe965f8e173464a2695f323e62244e7d64218561d1a9844e4c1ee161c360f2ffa953aed1155173eb3c029203566f8a9aea28d042c9e1f631415290eb7c56830c5aef034ad6f7ee1d61b5a6c19f810a484b19035a0478333d7bcac85385366fd64fe2ecb83513d21414ea88b82feac3a3e095d5179ff892477394e274bf3dcd2dc35a0d05f5d1eb0b1800cad2d5a572ebb175a1ef4770842b98d59f5e26fb27d710673e506e4a0722762c3680effac52cdf1ccf1e706b7bed32759b40aa58c43dde15543b765a1e93245ae19c10f461292d87efbc68207034e41ec942e5132cbf5d8c19a8bae3a8c8489ac1697b63fca721c4606be95bce3999bba7f489e874763a1a5144ac89b5ede6a698c20efb3eae0bfde958614de642a98567111698294d13282da2b3920a7db0dafc9a00ace6e0ce02e2b7f69a95677f31f156b3d8c7b595544a5aab34f5ea98e4624ac47f37e03819bdf002fce0cb794b6d74e709e0faa5e9fd54cf3abbf1b0a583337dd64e4488b1d95d055b70063edb92ed6290acee3c707b2ac8f57cd075f9e49bda2070c3196bd7c849b18ac482d212c38a9f422bf03e583d2f5a4900c0b0e1f8da21d298564282892a501c8cccfe3f90614a4b965895456cdd6eb48832e8585ace237698ee620d43eb4c470057cf3990f1669af9f4ab38e78fac6dec7d4dbc7c7de8f49cbfe61a1c1e3a5e9b0516e58f31da9fae1db59770ec68cd3ca340100a1fd437d25369eff194b3bb28d62c80565c7c6f2be04b4f466896bb0fc99850346449ac9fc6755a28b01dd6196278868f749f93f909bb3dbb45612366ccafc05dddec3816cff1bc6cc3d08bc18b4b2025e06812d6586312cbad4448c1012c5e7a7a19cf78db5ff78c52fe73d67d008a714b5969cd7a5e6c73c423daf03c6b28966e35a119de86782aa62fb0c379839600a63f9ab747585c3e47cd7eb0da754ba7c0110d1f6300f49f2aef37a2787888bd652f75914d0274c6286af694cbbd37529409cac56ac221f900e08835a098152c51adafa7d8e91e6958f4d64ae0c080388d7bb6350cca387efa401e638535eca4a80f4cc08000eb0e437d2e448543aff34d2e188ad6b9dd2e2fd81df592ea8ba3a17f4c22d7959119a2b252a74284d9ab32fb0780d17ae008f59d16822741eece932909f77f0dfbc443b2194abd1613916ee5a21502fa3298b8817259b0b5570533b76a89c17c5d6325e9ab36909258f68bcf27a620c294105c98bd6d5aea65a2268c676bb2bf15a9c011f8279144039a0e7325a2601cf1f7cbb4045ea1138dca68c5e98c068b6094d79fbda277c6687bf0042534eb2f2de3640d552e01f70205357faf700296dbb6929a969d66bc7d014d569eefd3ae78db1ea1cd74c6e62a52bf343db83c15e5abf0548826be09c7a73e9bc23c2223b60d5406f9568bcb425f840627888189b07f3a498210101b3f3f8387322dd2e1c7ddd6018be46218da0f5adb9ec82a269753a11e8580eef8b129b5dee88718403bde5d127a7fc2198da377f1103dc2499ea08f3448c211f61087c82fc883bcaa3994b2073faa2c78e4dee1149b2dad7047e134ede0edf52a19eb9de1597bab01433fbf8ac64b7984d1a290d5432424a5d715933a5f6682424c7fd6b4ef61a05ee3fccd83296fa3377bb03ebb51db25c8d9ce33efb1e7b27071355ff06dca2397d59682b1f7e4ea768f8d24bdab9dc687605968d7cb784e0d8c591cae187fdcb8311d6e3271472f6449f195f03ff10f43fe3b1651f26f8c10742cf493243280d2bf1123e74e1b598f154907cac1aa15a4e2b5c9d55bb73db3b26068e41a918a78ea2160ea31bc6b95615e515458a2dd07841680fd61acfc13650871d0157f35782111dce27920877fae053ce6aaa24eea74dc29e22d8b5c98e535d4920e5008c95e362&access_code=AVET28GH11BN14TENB&return_url=http://192.168.1.226:5173




https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=4c648062ac6ea7ed9eedc1454e32ec9ce4eae04c1a2e5f9ea6beec6874fa551c389a279f0b4d0c9005a7cdde254ac5a2c02549e5552de1e6b55a14e693fa5c87679057cf9e375ac7cb919e2f96d8cff042da20b5dece6af51cd80d584e6f5501e6ce0ce956ae9a2450b049cdc2651736bed6f00fe236344f1d7f879617252ae4182253d1084ca6c364d8ae4fe49c17c2e6b8a9bccbfa9d3ee18adba4c97de3433f1819ecad8b672ae73d3e86cdbdef48d48cf41eb53e4d74bf79afe9c49b364d1fc7ed21321593ac28e8d4314b87d30fd3dbfd8be6252351a0dea45b8d4fd57157f394e2d21184446153e4131ba006c6fdad59cb7cae96d5b9a126e729a6ffb6190964e8a60fdf1d78912949cf149741bf7e4d89c4e09412d9c92353cca9e1993869406eb060cc19cda0339dd3588ff840efcd167400fa97677feee32ca5994e1f0d20c88b2463d98b7de13136fecd4f34239cb4be523c00e07479d8674ac76eb02205cb3c1365cc7c4c7e109e181eaf99ac352fbdd485ace3fde1083dfea5784e1e61480e6c5c570976b48b950a288a5987c09ec36a898a3f36b65742f2b1e807267bb068f3fc7699bcd9f971928edc57f0c9a6e2066dee9dc88d84f81d3e1fa5cec8067e6fbc68776ace3760919ade68ddb7ffe88626fea6782565125b51995a1a5508059156215314b2e35904e9f1954f9fe64d43fc46ca7308b3983e03cbb61ccdcbe52550ef6f57cd8dde52a0f8db7d632668dd4d8f7c6696c024f2fc671354f0ddb4ce9752cd8e923eeb0fcea975874170c81daf10a0826a6a0ae1d5bc6c821c4eb78f187d98e469045e2c1f1f3c22c3cb4f223a94ca3ec8df9a47e98e6b25da427beb581f61685e31b733ba847884345d4f0b7a4a0444b266923a3edd177409ecc7bfba565373d51458c866347b72fbdf90ef4e51e7c1f24bd2dc826685ef8a9a77c918d94e32b3d2a193d13b9e1233307c733243d1e345c8d501a6f8f6fc3d51d9c436ddf7b35c3670e049fb4b3c53d80179eedc367b486951e6768c02c11acf4022804d0137c5a63d77759029689f2939b578bab9e3c9c86d8e92bec3c240a8b0e9b5f0b0fdaacff12a07c733fb56cf40e81629c823734613eaa7e23ab627f5c5dc9f4b45ccdba2916438b8c4868bdfc811c88c701ffa515c7dd3d42d3c4d6e5071ca352a5f5c97a7f1e35f1bd2140ea74541eb67e086e1bf789997f6e306954559176600c8c03b05f4e9a9089f4229bc3468f0280493b4206b0fd7e7555e461aa640c594d13c0763fea53fe23069ff3466a5cb3210384db577df6b1829cba0611810274d84c78ad3bacabf59ffd64b6d48a74e5ef7bd696d6fc60b2273c02a70a5d6a1e9e93bdf1b60055ceca3b28ad5c4e80e10a08336ef168b44be1224a9aa7b59da84c14afeda42bc965f8999a5be7ba4161e60cfffd7fb2622cb927015fc6fc481ca859abb07fcebae6512b6ad17935e27fa8dc1c80c400ae6f8ff0ec774581d959da2309800ee49e59315c5b996c97bebd17f077de6f77559357b97db1845fac07151c772b27d65e96b16000910694cab9d9a3afc0caed6af6f71de13c83e5a07acf5704edaab9224c606abf5ef8fd29b0a9044f447f8a905236fa5d17bfe8b0165a5b83e7bbf67a5ac42527ee5fc8c0c02441ec4a1e77768c72feedfe35db07299d8644362d69b4429cf7bd150466ec5720e48678263ca410441fa213012e00a5693e3c10cbd7e4b493066b7ad0af9ddb12690c71ef4a1ad657b4f10fd4827086003c53a8cbd997017311b3cd14a6ded076ea3714f90a59a8a0a572059a6a2b21d7d4c3e664efd8710fe4012f30da7eaafbd3d060cce4b7a26ec456cdccfc8f6f3ca95a30e0b9cd9a696f3a402b14b6beb391c713d3037fa5a270b18457f910d94a8a759d48781f6cf76294597702a95c622f0de4543b1be45fe7af82e534d03be11e81bd7b59109db48e46a5c1add621c2d7164c991e504fd6aab75bda97f50293f9a1de27acbc29a3936d7fd9543df71e32a5be3594dfc4a6faa30877912b678e13a845154511283704874600394ce5582e7b023596ebdb169e32741e6c128c0368b568512bebea5334ed8979ba88717aa13c1ba2042de7449bb23c470d7eb930619faf7295226feba51facd32583ad2c4ad9a81aec78b40dca4627f86c642def06ea592171dc6409b0a27f0aaafe6b7b7e82f16f2d214997ae734787f350b945cdbeb488588a9ada92df6ce84e89de304741966dbe7569e0d21ac1e0e4fb7b508ff7374226c705abe8e5cd24c6d6a6101f70fecd32f70adcb6751981d7391ff124aa24d55c34bd8fdaa835b9fd175db3eb1176af053dafe29491b6c64b5920fdc12d4ac8930558ec59de42ea7f98b977a8fdc0c8fd626068b0bf03feb968809ebffb4932b9baf95aacd69688b73166b129d422c8b31f8da76d0bfb9d3bf8f0d4f645bc10b27c568946cf6fd2311fd88004c493e8801e147ce521878a2c5196002e81ae57cbc54c454e4aa2e4a90398cc86f4a9123a7c212d258b50325cd0be8d56bb1f3d4ab1acc66f45d50c2f023ad24fb6ed7a218d5b837d48347509ddd697c80271ee4a4b426a41b32182fc23f81d6e788cc52f99ff1365b75a88837fda52d839e5746b46924068d98f368784ed5e1b0d61fd3b31c3ad9cb8dd93e3ca65111be20f3a0e9cf01e70cf616658585223dc6f153059d09d63a43498be8e56cbb4538e8c15ffae194fd4b800f547e70af174e54f583398837cf55b02b4b9312294d9ca6e64a8acc2c78ad202acbbd7ad508550cddaff70fef9b5eac84ef0aaff1c9e3b1bc656d3986d93894fdb701e9fafe7f7398018967aac2dcc681fc13a2cf7c185e300334d5b5031abd44216cf2d902ab51d273ebaa&access_code=AVET28GH11BN14TENB&return_url=http://192.168.1.226:5173




Standing Instruction

https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=e8696efe483382726c56ed4b6ab203ab68ad1faa2f7cb91f2946e8e90aca22778cd65402db6f5363cc9631f4713a2b8ac238f060d9339b4f2c40c2ea30ec69c6e23862568ee9fa01daedc4c7d54146e70d47639b70898ca40ca4c9aac94d43207cbb2484a73efb4eba808748331b61139a1bfc9444b88be5fd77f572871091cc2e6b367b5a2504496ac5c5815303d1b468176a7f70491fecb8b59e612e56019b571190ceb4ef11acd680284de0eec9483f54a20fd4e99a17177c741d58b69264ac8af4516a6fe21cb656ad460f2591bb4524aab440a5ab3eb71cd80a13e64a70080efc54f76aea9d2dbaaafdec90f5b076978e35ebd3c5e7f91ee895bcd4117e963791da3765d9f07c681c02cadc4d250c24fd5a3b25631c083371d00a7ac5aea3dce902b399f2793778a88091f3ec916f9c375578d0d1594a96743ca597e3f63bd9bbfc7560dccb47e040d4a4c32226164f37027cc5e0d8f39b35b2fe87d759b25252f276deb8102393f9900e9687f6db8e2d36b293b679925d785fd29ad23ebd061d7a9418f6d0c868b7db3d2ff8054f593e160f3de1f06f0047716534321f11b15d575a3002198160e2b3729be84610ae6375d18d5921da8a567355bae5028145353712709b2dd7edad8612b252183d2b4122a3c8fd8c33891ed798340c8f969bf270e77a1390a5197e539469d4b99e2419fc0dccc69db49f920227bf359ce2f7c81962047270d3a44a6bf2b36f12b780b8ca4473264a29692aca37deddd3d095480453c3d8734736d9e88c459d6888a6c203cbc5cacf52ca950d05e7c053d4ea55a27c41ee4df7cb5f186ba26f41c25695dfa1c7e816c30485276f76873ab0db5cb0a686504d572caf95bd29c1290fe265f12d7062d74483dab3d4e4fce66b2474413ca8133e9f9c9fc7cf0f4796de1a01a612040decd22a48b257ec6b47fd1917c5c24d374fb33dc687ad880f90ad0ed3ba0ec0350e8b5aeac56606b8ecfca30076fada6bd640be7f005c223315b00c76884d42c4afdbee027e58df71e5fbcc4968e58bdc923e0ba99085675e5abbae4f70da8baaa52289e9a905320fe969d43aa684db8bf57c4be524f105a8a86bb423a25374daa6819d650fc82c21fbf2b63308264ff3abc4e46a0088c09084121844201f00f5f8fd01ff8934a34921c0b1e0cc7356d1ead0401f3f038997d773a0619cfeaf9bc0df7b1cb134a41e4a783dc84e0368df1b4ee4cd1346286ee4a7543b7898667da2cec2184efc569b0f0135ea0ef89996f95a8fd979c475b55b6d71d9c6a215df9b3f8a637cce2f618262b809e006e384766cb7c8237516950d9d34ada80ff22e0db33e6fe9e06518ca07d3803ea7358c0c3e0b74028ff3aabfb4efc232dfaa95380b135b69565023da6c4f3862a988f608388680f248be59f8bc1f260c1ea9076c9f2cfe36e1f6b848ef8a733011560439abba0a9129e9b22a46cf7831f793771de622ce059315c36b0ebb4ba7b1886875c1db9ebe95f78b7405c9fd5c9a8ac34cefc5919fa975b5ebe376f0da8205153c2034b7191a6b0e39902fbbae50ee1cd74dce7687ad2435674db7a0caeb6d582ec58595e17736626cac6c836da67bf76cd571abeb89fe1416f333ea5aca66710a9fddc6f997576e563aca6242fce1679bd18b583c9c6ac050356c66f1800ad70507a855a86c7e9ea14006f16c6e8acec162a15a6676c58289289e8bf77d4f6501f9f0b805339f18e852a0e9eb16f3618f41315bd984822b3ccffe83a735517577cd0e2dbe1eaf89ae34b061a61d99635db283b910f14c3d35fa73843c96d8a13c0f8b8fba244c64f9bec9c1372e3caaebe4335b2d22620e1b1e11e45ed0b79797635f3a910437e4648b3a3e0dea1069ae6fcc2448a99ba4c34b235f62036fa049ffd323af89a3fe208684850b5725c48a92029726288bb003a81cc58c4a4046aebe37157827faf955243262edb71ead710b95f90e167cb1b4f802be0bb2e68543b7e8c8dd8fbe1a392f208f651dece592b82a91e3df80e61feed1bde4788cc154460217e0ff8b82fc615840d0cf9e50092e739116ff112bc5c569817fb4aaab807f241f410bbf7f21fc65a5d5f0dc9a6a8fbadde00ebd3104d70b923ad97dc609efc36f0cdfd66fd64df77f21db06d3f45cb4edebb57317ce6a4f89769ba3aafabe0ae94549108e966eeb61d8eb66459b3226b1aea14194cf83ec2ec976f3441de0c0d78409ca02462c39e8fb1650538fb9aa2dd327a706f80c3e5fe1a9b8c485e9cd050cb8448651a71abaf7528f85096611b2a067cdb5c8f7437b9f3b9e8eb07e27d5cae64f38e522df4abf623629427afd48e0cc0fbe583f310e5d7f797636e664a935ab7b7a2e472dbe3e9ad1b59cc0a7182ac019b823dddd15721a1135cb56cfae814db6707e96794557a3c70bb8bb65f4b9ae9cc33c6c9fb333efd7b4146dcf5258105798fadf76c47c16a7079e7954d2082f03d36639c2564e9e0f5ba20654884d60d863789a36ffbac159400d2aca0a61e2a98f1029cac12cb575d47f2cbe58aac10a02025f34621637b966eb1f56a8ec60b88392f967a4476844f3b32dafc206e5be4e391f483f56eba6c6486a09a24503d7d6f82a2cd6bc7a22574d59a4317c440ee99c0f9abe5f6167eb954c3ffa5df12299f5d60f99a35608691626bbc3b12ff2e535a545ad563c342560da87a6b797c6dfabc2cf5b2510e37bdb3dca5942fdab471c1195b82c813c43724a3d1a5539d3a172f693bb973f44862a68947666518273bf2718d3a65c48d068430287a64984f467e4b460f84089eea6f00c590b341dc7f283d86caa75f02c6a4e6848788b1cf04d2b52ad6783e4a36f6f9eb18ffebdbbc6c65852b7b9b16ebd40de8c4d123645e78f4f63025d15ef2308fb8adda5038bc6&access_code=AVVB39JF78BU38BVUB&return_url=http://192.168.1.226:5173






https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=90ba91e1abd3b9e14626c5a4c968d3a713cd102d518036bd013606ae933c9a1aa074148fce9c92efeb85ffb69724d9e6a74b1e7038fdd40cffa98b3de42853067f8e369616cd737fb90ae3377ab20006b8417f03095392989a0d4ea23f7e488d1c678b68554149f38116c220a71cecee83a1183b2b9974a4a544c96ffaf5e6aa2b2265460a10057a0e05329eb4b388f5f0549b39bb68558d48846d93bca4aa524cef3832ed76241e63318f3042ce3a6372f73a4f5a8cbf5713a56f405fe33d8261b16a038845fc790f08f8b9d09957d0522e6150821f863774b7ef9c99aae23de425be1778e487e566bda4537b429d74ddc59ce6c2cadf4ec0dbf1768f0cce8a215a24813b5178222c742f57bc2222a66865ec68f145b3d866a53ced7dd901a10197156d5eea084a18d9676a97954011706a06fe8b19967a1437d7bb6f51741245670d2cb160a816138832febbfaafccd4087925738e03b6a6f7341a6293ccccae9fc1a2191d6b60563c5f55606d88cb56b64986d690d50d86cc0d959f947964b956bf721b3dd4373f0f88990cbbee836f151302c6207ff779fa4c7296b0cafc7a30e5887fd794a63a0100a98cf4ac4c2bcbe58293c01a42815e0dcea1cfabe9a6fa437142fcc171d81d8ae50a47111d0e7b16631aee2c045c38633385187f67d96049253f7d2d2ebe300dd65f82936cb4485c91e04ab0acb8cef7688d596c0b6dcd73609cbe134b9cab51bccf6c9e618517cdd7f74e7952e234088ee0dfa943cc33c74b54e690e86d71a30d21b87868bfd2a1c3ae7994e53bf1d47cdf1d8d3122fa1460f70372a760d0d30ca8e7b6851825b71ed4e30cb096cc2610f268c455d8a6b83d74994d3b96b92162642458756539ed31c99f0cdcabb25d57c704b5d5d975b2199f17e3b9134642567273ca4b6e2f848f74e7a0679edee35a210e8194cbe9a46a962c860eef848b9b1c4d7504c3aeaeac0d6704becf4060bcd1b1e6770a169667dd6a7a2b330c560b345b908d27e6b60b8b5c36ac9192ddbba3723209ac808d70b04829fc921c2ce591fc5be1c352630c5ffeb69d18dc9c0451c5fb9164396d81e3586de23cb6aa68c4809bdd035346cfd56fb95245f68fd5d8287d9f533637b68475b548802d46e376c522adff9c05832efbab3d5c405dea6414cc96873f41e92d39ffd58ffe2888e6ecf8d76709bdaf5f65f0d29d45aff6f187e1ca9cf54db3f6bdf733242a41a256d5dc85b1bb385c49c9d0d4a4f9f980b60e20b841639595cb5d86780f7ceeb05ffa43218c29f65e234163350d23b5da62d2e06bfe34f423cf341dc3f6466906ac0a33b15c0dace730ec65414fe730039170f64e5feccc37a832e8bcb8843f9cdf846f83af776c822c77a7c02f429d45d3d3933aeed7ee49c6a3bb847f546a9f1f45ef4bc9375f78302cae62f4b3c02964b7ef26308b96236db7c45fc927882dedc2012f9bf2f622d4670fe70e0774679e7eb548d83dd5aef9c1e037bd778a73a8bb272fc6bb784a7648511eb0de4098a65af3d1f23e3e8de04288ea7f32352d1691fe081ddb35a9fb527e35edcfd9d982c7353bb66405f457dbf7f18e9fe69d766ef29b943717da9616a9bc7c9ecb607c91bd93ca5601c71e0cbe2b3817f6d443ef6ff7d53ec8d43feafd31347783dfb7dbf3bc8141bcf919ebd7f58a72bd1e527cb9fcf0b7178dbb455952eb9fba84e7bcf0cab17797a9d224f8e1e36b71f7128a098c6eaf8e1ff45ef445c22c04b36fba458b64b7b0bff9e489c81aa3f33cc7c4dd981c865b053fbf7548feddefb99c0d5ee1a007bf3902b6d6860d7a256c2847fdf511b1906256bc05f439ec13a2ff07a8412abf0b63d9d231615b5048b3e180c2ccacadf90135eb4c99e8db51667e618c3add5ddfe1b9dd75702d5cd8ca7b60b95d15d5dc5fbe6f610948ac8f83806c07ba594e0ec69c52ea04b0865c6e7ba5aa7c43431e8e405ac9e626f45b7b39faa90df50fd6766c5716f237e3a24580685cb45945bff563b36d53b285de730ee1111eb6e9c444f649e39afe8e0bc8a214d704c17890007462a0d720e071ddb1ab3b0c76727ce9e59f1a2ef5ae9c1b67d6a55a306e8736600d0b007d50cb13bc7950e5833ce34e650c88130748098dd80a566f564113bdf96d1b289e9bc06ac4a19a4f2ca62c6f7431e2d5e30f67cf9876e43e6b4b83fc0b4d65387ff1f763c6ba32a2008b0d41e05ad204a098715b27012205013a8a80fb663a58f1ce713b2e282521b5fbfe7302bc9e8a45ad19a4a5b9f85b96e7e3d3cf0efa9a61fedff460f62ddc66643f6639b7ef5953f495776edd0bc2bac4e18b9b06ecab7333a2fc044570dbaba3971ece2a3a6213faf6240141a2f6410d51b6254e606edbdd9bb329d3b907bc18fa8d578f1ec1a7b4f120480b62559b137f072fd11c9a33bcf04f6eaf16e8f79d4b538f491207e92f2cba6162ad39b2b77002dc4ff63692bddd9034252429cb91a95f772faf8bec34baa095bc536df98e3ada7bc7f59365431b633f4808486ee8b242f547b78c3efece404845698279cfbb5a7cefc6059a30330144fc300d393667c663a250e4ba9f2fadc4cdeabcf2214fec1509924cab5a212933a5b17d04810c6690653368434e3ec3d761b7668821f7f35dde38f0da3364a82a54d96ef72b11663394c5ca8e7713d3d1c9e3cb50f86754648f9aea4f53fe5c2cdda0dda20e6ee5cab2df9e64ac095d7eccedb2c8f5eef7ec4bb51a3f6242f5a2700f8f36393003f1d1da55dcdfaac3529c745cb4f33cd524ddc79b5a1e9fc9bab12ac9eff6b226c02dce801e394090dfd070feb50293987121c5d6768aa29da780ce9f74f6a6159a1eaf42430c6f8e1e7c5cae8efc6116a139b737fc09e5c8eee5c6f704dff34cb11a668fa41799fc720af3e7&access_code=AVUZ42ML32CI29ZUIC&return_url=http://192.168.1.226:5173



https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=4f747211b2d412a5781eb7756a07781d571d469b53d6c9a121264a9abc0db24d644f8144d1f8cef5dd70fe72446bf56e6ef2d9278afcfdfe8e11e024cd3f93b2b1ad1707327734ea79817c26b329cf733e95c8714ffe4e56ce37d774f5ac5fdf7ae9d6316724d6dbb71a18df7326a4a113e7e8cbdaa1a10ecba1ed1d44821053dae6e9c1df1bd757d4f94bfd8479d52e776e8b4b2d6b9672a069f49d24e00b53d229b6301119b4bed9af9dbf2969ddca4cdc1eefd5d2852d7ef283fa24f7791d47c0e7d3004f7c87e6cb52c7ab9bc3db666fd24dfad05a566a82a830a12c690af8d60d61591b0a53b0f9420b2471f4116fbe2094e559976659bfc28189709ba23769da0114f7546928578c3304f28ddbcf21881104149099c9be89aa20840b5f9afa343a3cda8bf46b1a9131361dfafd6287e7a5912aff8a88ef9249015a0a81ab2b8293b1ebbb4d045cbca0156ad53e59bdb779bfe29e29564499b56404f1b30291a1259f11b0350b725f00a2517cc9304fa46b334da8e88c4646ae2de52ebd817cb440cf9edce732f9e6a37d2f307b110143fc1afd8ba4ccf8ebeb9e451d7fd649a8900ecc9a18dbd42b10d07e6ef5388515730b92d55a169bc5563cb0039d8d7f40c57e5b801ed5341a0d2bb8688b3693f76c8056d51f51b6085583b031d6c839c326d56bdb3ef04e443a5a72cf9e38f22608c837f008e8b0e2f25adf0755316da7344469f2a7c5ed8742f5a1debb910fe661d7f5edcc037e1c5c26ad172fbe32c83d9c420fec720ecfa1c6121cfb2180703cb84c405b8e1751865d4291cc35648367e6f2c87f690af64a17c66022b19d9a03631339438d1d6d351bc4c46fcdac500819e869bc84dfbc7a5f48a409244f34475fd9dd2866359b6b43133a0371e7e1b6b883a9d44ac1a8b0af0f7d72c4db87638a80fa0aa7b3298269358f41369dfa02f670a251ee8149f90ad04829aa8beadee547508130ab5340c538af61b55f93088883609be54052ad3d44a29984dddbeaae6ed4cfd452f49f1f0dc1826c3a472e16336c4aedbfb2f9eed77ea18c9e3145bc70d743a1647836a4aad419614db67f3cee5a92b68f1b3ce82a587cd2110ecaf0507f2f058e24c1cd3147ae574e7db075d25216165f4c7f403b4aaf994af1b4c8927dd051f8a80990f19fbc6bba9ea978750badb0ce8f6af8db7a07bc659699dc50bf027d29ab818c8e69324449e20a9bd4ff5e1cfb9734cdd59c876817c80a6cdac707b865ed964cbceee3bacfc00f6a49f004b4211d49f17bcf6153444757638103147add9766ac4ff9d180a495e24ce169f0ec6c4debe60679e772914b593e3116d890cc8e7b3fca3f26b83b23a17c6c6ac3ff6444cb7cc3d66c6e90c2609f6e67371841b57b0926a5a5cca5fe9511769841cbde40da646edcf2c6e6311821a10f630071776f813da61d53dacd94e781725ea5dfdc17d88187893de7353b24aa69075c06de109ed361a63aca85dabaa9b1c88b6f3863994565ac78c743d93768d37859e5dcc6c60cf8c65ee00058ada278d674d5d6cbdd962d4d94f63fe47d01cbc75997d0d871e2ea1b744f33cbf791e15f89f025392f1b8aa367047090e6e1d31bf91d55801d5cdc3560a67b111ad0c33c629352f95ef6927349ac43a9b71ebb0ef4eec59d4650d1d950e86df8aa820c68a78fc06a31fc01b9a13db183e1c49e21ae9e70f9d4098e0ff4a4ebf7ffc01f4d744be0935d54d12a25e20d1393c58050fc12bff2bda760c4e36be384c7a8568e75a7a1c7f215e9841c2d6373dba04faba274a6ba067f58c70c24426437b44a1dc744d843946f4df25ff44f759c43bf8aeabd6392d0f24907f1492848ff8a4e92a46101bd4ac549bffdfcc47e4cfd95bea57ea1ca851699bc1f244ef0b3961d240cf9f1d103b1299c4199f9fcab11b3be4802cd99680ccc96c7e0bb9b3c84a2012d445408340b65ecfdeed5d2314929836b9097cf19789d0964f77bf8226ebe3b129cc3e4e0c7da7248aec764604c905ff2ce9f01fcf4eab4d089c2fc5fe6e42494eb6faaf8897f3c3a0e37ba8d35975ad3244d9e3686a18de28bbcc1c2e3f6307fe369a10585e2cab1e95fab9b3364c1d7cb2f6340d344e8a4b5326360a7b575a7f4c36f404113a931c85b604eb12efef656acecb3238d7f7a4fb077869063a7cf53ac510cd98558e86d9ee727ee83e5aa900db8d1ff85c8f34cc7128f9067ae8649eb892ad979d0fedebbec9f4173bdd3b0c73d593cf37f9c37023c3f98c94e54d39ea235b74573b31d4a468ef9a2eddba41268a819c76a155065a5e4786db36d3a9df15077537985e4e8e63e4aa556e9e6ac67ad2bffb1e5353715005b8187ad53bb824f7981afe09b6dad414c9f7c4b8409ae786d055c6a603f098779659d10cc82a3b37bf5d79c4a1392bc804803f36ae7b634af4e5dba09f63914eb71785e965a5d810e95dbf6453f41f65c601c2b6e202bae334b23b927356fe0ba9aa27a87d6e248d0a7986acab4a94f0dfade3b3c28ef095528e320b7e671cfe1e8c07c91821baf2e80f3c7b3767f85e8bbb1d194931b0ac8401a0cf17f94b6eed0a60e697c2085e4993ba4e0ab3c6347411264ca7dd59872fc03148b87e76542f5d77f8faf64852462ff0ad47b6a60151926ec280289b9801a41f276a40835d7426ac62f7c7461d1fdf41451cc94dfa4af70d4a7520db4f537f9ed512d11f1443c95fd5f42ae7ed0108ca5d9bfd10e0fafab228db3f48aacdf2db8f311f87442d2474a51e55074377c2509c9c08e658aed06be63e0f41a8d10390612621a02e277deb20ac80d10971645c4e5f0478966dc4b8e1a2fafef76b12a317b64c9daac47cf3e41162320ad247e&access_code=AVTB27EL10BO27BTOB&return_url=http://192.168.1.226:5173




https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=fc0f4f22132165ce55a907b07a1dd5cf1b5e22293d39979cef1a822f65e732250323c9f83a53da9f5a082a7efc379f3ef3428fd7965323f98ed31f1d5cc5acb4db7b2f0a883844528efed5349709bb9c80790aa6da837b448b3e17f2abd5265548e393dd1c947ed1deb788794424e7eee93ddef6969c44f439031f8845262e379e06f28559e73bcdfa6d875e1eba4e38fd7d9ffd4d11b2c9e0ac27dd39c640941e600d00266f037af2f3599b5befe468afdf0dca6fbae67fbf9614dc05411e3d4cb3ba67eee51d63d53964dd420d40010475378b74ffe21b0a93b19efb9ad23d8cba3be1d5041c9412d78c8310e89b97e0474d5e295cc1f0474ff9bbe2f4037208f721379010cc7878b9d39a211b85ecf0ea80035cd55d73891cd4b90b189527cb58bf9c0417e7fd28fcd341cdf7f1c19723d19ebb4314b4724fbe50b935981e31f9223446e283848226c4933f4cc8726ffffd3f7584e72c373ffdc7c24e30367ff6ef9439e4dc25c446725c54faef028a622a4c7643849aa48bcf415ffacc424c4cd04364954352f1a50c307161a6137ef6081a1fe2665e06771be27f86caea50fc1708fed27bc33aac611d25e107f69106310eb66066b879472fb397f89534149f062929c3a9f98257e331e1c18db48c3e600cb03dd03028194f3d646f1440816a146746e9761ea2aa417d3259cc36dfe01886e9c40d78d8dd81ff179866886a1b3f77d7d0cf9909cc7dc2b2d94157e9edfc92d54b7e4748035501a16e016633268ac663c9c14007b09a397df2634ce2205458180ad07397800424ca5584bf7171884b9c6c21949cd3865dbb3885df5cf1d460702e7ee70794654c77dc159bd48ab7bb2f8848bbd3a26115126bf5a0d693623f54a512405b0c9a7ec5d6a78b874296f21ac0f3398c83c73a87147123a1e55d5ff04e4e5277598f516b9b7a557c2b8705262e598fc21b28dda96358d88b18c9e3b742dd6101f311c238165f00f62246ab4124d45c6c675f05f71168597c272e6c0addb6cb099b3c52b7395b76517428ea697f0356756621cf2dbd572150b08eb8251d4b0b25a28eebedb27dab7e37ebfd8fdbae44c22a421220da36a7768b287ecc224c05edc7b509e44bf2801a7d1a4f501eb3168c0b8aa51c3df0f445b9ad3afd836d195ec0ecc9550952825c1d4b9600a65706e148a64d729c871695296435d9cab4cd67bcac4109e281289789e6a3b2f3c8822c0c288d28dec79be8e5c273b2be03d23cec54f1a867352e5b7ff4146e4787aa2e7717c7ec98de8275787df2c88212786e5dd208b71de093164637ca3668df1cc39795f002578c003989160c22a73f9774060b4a3acd5bfcf8e1a9ca173b5221c0d7329fa8e77774832f138694cad7b2746d7a98776ffb4409848e9755ca4facff07ee1d22a33cedeef563130a9536fb1bd30df070216e33eb88e891f4d097ec51e0d54a07cd69ba34cc247e59000f554180797783b8c60da29ac303e0c7fe7a033342992945e1750e643b02b0be84f71e817273ca501b7705782c3794698ca242befc2201cae2556610aba1bc7726f62ecb3f7f8d743c2707873a916cbfe63ef9aeceb72cb4fbec1d174e2d204859784880a2d290f0734af055f46613a296b3a65df5ab11139d09ad8d98880df1e3bfe18902b5c12ac73c3e5f4aadbf3a20c6da9d62300e46e834534a623e4538ff117410ca46fd7a5812950cdf5b89fef8180e91ad593c4a3ee23761eda6d7a8a492d736269302e287ea67f8faef4446270ce8eea8ada88f9ee613107abe47ecc06c456d9e410f032775a50a002c4154fa7634de608dcf749d008c748580e98c478da3ca26a32af7fc61f48b6af5f66f5ebe70bb130c09dbae23450262ac8b933985a8fc382b9c28086db9dfb068ce9b83b3357481ae4a4a10951f20d8e92e7cd489bc4948b831943db65be3836dc8e01ced7c998af18b375ef5a136e64a447c942f8c29a22fbf9c43c63c6a9c7a89343f525429025fac2d774cceb29141d0b2c5219f8fbdadb47cb488d28bf3d88470a1c031b6d49c49fb4004c73246651fb45f5d132b4cd45a136e257cd605be2518f0c65bef130cf16097828f8018753493b3665336d600d08760920a635f9c16e3dc656be8a8a6d42bf7473352cd3c3a094efb733c72f1f126b7d1a54499c08568c82fb0ea0171e792b7691700cc6a2cc536963cf70bf376ecb3a28aa8caf09fd9b5fac309f582c68bf5ed620edfce6814bf050726d36359489d9df6ecd320fc629cce5819ad54150c11b5e05bb72ef796b85c373a9294f5a1f08e488c1ef714916a91134a4d0e938cdbe6a43aadf6407ca3a7c5a54f1c9aab65cf070ce1da53967af0ec423a16b0ad5147b9dcbf4600cf8a362c9d74c0dbf19b12d8fe60bd8dcbf2ce618574dd9f23a50e6cee6929da447ac415c11fa7ee0ef602175635e40df95993f590e8b8bf7ee8ee152705c7c2eadae58dd3f87555f5de24773d3268fd76cd880a1590dab56a225867a402439d75cc3b1c412d11151a5609203c1f95a9aa53e6f3efa62fb5106e84ad9db91b971bcffe3ea193d3fec137980c3c06d0aead897676f9965efd24d16687eb4c113f65aa874d85f04844dc5441f1888d5a2ffe3287c2f7ec12f050746629273ee7ae196187382710a71aa4c00ad4b5e14a83435d45938bc36041285bfd98510201a09eed07066d2549cb026245bc8304f36ffacfb19a3d7f04d437b00a670d9a4e58535c20cf290ab9df33ca4536016c7a7b48da33084e0dd14b716c9bb135431dc98cb32153e7901c467597f6f0292189a2c200bbd190ca3cb44b31977e63d68f49926a9a7949ea51d72bcf0b023e3f22b5d5c3ce303c23f43a6a436b&access_code=AVBX39JH80CI28XBIC&return_url=http://192.168.1.226:5173



https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=0368cd42403ce4a75a8b38b66b71e7ce376a489b7175fe0c11d5dea4402a3deeacf9051666298b947df0c02bfaad0a91c30382e54bbccf50903b2f252ff78ad4eccc183b4c7e807de4ed5e4e603c5fffd351ef8262b2946bf4abe098b7d01a6426c6cea955b8f0dad78ec1e9138af1ee838450c283c33319fb4d0e739bed922ced9ffb4445a118255ddd333a17e28274ab18ef325920bb51ca16fa8f06147ad28d65ca3e07d2862d3b459a59de2997df0a9a1eb34f945de5131ca579997fcc74e147edb5b817c8bf25b423187e6da2bdf0a06707c52f93c01aaf845e50bd744d7110e3362343c7dca708398bb49be8a05b241b9af327ab6b0b6c09ca57db7627320659db5b1e3c1474c1ae9535ea87b79e1013a0d87e2c0b106ac5bc50c1e89bd13fa65954ed43139ab11695403d8df45b7cf52a271c34d9f1e73825db32ea52ed236c73d4adfe1bcf132db6b39ffc8fdcacf3518ecaadcf6061e424c495fc8b3f3b39c61de5dfa5908e7d916dd8137294d960461f739a3f39680755826f78911f343a013f1d548608f731f2f3b822b69c197ddbd0e9a2235716ccc3ba757b98b69ef0986be1c4cfed65efecf65bca33fe5a8a6242d2412c862b1247598eb71865a59316be8971880a229f771f5a3dece5508a50b4498545a4c63276830fc1b0567331dc42e81979b2f469ecd8480cca453c4fdedb29a04b97161869fab8e5d1fa9eac9854af0098c130b3aa93c7d9246931aedc7702f9ca3e2b743644f7b441b2b08c3e27c20546e5ec28949fa3133aa0e3d4501b95afb730e46e8b2ecba8a778e6794b56092ee6d52fb383670988fb2915611a7936b0e7060b58f715121598291a5ae5341376b333dde64df040e0b7b3569afabd60b6e52b79473c7bf7163eefaf983af7c20cc730c4441c28ce87d362d90136372214cf7a06f182f4abec51c5618a789344252f434e802f10c037bbbe85cc042a305e51ff220e1c3fa5243b999f44397b91f6d2e6df946c7b0a23e6a7f66054ae3df2b8c682e493c346a79987a364b3875d978176d02acb68c6c73943c09ef5476d9025b3117bb94419a48c482fc4e7d928e1587700e031a385b4ced4969fa8d59b03fdd3e5bd2608574a4ef543b0b7ff107667077c265fd2198622350aaf8636f92cde470303275f65297820284f45975ade118c051bcae5a2c297cf71611814e9eceaa9108e2e4065fd7f893cfc67f497209bd85085b110d241c920ce9a0c55b71d0cff76e948528255043e6e7c047e73cddbd369dc8367970d7e78a54f8b0d3cce2cd90d988db9e48bc0ac315f20abf9b815e2d0b7840edcca9521867a842b3c62524facc4bffd603a28eef5d1eb86484b0f42da483d8f87d8ce1bdb29677532290793e0455e9c2c670a81b637ffec25499a18b6326e1b7a4a7a86f09c06557466da330363bb6178e5b9df7ca4e056e0cd0b185e046ba052558730c2a4f64a7766ecdb5739bf58b6d6e24168d5eb96c68a5a866e774b30d1865272635fb03b43b48e5dc4437d1f1b498da35d7582532aa0d360c39932c9c98fdb4fc3022e539288aac9847310aaaa7d1c11218be544504e1a3db5fa8788e33a8a208235914154ae82c66eb69991c5b384396230c776068bcf62008dda021c9f14c76dd9c0fbfac3811fba9d7935214cc31012a8ad03fe6d55d5416775bf194ac70f56acf1f932ae0188dfcb41d0f3e7054d104745d0f0bc469a3de3a2875f1f624c45afc56fb16a6e85ffd80aba032edbb1242213a8f31160462d56fb15fc41120c17f75c1db6bfcb4c4ec25f66dc494d806fabe86b6ee5e0fa91986b73d3a30258f73ba8fa6955c5f86b94b366db62170694035c7096f56674cb965d85780d1f3ecadcc2073bad917bb82a38a04421d50562363bfe04563bba9769d954a3a742b4102c019c004c45d9c6e965044bcb02ac47e938459e444e8aa296fd2c1a8cd4b5f52c62de0e616ea6e644e8bf09dc062444f1e635647b176d536fd6ab411a1f5e557b9a187847f62ba869947a5f3e6a3c97ffe802b4fe66ee9aaf59d6a7abbd8872b853b44ab89aedc439ad6511424ef944b6b545c9018ccc88a92a53addfdb64225e9e31bdad3e152a6b33ab98c83151381762721369ca35302204b20a421eddfed4e03be63f62e5a0dbfd64d664f5cdf15e9a0b84ea33766319732f29a9b9d11ff1866770ae4a4aa305d4788a6f6d6d1abe587ca3973b0b19bb87e1f2706236e43604c406b45cd7f7357e19e6d0855a7e87ec8383394e5d2c9d62a8f84c36784d3d45eb9a55506d79ab696e8204a1ab903436859904578d0c4a245c1d5935e9cffcd2320aea3c27aa2c4a9c7cefc1aad8b9affe8c6c1bb6e46551a2e32698e2ba69666b0926777e512217c57ed8e9126543efc0efba42e46e076d779bae09cb4cb20274e952b58452dd2ccbd17f6bb25e659c978e8e03dcbbf7c177c24c58abe6661d0cd95bd2989d00be23cbdded33256c4bf280e253a358eb588da7728f5d9629c78de56a6b0a3fe6410f48f136ad54ebfd340fee3d2ee46b1dfc5e6788e64d38172bf36fc908be3d995c0bd57bfcca0ed1afff248be21d6f4a1a8bf8dc4e69db7fc35f1942ff9d778007fbe9a97ad9085fea8f155b20cf2842ed6051c50f70f66a77c5885ba21cce937e9fc40b1b6fb81a1eec0e0628f7bee4f8a38ad8efdb9b412c877652e81c7db906c28a41efaa48aa1872eab0cdf357c33f26afce6e43e867f99dd08209b85e75ff4ae465f7a99cadaa71b7e3c5311a6c4d57fab53904d0cd4cf7893b795b1932b6e05bcefeb9ee78bdcead786655d610578952ac63f177dff0bd76dd1f9c8f8e135fb81f179b346e223e0d9177361abd357336c6&access_code=AVWW41LF79BA22WWAB&return_url=http://192.168.1.226:5173




Timeout

https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=f86f41478d2d0d9456f5c34e9256b5c435929a91472dbfcb6483dc48c7932c7951a274c1f78449d9972dbdcb62053724eda7398e1a70ab190e1a6bd6a66d9867c6b333863292cc7f08939c394faa1d4216e239d3094b305a1d63eaddc5eb34dd29fe365fb6c9aa8c684302ae35b9b43be90cc5201497173b6f03c19f0983b331ad04578db3e1b486b2f456785c1dede0acf64971163972a2e84ee0fad88da742992d66f04af8e9ba428f0357bf33474f72f62e51b55ed27b73a33130403644cd3cb7cb3823820587dbc77c1625c5eedf5bf52865ada9b2c1d7bbd9cd9d54fe5d0d2e122e20713d1cd0ad492cc1c3256f769b2fc133d65bb5015d9fb3f4bc8f8c7118bae8afcbda19cddc89c348ef3f6f62d9c6a978fbe9a096f3f98912af92a971ed83c263eef10166701b4e509a141a0a1bf046c09f4b1b8e439617c8524e73ec494f553d848ff5bfc6c10652b9a0354ee8da59138e80535d0d28e73020421ca48e22c04f2b4377ed91345ab3f56529b3146d72138f30a60e16f5d37d93f751ed6684127437ac179d39dbdc5d69d48c35a5ad6ed1f858f240f324eb66fafcd307ef225c209961f63bf4ce6928fb4b582f32d8cf2fabf01d7b1a3d478f744b724bd33fdc34a6b7a4deb78a0050a0da8575c6a06802d367b6411569e9f8137a58bdd6d5cd945b6230daa226a7f47926f15213886d6720991b120b5f15e16ae9b523fa3462a853923ffc9522dbeecab35518aecb61d8c31abca3d6b2a9835b04378b5a69e7cf24da42071c2242555c2d90aaf6a97a10fbbf4e7d03a5748e0fefd439bfe210ac8380e2f801d5d7b9cc7da04db1d7838e97b3f0abef0dedf059a39cb6ff353fe8aa082b45108fe45caf0e10a1e5df68ebc08554406b2d2991de3469caa1d6b0f34554194d9558b7a6532755e9d429989b890843c19aa8118c511194e818721fb395fb8ebf526c47bba5031fc9b44f6a184da8ca4b90cb9007ba1b495446faf56c353350f5e936ccbf8ae4806ebe0fc972d10716b8142a6542e920c2c9aec0c409a2841eb1a30e8ae8962c306dcdbd34bd9714f522b6a1aa13be740bd3ddffe47238c6acf51114a4850b179034f043520f0df400ff73042035fa07a0fddd21e04aca9e7bff4d80d80c2f285f51528267d3577fcf02fa6563cc6ffd850df0d5e9042c207ffb9af99bf02fcb57febab124e15d2b3b42fe38e11dd9d95a1d4d838fa325bd321d395d39070c60789e479c891d5daa18513d34cda44389a3216acdd1b377c27953bd84f615a1184491d322be3e6ab4fbd937fe7b433d8e9247e772f74230b157a6df94eb00d74aef95e2c9d2f100cfbc3da0b8f7414f4793507a57e4d30bb128f2c375a8688bc5027c226be65ca3da7f5751d1bf868746c4283e99acef124f476e1328cced73b21b698b46ec55d6c14377395fec346acf7b6ef0ae9efec000e0b4287251a1213a84f24ef11a524c75888c14c78e5a7852f7e167ae4c5c2d656a6180a1ad4e4221c291abe609ad20b1ecdb5bfbe589ba4397327b142b19cfe222aa44be4529a06bf4d69628ddf5dc31abffd593d39c78aeb638ecfc1f88f4836569a5c0852f6a7442ef0fc71f2cfe952945492d480655d30b52993c4a1a47031b6eb80ac89e935a7b408eaaf209af0536feaeb0f84f44819969c679c7cd2f3b0fe32f42d05f7694b5650bd34eda01b1cf50d1f32a4e72ba99951641fae16ea8d1784c75cd217ff8036d88cff02ef06fc8bb6ad227247876889b6104730171b68c59a9a563fb21434878f244a2cb244f854fedca62825e830020dc4001b09d77347245743eaa18eadc829ea8190c16171ccef9e27ed10c5eeb51109476ba3d568742e2d5b7e2eae3560a51ce0285fd8f483e0d08f56d0adbffb5c48f007b827896038eba9c2753f5dcccf5a6c603a32979c1b009b4bad692e9e10e42f352257f9b5648064039a24882639618ebeaad7526b6a3ff3a5e6f7b44b41ce1405a6706df6294962b51dac448c5fee1a0f587236ac589cc59ae1fd70236f34d571e36764ae2a787e262f75883937eb421c9de982daba7f786d1735d61a03c7290b916b2a968b53d45e82ac664f893847a2ec662ece0acec7663acdc8a40d7b253931538c481ae82c119d2e87db5325a0b0bf8bd4a1aa35e91fcd388f4de2397af5e9244680048672db420fd61e2549d2c52288c3963dc2e72d08ffac6ac4276220022815e5f8c9a72f9c4d0bc23912a7761ca8a0a3f4a8bdc1423cf6f0a6f5f28baf0afb9a66a6db969edc651bcc678fb81474e858b6fd6471ca33df2780cacc453dd665d2baf21756247eca4d6041e9509d07082a59ccda3c016adcd4ac570fd834a81e9f7cd2f5d9794f3ed7213b32c4395c70bbaf4e72f8c0c21f0eb9779da4793c89e20b14e3e6aa67787a88a35fccc4b125a2f778cb7e826fc3815ffcbf9641ca5b403b9e7ca74d1fbf28e0b744ae1c065fe927aeebc23d01ee4038a6c81fdf30084eda83fabefa860455ac0253d159039a9eaae3e790d9c3445947e6245a2d126667f93d7e7e2ab42692d4000d2202d40e26d3be11065d5920b64f742dd4f14ad7f664fd0e1293807c61110dc18e82d782edb37da8d25fa94f841e04069a726d9f4cf047a8e17cdccf0f4d1a1d7e0e947b8e5e4ae97a4d09e91323d90a1ae04aae8eed390cc1735244c44d3a4289ff683fa3bae7e7cdca0d30145ed38eabbaaba54c96aea2d805e81a1bfcbc45b3847880168d47bdb46582731e783b9bd67a5bf71bc3cd794c16e72cd2bb61fcfe2ecdeae2339b1ddc82358983d42e73adbe4dba221b2fdb69a3ce0993668d6f6e8d1a68243b20fa6d2e5ce7cf1a169884705eff1de3f992998590271ecba0484095ce9a3a519b19ffb0442e4c1d53b6083659a3a7678f7932f8fe56d0919171b825960cfbfaec78819064d512e4b836b6a2da4ccabafb159d2a31def7ae2ba613784bb14a25f1e3ffd1cbb2a373f5131d7cbeeb40fc3270b87b1291e&access_code=AVJH27GF97BP75HJPB&return_url=http://192.168.1.226:5173



https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=4c648062ac6ea7ed9eedc1454e32ec9ce4eae04c1a2e5f9ea6beec6874fa551c389a279f0b4d0c9005a7cdde254ac5a2c02549e5552de1e6b55a14e693fa5c87679057cf9e375ac7cb919e2f96d8cff042da20b5dece6af51cd80d584e6f5501e6ce0ce956ae9a2450b049cdc2651736bed6f00fe236344f1d7f879617252ae4182253d1084ca6c364d8ae4fe49c17c2e6b8a9bccbfa9d3ee18adba4c97de3433f1819ecad8b672ae73d3e86cdbdef48d48cf41eb53e4d74bf79afe9c49b364d1fc7ed21321593ac28e8d4314b87d30fd3dbfd8be6252351a0dea45b8d4fd57157f394e2d21184446153e4131ba006c6fdad59cb7cae96d5b9a126e729a6ffb6190964e8a60fdf1d78912949cf1497410db587fd0ed95aba898a23e53aa9b39e5143b46fd183a346b3404f97c548d9a85a9962d514d6d630074d6942c5416dd5300b8f2188641cb90d7def5234e17647fab6a1e95c72bb01d60fc788200cd40c8b0323a97fc2a0bbf78f2ad27ef16edfdc3049435a1b212791f89dcd026d7171fa7072d662369e3af86d8e0901e1cd369e597b227375de2dd959b50f46303845b79287040a17708debfdd50849321abb71b2989a5c4c981e055b26f86c8daf85ad5fadff40b8e23682aca5e66dd390037203ed31fd6f1135ba98fa3999231c0efceef75d7115c1e4b38e8bedefa692ffb8ec703e85eaffd42a0e59c3e8e24fe8bce2e30d529a5f23297684c2f247f56b7a6903020382a86880d7587a87ab2c8eb5dd73fe0b56ef822d6429ede04b4e7ea00ad7cec75dd88d8e597ebaa6d5ec5c3f8c97b558f425bf03890f75fc7b7a4793296602083be91ac24afe7d9c2f0f415187b5dffcd98cd52716ecb5c6900de389f00acd711fbfd0f94f20e1213ada1ecc6da8653b54232aa171a1d2d9f6b9c0fab7edaa1a4dd307a54a446e1838825c4cdbe42f0f4276192ed7e7b507b5d01b402a6b7aa63fde01bf1a959bd85b4a57b509c6a945c4565dac4972b06886586a6ebb232d28a535cb5ef141c034778f10301f90e4e6300b8578294f4ea1b56935d4d28ec6cbb072b73c0362fac2be28c1bd9282b70a0d1792a6693f2c3be9483916c218a94e44fcb8daa658fb6126b1705d0f73d931a356bf29d4ad7bd7b496d74942f2ea42daecc34804190ac10bd22e5c39e54742b7d6d95b3a6e45eae512f84c228b09975afc600c31b0937831f7fcde09aecd7d55626a43336488223164a8907208a145f57ff4bd2c02668d2fdc11989479cf0dedec640cd3bbe3c82efb4df59f73680978b7137db6268d5468a4a042ccfe46291261b7aaf57857990ba3191d0e67d5f104198d14709778c80e631c994681befb1c4896a7d0e7becbe3ae5d7737ec8d1a4df48fbb2816e2bd5a8c4b31427b6546a064444be32ef40c399182a05812b8f57a1a5fca1c1c1cce875a26e8f8f3343bdc39d6096026d63e8002c094d85d6e50e911e6c4ed077522710d0afd2aa7940f27841ecb3f798e6143fb553f70a43f746c1b59bf4757ac9febc479377ff1d60360d3f85daf995213cdf5ee89ba05ee1b3174fd3aee890354b87f8485db683467b49377fe01599f3532d51250eb03bb5d4f0d562c223a5f742b8c45d58fc7115a4d46258b2a1487b7e2d3881971566dab3e80f35817d44e53a7d525465f26e889327312b0d70aa9604e17bc18a250d3e6432d5ac577547310136aba6d2673b78ce058d5b7994ed56ea89c0e235d4df900d1128e76aa383008752427da9e451671f2d64c772a03ac98a8ab0c2d73e394434a97be7dac712ab89f8c80abd88512315730d9a0361813498e5942b27f2d761d25f9eed0b6719dcb47bac95dbf2f9746c135a59714c3a7bd6808c3a35a05455558864324c5ca0c090205043fa2a03f636f3245b8acbb800e779619159cfce5634c4590c46fa419afd998869e4456a8c850f267c464e5f451ec85e12e2c922aaaa688fdaf070d91592e4e9afc42a3cbd03102618e864d9f4b972a696a81c7a666b74b0a2596b580c3cf82eed996d871b7f33445674fc5d7b1d1484724c5056bbdd7d864805267792e46b4ef39862e7ef9a911e5a0404c148f194d8275c242311b4179849011218a8d471d3332e2f6a8f85a7067cf696f6b3eabba284907764e91a2ca0f74e986149b903a08f1329c362ae16e3a045b955ca0051f3f637c2ed6182b97a1d9022e00b21df83a0e7399b1c7d25b353f0165acf08e842f737e40d7cdca748243e796d40b765c06f3889fc832d3435e53c8de412f141c5225ffece9c84d532dfbdd288f2e5066836a58568eeb03d8a853b26c394ff4cc60e6322203190f2f9269ea3075b0d3a337a2e45f3fd4105899e42d484e2ba31650d48bb11e6f2b093fa0ef2d7fa7689d5de38a5c160e313b0ecd2dbc9ab32a8976a06f43f28c93e4ac7f1e75598362637d8552936f8594a2f18e908b3ce492ae4bfde0073111610598e935876f7690bf7b2ccb72e897681d8f928a6a427006f46d94b6635373bb1a28b7f7313cfca1c9a13440061424fcbec86e02f47002d36bba22a91e15d98750aff129db0799581204c74d646d1d11ed1d0ddfb8bca610c08fa5dcdb84b5720b842a69689fa96f70a787d048de9815e424b12f47d95045f90b36825ac3af0b973495ae0d50faaf19c2195f2a8e53e8f46cab4973507862728e89091ccf23d7d420a4be550e67dc5e4df0dc001f8db822de6319fbbd94287aef3125027940ed7fcdc3a60e881042c61b34994fb32cb9aa5a1ccc14a5c44622d5c3292e9c611d96da8e5096556bee677534525fc3ba17ace555e9763bc4ddeecfbabef1a71df6925d25705eea0df76c4a8e5f6f49e94454fd470a351708fce6a0&access_code=AVET28GH11BN14TENB&return_url=http://192.168.1.226:5173







https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=4f747211b2d412a5781eb7756a07781d571d469b53d6c9a121264a9abc0db24d644f8144d1f8cef5dd70fe72446bf56e6ef2d9278afcfdfe8e11e024cd3f93b2b1ad1707327734ea79817c26b329cf733e95c8714ffe4e56ce37d774f5ac5fdf7ae9d6316724d6dbb71a18df7326a4a113e7e8cbdaa1a10ecba1ed1d44821053dae6e9c1df1bd757d4f94bfd8479d52e776e8b4b2d6b9672a069f49d24e00b53d229b6301119b4bed9af9dbf2969ddca4cdc1eefd5d2852d7ef283fa24f7791d47c0e7d3004f7c87e6cb52c7ab9bc3db666fd24dfad05a566a82a830a12c690af8d60d61591b0a53b0f9420b2471f4116fbe2094e559976659bfc28189709ba23769da0114f7546928578c3304f28ddbcf21881104149099c9be89aa20840b5f9afa343a3cda8bf46b1a9131361dfafd6287e7a5912aff8a88ef9249015a0a81ab2b8293b1ebbb4d045cbca0156ad53e59bdb779bfe29e29564499b56404f1b30291a1259f11b0350b725f00a2517cc9304fa46b334da8e88c4646ae2de52ebd817cb440cf9edce732f9e6a37d2f307b110143fc1afd8ba4ccf8ebeb9e451d7fd649a8900ecc9a18dbd42b10d07e6ef5388515730b92d55a169bc5563cb0039d8d7f40c57e5b801ed5341a0d2bb8688b3693f76c8056d51f51b6085583b031d6c839c326d56bdb3ef04e443a5a72cf9ece525722e4f060bd72cc90c1a21cf67c2b323b7621e756e62058e9d2590a9fb5b8ab3cd8ab92e788da0c72d5edd5d23134e437bc6c076c4f436b2c99215a6792ccaab3c6b7a87822cdfb71975be85bda569549b76f8ddff296a1b31ebf8293b0ae467460a62f9a25c943a52de4e49d117ed0c18ef6f7844164c9dab1829754581be94836762835d58e4a3a0eb06755fbc5d66944464b1ce428d89954de398601a175b8c65e31f7c2dc01ac3a1556b31ff6a1bf05a04364c6998d4d44ff8aff688981cd38c26c851eecb22d8b95100010c37f72dc1d6f3ea78eb29d0322684ab33c4e094a5625cc03d2f5d14c712fe53f2af068869a7c4c33c515eee1c70a8bede95ad25068b67d3db1f937cecc671dc27918e6c16b276c95331ff4ea66211c5a5a5a9da318a2ac542b0b86052082e3d5edcf075b4a5569540d23668c1849bb20174d7814473285aec07eba5d5d5d1bec476ab56b272b4275f3465a4f6cb13a2838497960a0d9a0cf007491dde5597008f0c9b1fc8b1ff8f0aa4d3a22207d72500184f9d276f7b032f699b5e0227f37a6022ac3cc8ad99a905ea73fcaa3666f2b0b9911d64eaa1b4a1689f7dc73fe8dca41e5ea4fd3deea1a9805b57f2e8f872a249909c74c1fc3df954e1450244bd1761533fb82615c711978b03592ee5c67dcf5b5679523ffca8af912e4b7f450fa23475cf4a0b311066e4c6d0eb434619dc8765d076bcb91c630f3bfba2daff267440ebf9a822df252df86fa5a2c72e82562858f9ae2970d07225da3adb9ec358b9fe762dde91d970d7952d560d8bd42f66b4442b493597fef2328ea48d4d1e38a75b03f12ba3b269f7b33592f2158be40906b067563b29408671385c4af101ee07810efa901ebb885073861e4093de7dead9209ccdf253e77771a2188a899a98809335d1d20b173a620395e91b525aeab47bcd1e4b8a2b4bc68dbce57032e7c619a3b584780dd0e2f6f84f7053c68735764f5dd5f1f8d5bf62b6af27d2bb571ae859d5e3f16312d6ad00700e096127286e28f9de6aa1b3c6a4124cdd75b383cbd0df2e10429590516c0a5c1e30b43181207bda49e750582215cc2f4bc29efc9ab970526d057c8e7bd4031f163f2d17847dd3aa2487715b692f111575ae5339943b354dfe82cd4099ee6e1038ab1802d76f59a0e7ea81dacd7b88f9df0e46d2e4028bb72b3f9a07eb9ca35830b38ab49d6507eccc19b8be5cee907cd28e2a9f80ea19c4e169f997983eec8a4fc63bd4719876d26f5b1986e9b7c43f2501b4c1fb4996f59489aa199f552b4cf08e8e1e8a377e21bb3871abe39b95b447781be27a4964e968785f550bbf68ff75c8fb6bc54162ff172ec4e24a38bf63bae9215dd936f16fbe608f0d6eeac8a2942fdd1fde663cb7b6f72ace148720d208a2517c3205e760c2ac42f5d8f2105ee26e21dc2d1cdd43bbcc62bc779b8fa444101c6c6b5addd3bbb1449399a36b15a558686f63fa52c5ff70174619081ee524743adfc258f6202304af1a686819085b339fbcfdf491dd3dea2829230d2d8f860413445d62880584fb07b2301f6cc0f37a62587edf4bd16bfe11fed7adccd4c10f1d2ef33480f3cfd1f076dba08cca1b879509ed2fd2f261c9099e8b846537184f373cbf8389a876a77957d136bd5d46d6709f8c60b2de126d50a269644d8801dd01ed8fbd23f11cfd4485787ca7387fea328fc67161471a8d1ecc936ed09e2352831315ab4c2c763fa2c4c43ee172619c57a8f96bcbed34e834c6de96c43134beb8893f3c273f34b99b8a0afa9eeb1eedb9cd1c3f4dbf0c43e7114606dc5db19b5f5ffda285c1c6f4df6c4a008c061fa7e947fadf9f9cbee175272cad44c55cf5075d37ea1cf01043196ca67601102e8809e7ae1ae4cfce9fe425a25d4a449a014364861592ef0f9423fe5b316ce5865008a9773fe4cb12eea2da5e11831fe21d784e3c16a8b6a82b955282f0b25af6a4f5336f6077c4f81fc50101ac41d28055c7a813ee7dff283c9250c6801563dd1a435936dccb1a42073b55449bbea511919bd97da4dee19f59b60bd640ed8170aa987157c6fff3b8d795a84141f756030ddecc5b736b5a90b14403c28228b00d46a9bd8ea290e4da7353225f564922db76b2c8c0ae31553d990ea8c36c289b1fc8695557aca1c8b0f015a7b4f6c559703d7adeea2959ef16edeee7c3de6583aa72498b5863078274aa73b4795e3be6c425f221e78213b4f2bdb07f2902675f0a6e59325c447bb2ccbe876f80b35dfa59d02d79f716fe6a36852c1c64ea7452c6df99beafbe4&access_code=AVTB27EL10BO27BTOB&return_url=http://192.168.1.226:5173



https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=be1b4dd3f95365529e836d2e42a53f291cfbd7f8b3d5844d4fde951789c6ec194afab2a9e8e639a3adc9b4a924a3241d12d9457f7225da869fbc6bb101a434964e9637b76ba60f12afb7615e154ad11823493ad1f6aa006fd1bae7206a82eb475f6e7f9f22050e2d17bb1edd94e12cd16a1bc6c4da426121401532fae8cfd53c45d6e43e6bba48899c59b4c611780b0d013c04214e0b5c4f9ebe48264480db7b0220692e0113aa7db9dcb45836b45187cd40c32ec1dad2f861880b983ab9b8a4e766a8c5cbff47f251021c42f9f51df3a268ca307ef458a79f70135b044ab7d5d8c04bd9f06dbfe9442795f555a207b7cdf385868a69ba48143a6cdacd3a7d45d763f15828d939973a041f75783a56d9fbbdc638f2e61149afff72cdd6cf6981b07d94a78a3d5636ad505cba6b9bdb49ed89bceb65b9f64f163302f8222da4d8535cb32b753015bc918b8db4265e1dad8f2907bafbf143d5ccd3c438cf6358d3c003c659c8774c4c3b208f6cc0fb899bf4f8b6649b1d36f47fcc0f2e9c49ad4441bc3f5e5dad32dcf1e56f2008df1a28d09c9ce3657b345756011cd62941cf9e53337f640d70bafa4fad3c3d105c3b2e56ee401317458fec9d359c9d1cac5b9682d8dd01c4bde8527645911fd325ccd8759021f76f978122d117d6752881a1e25a10d8ca2ecf2b0e28913fc07161c9249531cc1f9c84cc2134f91f62e1d3493aa83f2817144a5eaba4cd47d072a7ec70e50467c46a75d989518c54b35042cd18225ae3eaa0afe44f064fc9a4c25c9e0324c467b549c3ee11a4c08e6ed1e0a71a5d8bbe314b33eec84586328abda89d06c75bb7c6418e67f098a05ad8e871440f08ce50f17e6adff17422efb622018637c98755a505aff94fa76ef4b1ec4b78394600c56290c7e2aee59d716f2bcd7cc5cd030559b3b8735e724fcb42ee6213db4188e29d71728308e111ad43993b0b81337b57dbc7a0f02d569bb6639c8b924ac51af20db23cb59878addcd278b498da6a67022e1536201e284b58ae4ae9dca44d6d2fac3f5f5b8c7548265e07fb17782e7535b0a7292ba50a4942af77d5a53864d4ea7ef1ae82bb292a222084b9b5fb632e42502be910778180b941e3374b6fb798e6362584bd6d22c21b1a3040668cf06c5538c1b98e502c57adaf6426a600b73391fae2ebca91e62c0c753151fcbe2a284b89123c2841a04e4d499070301aae5437bb8c77f0a6b733ff029b1afb498b804cd2ba1da0df90582ca14cfbb4e50ceb0d74b36d61f3da36a1b70b2ad2dda0f369f8fed97381872f19d5dfdb838f60ace55f0d819c0964ebff74ba206ae69a1e724bfd7d8f674ab9e4616c6bb336ff5ec95500b7567fe9ffd92534d30c4a24725d8229167e691c7e68e8790a6b96d19ad812b2bc74574c2c87873c3699e512c8505cc70ee1a962029731ec0380d4f34ed44b17a8a5e5425c195b14a053abdd5474c240248b5b5d7d9160ff4509a4c2a6ec063ad0d0073676973ecfa8ab8ba1305371c42f4a81622a326c5b21a3457a42cfbc6d46a82d6a5208aed8dc5fa9244529829e7502a84a3c91ceb8fcff52e2559d351f8e9a650f338be4fb7ccb18b3e33fec28cf9b7eea0d1285198f43db583e982dfc29ec58e130832f4a3143576d6005ea2b5517d6e946002d3cd21cc68e1aacd11932fc58babf38569c9c05310f5c972e6a2b3582ee6dd3c5befe563e5ebc7ff32796f16bade652b3f022964f051c882a63d31b03eaf908e4e787bd08adf8f3cac044b357bc96bae674028ef8ce54fe40b34a27730c63f9f1a704365972404bfc89affb7d8714d21ef0252322605128a7cf549a73537a7bc55154184b65245a0916d51df63eabc4e97f37051a949461adaaafc6ebe6002f9e3bbbcf2b11fc0583df5d520fd3c00abb013c6456ee94ca4659659f9afae6f9434c0ca1c6c37f70c04a7d7eb317822f3ed50e619a95a88b68d9dae4479c956b3b2d247ecd6a9bea66ce360119cf7a8bac8c5ea040c9c52e53908929682d81c1c2c5a032abbe077a66178fad3315a18ea5d59dcb19240e65fbe01539859ae0c6bddbfa9ab573568f139f843b596162e553e96d28cb4bf7404e4e4797cc648622d83a6a7ad71aa95402a5714ae8092c6c94b057f48db9793cc599de9985497b3700862587753d7b0ba1af10919054ce085c8de6002f79f0a79fdc6765b0899a6200345145ed390e82ba7d3873e811add1e077976b7df24094c1e7e1ce8cfca04a32b71a8922c833a014129eb72e6e2447ca0c34f6d88f2dbcf6cccdf8138d217f0d45055b12d9cfee81d2c89f5f0000ab78070aa478bbd3e534e989dc8fb4ac34fe7ccc4751a9f1ea0d5c8c07344a7e7452e4aeb3443ad07e9bd71a75fc769e18c051bb750fef8b14a71e04fc18a3aad543230112d94fb2c815410342bd284857acd3e51948b2cfd748ac6b403959916b2dde9edf055a7d6f7fd5eb7c2162c4a966762c8cb46a0b8afb5c94759113ccc75d3a96ae5643fdb5396e557fe8eda51dce23e264280a5fea255922947da6db834aa15701dbd0c237822768d79859a155473e602bf3c45e04ecaf4717fab5e5407dc69edffe0811720d82d4a365bc05ad2e56a5c7b66b7d83cf57aae8f3dc5da437abdd5240b7480f3a38b05700613fe0ed9978056cf458b15d300f3c2dfcd76f0c1fc052e95ffb7d2813db682768358d5a178e4d2e4db3b44c8d5fbd9c75ad610ca6ba1caf39a7ae1790955a8b9cb87029c05d75015b615ff494a5434a454c0671b8c53caeacb537ccbd42b34c3c665b536dcb316f90617b82d5e566503258d4fd038e0ce33825da4717b6929427a441f27ac135cf0754028f62585167aaad4cad50599b8c40ecdefa7ec7aab2ff7dc78a9e365e84010ad262e081803b7b128a414a598fde149c2ad42bbc9c7d669326651593f55490ee8d48a3b3206b374b37856b99be0c446f467af562438da1a41e08c8f21d81ff0a463dc7355462bae53185cf99c1ad&access_code=AVKL41KE39BJ91LKJB&return_url=http://192.168.1.226:5173


INHOUSE Flow:

https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=c630af55db40ade2d25c8370e29bf948d776beafae625a7b7f8ce5c11f26103edf2f95b1f2c57f47490f8460d9e61f1f5f9a56f01158ac7aefee6ad7252b1635fbefc4d0b6d572c7f31b4f8f25896b78745eb8e71ded4995efd14386c5ab3b63169b9f70789d81f195d5ce353930804dea22ac4cce5f1d69a8a7842682c5be07095d4241c75fa5334c3dcf3adb02fb871312dce18a84e2f5a037e05addc91647963ab9df1742907aefe58d2e44d35d6ae298c0cb97c761edabd0726a9a27a8f39ead968ce11e07cce458f03243160a6bae5590d065882e4de8bd839c722b91caeb7055ea161f0c363f3c1010647d1a3ae18ef11b93f419aa47a16bed6755abf58886b72af86be373582dcd322e637f9b94e1a538b7c79df9cb57fcfda056a6aef84e88e6a1a4debdc3206958b9913a4a4f8172b83623d39658104a88f8a900f053ae40342f5ef2b0ad9293a8a3d19f4ef7eb1f7726178c7dc5b57e9cb6ba76b2ab5a1813b0ae9a1579c9045fdc66581b0374a3adf58b53a26aaf0d662fd1c53d15ce41952fb276db63642eeac449bdc33bd9a93c7ca80dbaf03fafec9834256520eba5c5170e7176600cf2d6d4e23a2691a753467239308a30d1ff271920a21fafd7881c3395f764e518284a8d729669b5619331af41b9c0f8a30b587dc28d24c106b9cb8db1eec96378cd87dc1b28d732ac32c3cf22009af72514c47e38c476e1f8382ae066e659f4aefb5d8e8e60087b78993371a26190b037c3d5681a46358a6eecc71f53c413c70858a3e844054810b3d9b77ea03aceb99f1c619eccd40f44de21dc678a60888ee78d7770f998f2b27d1a285d9f9da456b417956232ae29f1c4102d1e23b1e6b4756ddc7e724ff7a32e0c61184764186ab3e5cb41da768f18b705e6dd393f2589a5e6fe405139e86149025e2b01815737595378dbca6b727e96c32bfe45768f90872af6b1da8338dee59222f93aa5abbf3a975253469a888ff0f96f4dd19903fd4f10347317dcf05670fd65fe728fe6ed97385fc9cea07d7dc179404c2131b146093c6e3395b00a234f3ea5a476b9692c43c7c88fb08304347a3fc5f62f3e0e01350f768b2b9bd487ed06b9054e068ead3ffc950c78ebd128a2409dafad56e98731dab211644adc71a51790e5fb9b4377faae4d7d9884992b5d26c5cc048c084f23ec4ffeece7f3993bb004ad9c37bc8d5014882160fda775547927046b9a18c24557b5a72a9bcd8847e10959840022751df5fdf3caffed3fd65c39932a705acd1b9060b6bb4ff440e12b89513cd57ed9d716321985b53ba067fa3d557a830f0e2901ab650c81257d7be4c8c5ae7a5c82d7c0adbdeae34009351885952c82513ff5f92f24328a29abfe2f1d41f57c14f845149dcdcb3070685c587dec880a30dd1efcdf464550e6882fe55c0b015333157063454c483329a39a15aa7b890b538cfaf4a5ce720fca856e5dd45388f3141dcd704c0419a79bae41dd1201ee160cbdfaef64964e893c4fc4774a2510162ed1f23d46769d53397a34b8482b5ab49f4164b56137358a0be19849ee26145612e81125182fa97dcd49136c527b63c66aed662eca4078c0626c6919df049d74f5d37e1c0ab9b840354c63e8240913125a4d749fa964d283734b53aceeb452408f59aefc7b526626af04bc0e04bbf1a23f52cb2debe4ac42db9dc6f417dd1f7d64b02f8afcb2ff40eb8fd119a07367d8b80d598d217decd4e0431a82876b745ef596e0ee68b4c3e7f3c46ea67986a1a5eb729c75d86c1899c67616c47c4e27b508d8b2bc3d684aa71e7692316000d5a6b2445c9bee6c0b95375600405af9f75cb0e6f63021b6974df0bc37acc242b8762461efb6f28a1935408fbce16d27ef5a5477df068dc22b50d20f1d2235b1cb9eaf4d62c488c3eb406137b8873ae33d37ca638e966c51dd600dae18fa6ec70bc69f6144586abaa1492f38118b479bdde711ccc6f785315496188841d6ff7a9bee213ced851d72bcc890ca986b27978025cd45fe3d502a7adf114d15b32403d1ebf971299ee706268f468a969ecd82d47972a09977dee2c50626af91b3f17f06e3724393b8a66e31523bc1dfbdacb23b710404f2a831b3510f1846ff55c9e7298042a962dd8e64b1e9105b37c6034db4bc09caa003aa7c0374ef069d19a616c29e901668df2c74fc193e5326f82b5b98f24d45fb4a5e2c22d0426e6bfca3c2f4aea2d274245abf6f3a7e116d1455511d2b523f94f861a89e24a4b615a7da8231e5cbd71942a7d4609f4ff8aae1450797a306dffd5331e4f92a908143a13774f8f0e8765c824bc4bd2ef96857fd69e7ac32878ba645405289e232241a14549fa55550ef1f6cc84467b0cfd07934ce3b68bf094fb358c619fe9ca5ac5725b7e506449e1deb6329b69d47f0e8247c5022e524c49eda456c94b7dfda35322233ed1cc681e5771e62e577bbb0697102bb6cd40196cd23cf4936884c841f86b90dab83b7642891598230c27c607a06c6b731fda37a17c4b1d4f9438776b7a614c18cf026a38b7d9c831a134a7864a3554140ba026f3f6a120ac8ef9d1ee2439f43b2fcd00487926072d1a6c9901e8311930ff6afcaf023812dc85ff96246b82ab1b5397003a5cadaa38ce6dd5b53302a1649f61c1faca1a9b15913c58bff026105a96d7faaf262ade52538b499137556a85ffa9f8756e53328d3ef34c27d2873d67a14732e52db9fcb4173d187386725849ecd8f614b071f07747ba2f7b5920067f12c83e09bb5c0a544f1bf7b2d3716863319ade29f433ccf76cbb5b7e03386028743d0a0da9fc1893b86f8c0034ab7e351330fe68680fa705bb3e20b49611dd65b35742f8bfb9012ace821f2fa2d7f5060c8ec0da20c6fdfc1dfe4dc806a114189439f150d0750d2cc4c49c398d8a373ae06ec03016a71384a01f0ff5e80115268fca14453697f6eda062b7c1b706e0393b526ee97a76ce24277a105dcad05e7a2d862a9b484d90fa24b7c84&access_code=AVBW28HA42CL57WBLC&return_url=http://localhost:5173/



MPGS Flow : 

https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=fc0f4f22132165ce55a907b07a1dd5cf1b5e22293d39979cef1a822f65e732250323c9f83a53da9f5a082a7efc379f3ef3428fd7965323f98ed31f1d5cc5acb4db7b2f0a883844528efed5349709bb9c80790aa6da837b448b3e17f2abd5265548e393dd1c947ed1deb788794424e7eee93ddef6969c44f439031f8845262e379e06f28559e73bcdfa6d875e1eba4e38fd7d9ffd4d11b2c9e0ac27dd39c640941e600d00266f037af2f3599b5befe468afdf0dca6fbae67fbf9614dc05411e3d4cb3ba67eee51d63d53964dd420d40010475378b74ffe21b0a93b19efb9ad23d8cba3be1d5041c9412d78c8310e89b97e0474d5e295cc1f0474ff9bbe2f4037208f721379010cc7878b9d39a211b85ecf0ea80035cd55d73891cd4b90b189527cb58bf9c0417e7fd28fcd341cdf7f1c19723d19ebb4314b4724fbe50b935981e31f9223446e283848226c4933f4cc8726ffffd3f7584e72c373ffdc7c24e30367ff6ef9439e4dc25c446725c54faef028a622a4c7643849aa48bcf415ffacc424c4cd04364954352f1a50c307161a6137ef6081a1fe2665e06771be27f86caea50fc1708fed27bc33aac611d25e107f69106310eb66066b879472fb397f89534149f062929c3a9f98257e331e1c18db48c3e600cb03dd03028194f3d646f1440816a146746e9761ea2aa417d3259cc3606fbd9d659d4317f0aa532b5f28d8251409c33cf6228ad0fd53024e97a2cbc3443ba154b11bee86890a41dac6a66ccd21ab8c349abe1fa35a46fc6f4ac4ea52f4fe77ecbadfbf9530a18c4fa6700946ed8b58d46c4e9c01159c5620b83bb482b5e31be8fc90719c05424d7b408cfd95eb24c92f525fd24763920e9f56561af7482904143b7145649a3542b0731ce3b3dd7d894a256084e1b6d0815f275880c0499c5b2a065be53a9be1c5015b7706f85684b713c05d8ce66ca2bb365578ff71344ef30091838a0efad522a10ef807679041841f8c72d280228aa57630484bf6f97c520388df0227ceaf1a45ff61c4e55722b45a9ffbc39930fa61de86fb882e7c218f74f9033f1673bacc0343c959f5a94de4d72faf38a8cd0ec4c8b00b2fbe68c157f02777479d043393c5df154102a6f2ef3615150116faed0ac4d8d537957d4435aa832748241fa0a4e7778e40857861f9b1702613d291f40ad7930bfe66d38a17562e3b8e0cb054e967c0d773f787de4890139046d112d50b5699e5e29609bec9862ba81ea7c4d60eb61aefc274cec39940b7aaddaac3ab4c528615fdbb190274259ee2ca1f97dbc8b23f1e15696b86457c12824686671be2c0e7baf60bded7b953e19fc9fd7df47023e778f058654da725a1484f28d5544bc7e0aa55d1ce888df647eefcf08779f359f2fa20715cf49388d2797cad1d26fca28a0b5062ff0d053357b9a0ec56c09cdfd1cece38b6baa6d760940e56207f9b228df866305b7611c46c789accacb38625c051e772d8ed7a964758c25ea888ff1b4cc685cc934e2f1a37912aaaa713577f6c6c084f91376614faea4c8d96f23a0c89001d42a819a852e9848dc32bbcf11d4ae7fa33b83dc32c043e073f7c4c5268c2c4b6643645d6afc7e43331c5f617a50ec95389403fbb81dd3053a87cd05cc72afeaa5c49df861ba4cf2deb8c96b3004a7fe8a6d25891c3ea5dec463b6ffce5d6ebc4d6d3c1891d28521dcf6cbd97074433b0de0eab1654e59d49780436507d6701776ae5330e3300812d9912daa5e638a07ad67735ea50c8958908c4ffa0d5d2bcc52cdb649d2476f2308f25dce07b14d88743a2d141026e38261f7c766a69b06986cc3888aecf589d4ac5425368cc7e6af2978373500776e30ac137cb7a91edd2aefb32580930b73b3049569ac7528422abd9a32297d3802eae5ec2706d2ac2509c596aa65bc9f297e266df03ab57b8e50a60f20fbf6d9734976f7fbbee40ae62f0cc9337183c7b80c4b87caa303863b1a37ece35a3629352cc9e274aa85362d5fc66672cd532b7e97f34851715afe1770534ca30b67b899d6701d9d665b7f1518f8bbb6727509830d8ac31fa38b6d16676f11569f8b648df91d8ea189e3e33fbd5b7aa4a0f6c948dded6cd69b479197fcf7866cf03207b3a5202e57e79f41683efb20f2029ccc166a8af3437ffd90087b0367b762fb1bfc2004ffc37fe0d1859771fda3dab37b1cfba95ddaee6300cd09cd001c531618154b25f9ad2e80a3c984cd0024fd6a4a58b2f71e1527f88f2f353adb6d6a91eb9b5830ff3bebf10442d11886331650f04ac7f3f0f071c0b3e5f12e7ebf59a0d07b4ea42d8d102562fc7b4d3547f85394aafd4a109695fc992f1ab2aebd19c3cbf7b867337d18d5f57bd949437ab1a3d4602fa602f9351d964c2f7b133f7cf633d84d1f9addc23cb54a6cdc294b90df152a70f3ee7ecacf2bfe8e4ff3ba820698b74a6704dbb048a7aa6f4433bd4c355a1aad65265ad6fefaf803c070c7c09e69b341b1426b18ce493c54a9b365482d7784dccf1ae90836f51d413cca6090431123798ea443c2beb7e4af9740fd59cbc415adbf9d1175e20e2469e47308c6e1bd3c204f13513584c0096839025cdd67f33d5f3f8de6f62a04f6cbb9b6ec15e2ac3580e88fb54b52a4b3c7e08334e568f68f44b7be2b4597c7da844c562ba7344f80b26430a1cb3f857474ed6bf0cb37ccde4e458452f3f57f8507c8d3e12364e33574d6af030b7fe6c75f2656462c40a6c8fbf9c212222f5e4fb931453096b03677af25918dc840954ff09bca6dbc9bb046b7b33729f9eab883f5aaec0100419e97a6dc1c2f7317bc5465c03f8017ed73100211442b0549ee70e8cfe4db0ba4a35931cd37b0d795350c4a327237b7723a3c9aec7b15bcb0ee299ccb6e7cceb2ee3cc1027e75f576cd138c2eeda85112158d686bdf208f84982992cbc66c0fd53dc107b34b92c168f4e4e84086adf9a8ee0cf71b8efa5c00c5e1a30d7dd7dc42b23021329abd624221d62759fb&access_code=AVBX39JH80CI28XBIC&return_url=http://localhost:5173/



https://qasecure3.ccavenue.com/transaction/transaction.do?command=initiateTransactions&integration_type=&encRequest=be1b4dd3f95365529e836d2e42a53f291cfbd7f8b3d5844d4fde951789c6ec194afab2a9e8e639a3adc9b4a924a3241d12d9457f7225da869fbc6bb101a434964e9637b76ba60f12afb7615e154ad11823493ad1f6aa006fd1bae7206a82eb475f6e7f9f22050e2d17bb1edd94e12cd16a1bc6c4da426121401532fae8cfd53c45d6e43e6bba48899c59b4c611780b0d013c04214e0b5c4f9ebe48264480db7b0220692e0113aa7db9dcb45836b45187cd40c32ec1dad2f861880b983ab9b8a4e766a8c5cbff47f251021c42f9f51df3a268ca307ef458a79f70135b044ab7d5d8c04bd9f06dbfe9442795f555a207b7cdf385868a69ba48143a6cdacd3a7d45d763f15828d939973a041f75783a56d9fbbdc638f2e61149afff72cdd6cf6981b07d94a78a3d5636ad505cba6b9bdb49ed89bceb65b9f64f163302f8222da4d8535cb32b753015bc918b8db4265e1dad8f2907bafbf143d5ccd3c438cf6358d3c003c659c8774c4c3b208f6cc0fb899bf4f8b6649b1d36f47fcc0f2e9c49ad4441bc3f5e5dad32dcf1e56f2008df1a28d09c9ce3657b345756011cd62941cf9e53337f640d70bafa4fad3c3d105c3b2e56ee401317458fec9d359c9d1cac5b9682d8dd01c4bde8527645911fd325ccd8759021f76f978122d117d6752881a1e25a10d8ca2ecf2b0e28913fc07161c92429d003b8e1e27bc23ee2fc91cd1b3dae2d3b1cf08725d8b2a327b87ebb38e2d8932bfb12eb256e3b3fa0c92bd70224353b8000468c45dec204a327f34753acd46e40eccc402af02cf0334708fd74c67b3005ea8c73715ba539987261b7ffcad62c6127373b3227e65c5be78a87116ff77ba2b74d5ce669a32fbbf5fff46e6954868bd5dbf5d29c2bf60bcef8dead4da7755d79eba5ca8e2cc10a1edadf60fcba2c02d2a4313f86aabcce9f5184223eaccdf412c2a259c5bcf183becffcd26a1c45084080b96f0bf1da498873c7c41ef82ce2e93a1451a630a667270c48c85d540435c546ca378b8abb059cb5f25b8b9fddb9127ecb8a0e20425d74df57c6fac8161e60cd02ad0a8261bdadf8ba3948804d144faad51296027f8b1eff9f307020377a80b59b6ce83566e66d2b74055d4eab425f53f02878fcc69c4c99fef34e6a97585b6fc0e8da36a7fae2a9935fc0149096eb1156b138f6ce215fad426031ea6ea4ec33d5e2732643b0919fafa3ae02b7c24dcbfcfd19b831b471266391acd8f5097687bdc66bbee4b1423838576a05141ee332e66d5d0e06705dba0cf5c0ea14d8e95b2086155195331512b857fa44b3479e0f4edefe7fe260bbb5314de2e524e60d8699c39df8f164b089b13d10bc9e4fcf82eae025552d695b3f6866cf1e3d79d9e15eb3bfd49af5480ee8b6a924e9f81e66762fae150f52af9599f8db2e10e64735a734e861baeea7bfb701c9c021ddc9103db328ef152263e3eb26f62362c9b5bac6c0ca590ae30a015d6c4be3569253e2b33b237f2754055ba63914fc7765c1c0b6aca12e49089b52454c3027664e7d73d12a2dea4dc6261fa98d07a1ae2d02b0f061091c6b49ccd03d58f06949ebf3268a9ecb0151686d92bf72ba18307f04dd0eba915062ac278c19c3e34eba07dea79d9b3813d818071ab6a76a6c22934488bb1d5240eecfd665c17110419954621bd663b03e246dba6f84eab7f5fd20e23f6737f6c2493339712de8c1d74f1a2638d6043bb2cfb0f3505accfd0aa24227d5756e5f0c69ffd0326e1f235c156da5e6ff5139da63ccfc51f008959bfe08ade98de788e66dd6fe4d22957ee6df815d78979055bae80161dcc10a6ecf600de9356b5fa29328cb58da41dfe6f7fa35970a3c335bc2d9366d3068b0ef1017b5619e3419c97933b1b37e4d0b2f227de7c59ae089033a87b65620db42576de77bb85b8fcb4eb0a9651815b34b26ce59005dba6c0c5c861385b663a1565fa1afe5200bf97f8cf165b468011fd0c015b480b44689579159369f6e1d01e479bbdfc246edc34fb0ee6c68263a235b77a98de31d601fc4fd83804cca3e4a4f48960e6bd5f7fc599f3b52873965dafd53ad3e49de4d3368a83f6f6d3406b7ad2c4cbd79d79af9bd2b652b2b2adf90c90df8365d59ad8b034e02b3b11aa8d6ab7a9053ceb498c9d834d71da9ecc7aad81d434dfeffa143a966d3c35b4a5c7b9f3c8bf0cf6614e357cbf5e461dd06f51ac9ae79a9d84a69c9ee06f35bf7eabc485171c95e81f65238a6468128e53ae38b96996201ae5686303d7dc95ac315472a1172f944a18c026da4eb8fb8211520893ae90117784bac886d3deacd0a0e2fdb74fee92a85b21ced67c249d3f601c67dcf8af322a310deaa1e1324538448bfd71e1e8ed62fc9a35681b60315f93559128055228923b80d742c5132e1963e32d94d5954967dd9c7cff825b0bca1026d72ef98445e6e5e4645d286a1b5416f8e08a3063d868fc01bdb173e2ecbb4e6a51f7492587bbfe05dfbcc73026d1f6ad9d2233b48d70cbf97d5847c0aeaf5cf41319ab3ed6d0d7afb2974fa1e6c2cc7a720b4b516299ef58872010ffc5432c3d9cecba6b781bdbb263ff8fc0a42521060ffdbf528237fc06f70579ffa0003d763c398e6c6278aa8cba7141cbd0b4796b416fc3caa2d1b9854e178799209c31c3f00a3a636c5d5474fffedf7fd705be75a14ba0a33e55fed8288014479278328b1d059bdfaee3b208310efc6d2693c991f928b3b9c9b60df70d7e127978297f28b37cfbbd72c7d2789d7da95c4e4527486112d437a98ae6826cd7c6dd413ef80dedf943683f3e39fcee8398e813eba4d1cfe0cd4c2dce9c56099254232cb703972a5425238060c6c79a7b2be14740fe18571ab264491c1564e1dd98622e59578ae26a3630ca404b1f003bc4f41d1566a5afdea07ad870bb2de71997b8152b44afb537346a86b749fe54450106799b403ee9a83479e97f947a8ab9866da872c29c2e744ece9c51dc629ff3763c6bbd27bffa77f47&access_code=AVKL41KE39BJ91LKJB&return_url=http://localhost:5173/

data.iFrame

<body>		<iframe name="challenge-iframe" height="1000" width="1000"></iframe>  		<form action="https://securehdfc-acs2ui-b1-indmum-mumsif.hdfc.bank.in/v1/acs/services/browser/creq/L/8888/54116221-7a00-11f1-81cc-c3a0935fcd48" id="challenge-form" name="challenge-form" target="_parent" method="post">				<input type="hidden" id="creq" name="creq" value="eyJ0aHJlZURTU2VydmVyVHJhbnNJRCI6ImRhN2ExNjQ2LTcxNTktNDRkZC05MTE2LThlOGIxNzU5MzI1MiIsImFjc1RyYW5zSUQiOiI1NDExNjIyMS03YTAwLTExZjEtODFjYy1jM2EwOTM1ZmNkNDgiLCJjaGFsbGVuZ2VXaW5kb3dTaXplIjoiMDUiLCJtZXNzYWdlVHlwZSI6IkNSZXEiLCJtZXNzYWdlVmVyc2lvbiI6IjIuMi4wIn0">			</form>	<script language="javascript" src="https://qasecure3.ccavenue.com/scripts/challengeIframe.js" type="text/javascript"></script></body>


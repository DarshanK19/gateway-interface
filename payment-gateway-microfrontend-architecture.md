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


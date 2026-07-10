# Trans Template 3.0

React/Vite hosted checkout interface for session-driven payment journeys. The app restores a checkout session from the URL, displays merchant and order details, moves the user through contact, OTP, billing, shipping, payment selection, and result screens, and renders payment-specific components for UPI, Card, Netbanking, Wallet, EMI, E-NACH, NEFT/RTGS, Pay Later, and related methods.

## Quick Start

```bash
npm install
npm run dev
```

Open the app with a checkout request id:

```text
http://localhost:5173?session_id=demo-session
```

Supported request id query names:

```text
request_id
requestId
checkout_request_id
session_id
```

## Scripts

```bash
npm run dev          # development server
npm run dev:qa       # QA mode development server
npm run dev:prod     # production mode development server
npm run build        # production build
npm run build:dev    # development build
npm run build:qa     # QA build
npm run build:prod   # production build
npm run lint         # run ESLint
npm run preview      # preview build locally
npm run preview:qa   # preview QA build
npm run preview:prod # preview production build
```

## Environment

The app reads configuration from Vite environment variables:

```text
VITE_API_BASE
VITE_CHECKOUT_SESSION_PATH
VITE_SESSION_API_PATH
VITE_CHECKOUT_STATUS_PATH
VITE_USE_API_MOCKS
VITE_DEFAULT_OTP
VITE_BYPASS_DEFAULT_OTP
```

Common env files:

```text
.env.development
.env.qa
.env.production
.env.development.local
.env.qa.local
.env.production.local
```

## Tech Stack

- React 18 for UI.
- Vite for build and local development.
- TanStack React Query for API/server state.
- TanStack query persister for short-lived sessionStorage query cache.
- Zustand for checkout state.
- React Hook Form for forms and validation.
- Sass/SCSS for styling.

## Main Project Structure

```text
gateway-interface/
|-- README.md
|-- index.html
|-- package.json
|-- package-lock.json
|-- vite.config.js
|-- eslint.config.js
|-- payment-gateway-microfrontend-architecture.md
|-- public/
|   |-- images/
|   |-- svg/
|   |-- icons.svg
|   |-- favicon.svg
|   |-- robots.txt
|   `-- sitemap.xml
`-- src/
    |-- main.jsx
    |-- App.jsx
    |-- App.scss
    |-- App.js
    |-- App.css
    |-- index.css
    |-- api/
    |-- components/
    |-- config/
    |-- context/
    |-- data/
    |-- hooks/
    |-- payments/
    |-- steps/
    |-- store/
    |-- styles/
    `-- utils/
```

## Application Flow

1. `src/main.jsx` mounts the React app and imports global styles.
2. `src/App.jsx` reads the checkout request id from the URL.
3. `useSession` fetches and normalizes checkout session data.
4. `CheckoutProvider` stores session data, current step, pricing, payment state, UI config, language, timer, and modal state.
5. `StepRenderer` maps the current session state to the correct step component.
6. Step components submit user data through API helpers.
7. API responses update the checkout store through `setSessionData`.
8. `PaymentSelection` renders available payment methods.
9. `paymentRegistry` maps the selected method id to the correct payment component.
10. `Result` displays success, failure, or pending transaction status.

## Root Files

| File | Role |
| --- | --- |
| `index.html` | Browser HTML shell with the React root element. |
| `package.json` | Project scripts, dependencies, and metadata. |
| `package-lock.json` | Locked dependency versions for reproducible installs. |
| `vite.config.js` | Vite build and dev server configuration. |
| `eslint.config.js` | ESLint rules and lint setup. |
| `payment-gateway-microfrontend-architecture.md` | Architecture reference for the payment gateway microfrontend. |
| `README.md` | Developer guide and file role reference. |

## Source Entry Files

| File | Role |
| --- | --- |
| `src/main.jsx` | Main React entry point. Imports `src/styles/main.scss` and renders `<App />`. |
| `src/App.jsx` | Main app shell. Creates the React Query client, persists checkout session query data in `sessionStorage`, reads request id from URL, wraps providers, renders merchant info, step area, SVG sprite, and modal root. |
| `src/App.scss` | Layout styles for the main checkout wrapper. |
| `src/App.js` | Older/alternate app file kept in the repository. Current app uses `App.jsx`. |
| `src/App.css` | Older/auxiliary CSS file. |
| `src/index.css` | Older/auxiliary global CSS file. |

## API Layer

| File | Role |
| --- | --- |
| `src/api/client.js` | Shared GET/POST API wrapper. Builds session URLs, includes credentials, parses API responses, throws readable errors, and returns mock responses when `VITE_USE_API_MOCKS=true`. |
| `src/api/oneClick.js` | One-click checkout API helper. Builds validate/verify customer payloads, validates required fields, logs debug details, and calls one-click customer endpoints. |

## State and Context

| File | Role |
| --- | --- |
| `src/context/CheckoutContext.jsx` | Primary checkout store. Holds session id, session data, current step, selected payment method, pricing, offers, language, timer, modal state, and checkout actions. |
| `src/store/stepStore.js` | Older global Zustand step store. Currently retained for compatibility and used by the result/status flow. |

## Hooks

| File | Role |
| --- | --- |
| `src/hooks/useSession.js` | Fetches checkout session and status with React Query. Normalizes backend fields into the frontend session shape and preserves previous important fields when later responses are partial. |
| `src/hooks/useLabels.js` | Reads current language and UI labels from checkout state and returns translated labels with defaults. |
| `src/hooks/useRealtimeService.js` | Payment status tracking helper. Attempts WebSocket tracking and falls back to polling. Updates checkout state when status changes. |

## Configuration

| File | Role |
| --- | --- |
| `src/config/sessionConfig.js` | Central UI defaults for merchant data, order data, languages, payment methods, UPI apps, banks, wallets, and other checkout lists. Also includes helpers for dynamic API-driven values. |

## Utilities

| File | Role |
| --- | --- |
| `src/utils/sessionConfigHelpers.js` | Helper functions around `sessionConfig`. Resolves asset URLs, returns default/allowed payment methods, returns lead icons for payment methods, and formats default country data. |
| `src/utils/paymentRegistry.js` | Maps payment method ids such as `CARD`, `UPI`, `NETBANKING`, `WALLET`, `EMI`, `NEFT_RTGS`, and `ENACH` to React payment components. |
| `src/utils/checkoutStepRules.js` | Contains checkout navigation rules. Reads one-click, billing, and shipping settings and decides the next/previous step. |
| `src/utils/poller.js` | Generic async polling helper. Repeats a function until validation passes or max attempts are reached. |

## Checkout Steps

| File/Folder | Role |
| --- | --- |
| `src/steps/Contact/Contact.jsx` | Contact step. Collects mobile/email, handles country selection, validates input, performs one-click customer validation when enabled, and moves to the next configured step. |
| `src/steps/OTP/OTP.jsx` | OTP step. Handles six-digit OTP input, resend timer, optional default OTP bypass, one-click verification, normal OTP verification, and next-step routing. |
| `src/steps/Billing/Billing.jsx` | Billing step. Collects billing details and submits them before moving to shipping or payment selection. |
| `src/steps/Billing/BillingAddressForm.jsx` | Billing address form UI. |
| `src/steps/Billing/BillingAddressList.jsx` | Billing address list/saved address UI. |
| `src/steps/Billing/CountryPickerModal.jsx` | Country picker modal used by billing/address flows. |
| `src/steps/Billing/GstInformationModal.jsx` | GST information modal used in billing. |
| `src/steps/Billing/billingValidation.js` | Billing form validation rules. |
| `src/steps/Billing/billingUtils.js` | Billing helper functions. |
| `src/steps/Shipping/Shipping.jsx` | Shipping step. Collects shipping/delivery details and moves to payment selection. |
| `src/steps/Shipping/ShippingAddressForm.jsx` | Shipping address form UI. |
| `src/steps/Shipping/ShippingAddressList.jsx` | Shipping address list/saved address UI. |
| `src/steps/PaymentSelection/PaymentSelection.jsx` | Payment selection step. Fetches available methods, shows method list, stores the selected method, and renders the matched payment component from `paymentRegistry`. |
| `src/steps/PaymentSelection/PaymentSelection.scss` | Styles for the payment method list and payment selection layout. |
| `src/steps/Result/Result.jsx` | Final transaction status screen. Fetches latest status and shows success, failure, or pending UI with amount/order/transaction details. |
| `src/steps/Result/Result.scss` | Result screen styling. |
| `src/steps/shared/steps.scss` | Shared step styles for forms and checkout screens. |

## Payment Method Components

| File/Folder | Role |
| --- | --- |
| `src/payments/Card/Card.jsx` | Card payment UI and card payment submission. |
| `src/payments/UPI/UPI.jsx` | UPI payment UI for UPI app/VPA style interactions. |
| `src/payments/UPI/upi-jsp-match.scss` | UPI style overrides matching legacy JSP layout. |
| `src/payments/Netbanking/Netbanking.jsx` | Netbanking bank selection and payment submission UI. |
| `src/payments/Netbanking/Netbanking.scss` | Netbanking styles. |
| `src/payments/Wallet/Wallet.jsx` | Wallet selection and wallet payment UI. |
| `src/payments/EMI/EMI.jsx` | EMI payment UI and EMI option handling. |
| `src/payments/ENach/ENach.jsx` | E-NACH/e-mandate payment UI. |
| `src/payments/PayLater/PayLater.jsx` | Pay Later/BNPL payment UI. |
| `src/payments/PaymentMethodPlaceholder/PaymentMethodPlaceholder.jsx` | Generic placeholder/payment shell for methods that do not yet have a full custom screen. |
| `src/payments/shared/payments.scss` | Shared payment method styles. |

## Shared Components

| File/Folder | Role |
| --- | --- |
| `src/components/StepRenderer/StepRenderer.jsx` | Main step orchestrator. Maps session states to step components and handles step back navigation. |
| `src/components/StepRenderer/StepRenderer.scss` | Styles for step renderer states such as expired and processing. |
| `src/components/CheckoutHeader/CheckoutHeader.jsx` | Header used inside checkout steps with title/back behavior. |
| `src/components/CheckoutSummary/CheckoutSummary.jsx` | Order summary display component. |
| `src/components/FooterAmount/FooterAmount.jsx` | Footer amount display used near checkout actions. |
| `src/components/ClosePaymentButton/ClosePaymentButton.jsx` | Close/cancel checkout button. |
| `src/components/Loader/Loader.jsx` | Reusable loading UI. |
| `src/components/Loader/Loader.scss` | Loader styles. |
| `src/components/Error/Error.jsx` | Reusable error UI with optional retry action. |
| `src/components/Error/Error.scss` | Error styles. |
| `src/components/ThemeProvider/ThemeProvider.jsx` | Applies theme/UI configuration around the checkout app. |
| `src/components/SvgSprite/SvgSprite.jsx` | Injects reusable SVG symbols into the DOM. |
| `src/components/OffersPanel/OffersPanel.jsx` | Offer/coupon panel UI. |
| `src/components/OffersPanel/OffersPanel.scss` | Offer panel styles. |
| `src/components/StepWrapper/StepWrapper.jsx` | Shared step wrapper component. |
| `src/components/StepWrapper/StepWrapper.scss` | Step wrapper styles. |
| `src/components/payment/NeftRtgsStep/NeftRtgsStep.jsx` | NEFT/RTGS payment method component, registered as `NEFT_RTGS`. |

## Modals

| File/Folder | Role |
| --- | --- |
| `src/components/Modals/BaseModal/BaseModal.jsx` | Base modal shell used by specific modals. |
| `src/components/Modals/BaseModal/BaseModal.scss` | Base modal styles. |
| `src/components/Modals/ModalRoot/ModalRoot.jsx` | Global modal renderer connected to checkout modal state. |
| `src/components/Modals/modalTypes.js` | Modal type constants. |
| `src/components/Modals/modalRegistry.js` | Maps modal types to modal components. |
| `src/components/Modals/OrderSummaryModal/OrderSummaryModal.jsx` | Order summary modal. |
| `src/components/Modals/OrderSummaryModal/OrderSummaryModal.scss` | Order summary modal styles. |
| `src/components/Modals/PaymentCancellationModal/PaymentCancellationModal.jsx` | Payment cancellation confirmation modal. |
| `src/components/Modals/PaymentCancellationModal/PaymentCancellationModal.scss` | Cancellation modal styles. |

## Merchant Info Components

| File/Folder | Role |
| --- | --- |
| `src/components/MerchantInfo/MerchantInfo/MerchantInfo.jsx` | Left-side merchant information container. |
| `src/components/MerchantInfo/MerchantInfo/MerchantInfo.scss` | Merchant information container styles. |
| `src/components/MerchantInfo/MerchantHeader/MerchantHeader.jsx` | Merchant header with logo/name. |
| `src/components/MerchantInfo/MerchantHeader/MerchantHeader.scss` | Merchant header styles. |
| `src/components/MerchantInfo/MerchantFooter/MerchantFooter.jsx` | Merchant footer/trust/support area. |
| `src/components/MerchantInfo/MerchantFooter/MerchantFooter.scss` | Merchant footer styles. |
| `src/components/MerchantInfo/OrderInfo/OrderInfo.jsx` | Order id, booking id, and amount information. |
| `src/components/MerchantInfo/OrderInfo/OrderInfo.scss` | Order info styles. |
| `src/components/MerchantInfo/OrderSummaryPreview/OrderSummaryPreview.jsx` | Compact order summary preview. |
| `src/components/MerchantInfo/OrderSummaryPreview/OrderSummaryPreview.scss` | Order summary preview styles. |
| `src/components/MerchantInfo/CouponCTA/CouponCTA.jsx` | Coupon/offer call-to-action. |
| `src/components/MerchantInfo/CouponCTA/CouponCTA.scss` | Coupon CTA styles. |
| `src/components/MerchantInfo/DefaultPaymentArtwork/DefaultPaymentArtwork.jsx` | Default visual artwork for the merchant/payment panel. |

## Data Files

| File | Role |
| --- | --- |
| `src/data/countries.json` | Country and dial-code list used by contact/address country selectors. |
| `src/data/ccavenueResponse.json` | Sample/static CCAvenue response data for development or reference. |

## Styles

| File/Folder | Role |
| --- | --- |
| `src/styles/main.scss` | Main global stylesheet imported by `main.jsx`. |
| `src/styles/_variables.scss` | Shared SCSS variables. |
| `src/styles/neft-rtgs.scss` | NEFT/RTGS-specific styles. |
| `src/styles/jsp/` | Legacy JSP-compatible SCSS partials, compiled CSS, and source maps used for checkout UI parity. |

## Public Assets

| Folder/File | Role |
| --- | --- |
| `public/images/` | Bitmap assets such as payment status images, logos, sample QR images, and legacy checkout images. |
| `public/svg/` | SVG assets for payment methods, cards, UPI apps, wallets, netbanking banks, flags, EMI, and icons. |
| `public/icons.svg` | Shared SVG icon sprite file. |
| `public/favicon.svg` | Browser favicon. |
| `public/robots.txt` | Static crawler rules. |
| `public/sitemap.xml` | Static sitemap. |

## Supported Step States

`StepRenderer` currently supports these checkout state values:

```text
CONTACT
OTP
OTP_VERIFICATION
BILLING
SHIPPING
PAYMENT_SELECTION
AWAITING_PAYMENT
PROCESSING
SUCCESS
FAILURE
EXPIRED
```

Backend responses should return a compatible `state` or status value, or be normalized in `src/hooks/useSession.js`.

## Adding a New Payment Method

1. Add display metadata in `src/config/sessionConfig.js` under `paymentMethods`.
2. Create the payment UI under `src/payments/<MethodName>/`.
3. Register the method id in `src/utils/paymentRegistry.js`.
4. Add required icons/assets under `public/svg/` or `public/images/`.
5. Ensure the backend returns the method id in `/session/:id/payment-methods`, or include it in local defaults for development.

## Changing Checkout Step Flow

1. Update step decisions in `src/utils/checkoutStepRules.js`.
2. Update the state-to-component map in `src/components/StepRenderer/StepRenderer.jsx`.
3. Ensure API responses update `state` through `setSessionData`.
4. Remember that `CheckoutContext` merges partial API responses with existing session data.

## Security Notes

- Treat all frontend state as user-editable.
- Do not trust frontend values for amount, order id, payment status, allowed methods, or step state.
- Backend must validate session id, amount, currency, payment method, order ownership, OTP, and final payment status.
- Keep payment/session API responses out of public caches.
- Keep `VITE_USE_API_MOCKS=false` and OTP bypass disabled in production.

## Caching Notes

- Cache Vite hashed JS/CSS/assets for a long time using HTTP cache headers.
- Keep `index.html` as `no-cache` or `must-revalidate` so users get the latest bundle.
- Do not cache checkout/session/payment API responses publicly.
- Cookies are not used for application file caching.
- Use a service worker only if there is a clear PWA requirement, and never cache payment/session API data in it..

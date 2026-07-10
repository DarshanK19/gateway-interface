# Comprehensive Function-by-Function Logic Flow: Card Payment Module

This document provides a highly detailed, line-by-line explanation of every single function, state variable, and API call involved in the card payment lifecycle, organized chronologically.

---

## Step 1: Hook Initialization & Context Setup
When the checkout page mounts, the `useCard.js` hook initializes the environment.

### Function: `useCard({ sessionId, onBack })`
* **File:** `useCard.js`
* **Purpose:** The main hook that acts as the orchestrator.
* **Logic & Variables Initialized:**
  * **`useCheckoutStore()`:** Accesses the global Zustand store to fetch `sessionData` and the `updateSession` mutator.
  * **`trackingId`:** Extracted via `getCardTrackingId(sessionData)`.
  * **`isVaultEnabled`:** Evaluated via `getSettingVault(sessionData) === 'Y'`.
  * **Form States:** `cardNumber`, `expiry`, `cvv`, `name`, `saveCard` (boolean), `otp`, `selectedSavedCard` (defaults to first saved card).
  * **API States:** `cardApiBrand` (brand string from API), `cardTypeDetails` (full response object from API), `lastValidatedBin` & `lastValidatedCardNumber` (prevents duplicate API requests).
  * **UI/Flow States:** `cardFlowStep` (tracks UI loader state: 'idle', 'confirming', 'status-loader'), `responseStatus` & `paymentResult` (tracks final bank verdict).

### Function: `getCardTrackingId`, `getSettingVault`, `getSettingSeamlessIntegration`
* **File:** `api/card.js`
* **Purpose:** Safely extracts configurations from the backend session payload.
* **Logic:** Uses the `pickFirst(...values)` utility to hunt for keys. For example, `getCardTrackingId` looks for `sessionData.trackingId`, then `sessionData.tracking_id`. If nothing is found, it returns an empty string. `getSettingVault` looks for `settingVault`, `setting_vault`, or `vault` and strictly converts the result to uppercase (`.toUpperCase()`).

### Function: `pickFirst(...values)` & `isPresent(value)`
* **File:** `api/card.js`
* **Logic:** `isPresent` checks if a value is not undefined, null, or an empty string. `pickFirst` uses `values.find(isPresent)` to return the first valid argument from a list.

---

## Step 2: User Input & Real-Time Formatting
As the user types into the input fields, real-time formatters intercept the keystrokes.

### Function: `handleCardNumberChange(value)`
* **File:** `useCard.js`
* **Purpose:** The master controller for the card number input field.
* **Logic (Step-by-step):**
  1. **Format Input:** Calls `formatCardNumber(value)`.
  2. **Extract Digits:** Strips formatting `nextDigits = nextCardNumber.replace(/\D/g, '')`.
  3. **Extract BIN:** Calls `getCardBinNumber(nextDigits)` to get the first 9 digits.
  4. **State Update:** Updates `cardNumber` state and clears global `error`.
  5. **Error Memory Cleanup:** Checks if the newly typed string matches the `invalidBinError` or `invalidCardTypeError` memory. If the user changed the number, it clears the specific `cardNumber` field error allowing them to continue typing.
  6. **Smart Focus:** Detects if the card is Amex (starts with 34/37), Diners (30/36/38), or standard. Determines max length (15, 14, 16). If `nextDigits.length === maxLen` AND `isValidCardNumber()` returns true, it triggers `expiryRef.current?.focus()` to automatically move the cursor to the Expiry input.
  7. **API Memory Wipe:** If the user backspaces below 9 digits, it resets `cardApiBrand` and `lastValidatedBin`. If below 13 digits, it resets `cardTypeDetails`, `lastValidatedCardNumber`, and `hasEmiPlans`.
  8. **Trigger API (BIN):** If `nextDigits.length === 9` and it hasn't been validated yet (`nextBin !== lastValidatedBin`), it sets `lastValidatedBin` and calls `cardBinMutation.mutate()`.
  9. **Trigger API (Type):** If `nextDigits.length >= 13`, mathematically valid, and hasn't been validated yet, it sets `lastValidatedCardNumber` and calls `cardTypeMutation.mutate()`.

### Function: `formatCardNumber(val)` & `formatExpiry(val)`
* **File:** `useCard.js`
* **Logic:** 
  * `formatCardNumber`: `val.replace(/\D/g, '').slice(0, 20).replace(/(.{4})/g, '$1 ').trim()`. Strips non-digits, limits to 20, inserts a space every 4 digits.
  * `formatExpiry`: Strips non-digits. If length >= 3, inserts a slash: `${digits.slice(0, 2)}/${digits.slice(2, 4)}`.

---

## Step 3: Background Validation (React Query Mutations)
Triggered silently by `handleCardNumberChange`.

### `cardBinMutation` (React Query)
* **File:** `useCard.js`
* **Mutation Function:** Calls `validateCardBin` from `api/card.js`.
* **On Success:** Updates `cardApiBrand` with `data.cardBrand` or `data.cardName`. Clears `invalidBinError`. Deletes `cardNumber` from the `fieldErrors` state.
* **On Error:** Clears `cardApiBrand`. Sets `invalidBinError`. Updates `fieldErrors.cardNumber` with the error message.

### `cardTypeMutation` (React Query)
* **File:** `useCard.js`
* **Mutation Function:** Calls `validateCardType` from `api/card.js`.
* **On Success:** Saves the full payload to `cardTypeDetails`. Sets `hasEmiPlans` to true if the backend returns `emiEnabled === 'Y'` or populates the `plans` array. Clears `invalidCardTypeError`.
* **On Error:** Nullifies `cardTypeDetails`. Sets `invalidCardTypeError`.

### API Wrappers: `validateCardBin`, `validateCardType`, `unwrapCardResponse`, `getCardApiErrorMessage`
* **File:** `api/card.js`
* **Logic:** `validateCardBin` and `validateCardType` execute `client.post()`. The raw response is piped into `unwrapCardResponse(response)`. 
* **`unwrapCardResponse` logic:** Checks if `response?.success === false`. If true, it calls `getCardApiErrorMessage(response)` (which hunts for `error.message` or `error.errorDescription`) and `throw new Error()` to trigger the React Query `onError` block. Otherwise, it returns `response.data`.

---

## Step 4: Submission & Pre-Flight Validation
Triggered when the user clicks the "Pay Now" button.

### Function: `handleSubmit(e)`
* **File:** `useCard.js`
* **Logic (Step-by-step):**
  1. Calls `e.preventDefault()` to stop browser page refresh.
  2. Clears the global `error` state.
  3. Checks if `trackingId` exists. If not, sets error "Missing tracking id" and halts.
  4. **Vault Flow:** If `isVaultEnabled && selectedSavedCard && !isAddNewCardMode`:
     * Checks if the saved card is international and needs a CVV using `isValidInternationalCvv`. If true, opens `InternationalCardModal` and halts.
     * Calls `validateSavedCard()`. If it returns false, halts.
     * Calls `submitUpdateTransaction()`.
  5. **New Card Flow:**
     * Calls `validateNewCard()`. If it returns false, halts.
     * Checks if `cardBinMutation.isPending` or `cardTypeMutation.isPending`. If true, sets error "Please wait while we validate your card" and halts.
     * Calls `submitUpdateTransaction()`.

### Function: `validateNewCard()`
* **File:** `useCard.js`
* **Logic:** Instantiates a `nextErrors` object.
  1. Checks if the current BIN/Card matches the stored `invalidBinError` or `invalidCardTypeError`.
  2. Calls `isValidCardNumber()`. If false, adds 'Enter a valid card number' to errors.
  3. Calls `isValidExpiry()`. If false, adds 'Enter a valid expiry date'.
  4. Calls `isValidCvv()`. If false, adds 'Enter a valid 3-digit/4-digit CVV'.
  5. Checks name via regex (`/^[A-Za-z][A-Za-z .'-]{1,}$/`).
  6. Calls `setFieldErrors(nextErrors)`. Returns `true` if the object is empty.

### Function: `isValidCardNumber(value)`
* **File:** `useCard.js`
* **Logic:** The **Luhn Algorithm**. Strips non-digits. Checks if length is 13-20. Initializes `sum = 0` and `shouldDouble = false`. Loops backwards from the last digit. If `shouldDouble` is true, multiplies digit by 2 (subtracts 9 if result > 9). Adds to `sum`. Flips `shouldDouble`. Returns `true` if `sum % 10 === 0`.

### Function: `isValidExpiry(value)`
* **File:** `useCard.js`
* **Logic:** Strips non-digits. Extracts month (digits 1-2) and year (digits 3-4 + 2000). Checks if month is 1-12. Creates a Javascript `Date` object: `new Date(year, month, 0, 23, 59, 59, 999)`. Returns `true` if this date is `>= new Date()` (meaning it hasn't expired yet).

### Function: `isValidCvv(value)` & `isAmexCard()`
* **File:** `useCard.js`
* **Logic:** `isAmexCard` checks if `getDisplayCardType()` equals 'amex'. `isValidCvv` checks `^\d{4}$` for Amex, or `^\d{3}$` for standard cards.

---

## Step 5: Payload Assembly & Network Execution

### Function: `submitUpdateTransaction()`
* **File:** `useCard.js`
* **Logic:** Wipes previous `redirectUrl` and `bankPageHtml`. Sets `cardFlowStep = 'confirming'` to show loaders. Calls `buildCardBankPayload()` and passes the result into `mutation.mutate()`.

### Function: `buildCardBankPayload(sessionOverride)`
* **File:** `useCard.js`
* **Logic:** Gathers `latestSessionData`, `latestTrackingId`, `cardDigits`, and `cardBinNumber`. Determines if the transaction is Vault or New Card to select the appropriate brand/issuer details. Calls `buildUpdateTransactionPayload` from `api/card.js`.

### Function: `buildUpdateTransactionPayload({ sessionData, trackingId, ...cardData })`
* **File:** `api/card.js`
* **Logic:** This function constructs the fully dynamic payload required by the backend. It dynamically maps properties from the `sessionData` (e.g. `customerId`, `merchantOrderNo`, `netAmt`), ensuring proper numeric casting for specific fields. Crucially, it takes the raw card values (`cardNumber`, `cvvNumber`, `expiryMonth`, `expiryYear`), processes them, and securely encrypts them into Base64 format using `jsencrypt` and the `VITE_RSA_PUBLIC_KEY` before appending them to the payload.

### `mutation` (React Query for `updateTransaction`)
* **File:** `useCard.js`
* **Mutation Function:** Calls `updateTransaction` (which hits `/updateTransaction` and pipes through `unwrapCardResponse`).
* **On Error:** Sets `cardFlowStep = 'idle'` and sets global `error`.
* **On Success:** 
  1. Calls `updateSession` to mutate global Context to `state: 'PROCESSING'` and `payment.status: 'BANK_REDIRECT'`.
  2. Extracts URL via `getBankRedirectUrl(data)` and HTML via `getBankPageHtml(data)`.
  3. If HTML exists: Tries to create a Blob URL (`URL.createObjectURL(new Blob([bankHtml], { type: 'text/html' }))`) and assigns `window.location.assign`. If Blob fails, uses `window.document.write(bankHtml)`.
  4. If URL exists: Executes `window.location.assign(bankUrl)`.

---

## Step 6: Bank Authentication (3D-Secure Mock & OTP)

### Function: `startCardBankFlow()` & `openExternalCardWindow()`
* **File:** `useCard.js`
* **Purpose:** A mocked developer flow for simulating an external 3D-secure popup window.
* **Logic:** 
  * `startCardBankFlow` sets `showOTP = false`, `cardFlowStep = 'confirming'`, `responseStatus = 'processing'`, and calls `openExternalCardWindow()`.
  * `openExternalCardWindow` executes `window.open('', 'cardExternalPayment', 'width=726...')`. It uses `externalWindow.document.write()` to inject a massive string of HTML into the popup. This HTML renders a loading spinner and debug buttons ("if Successful Payment", "if unsuccessful Payment") which execute `window.opener.postMessage` when clicked.

### Function: `handleExternalPaymentStatus(status)` & `closePaymentResult()`
* **File:** `useCard.js`
* **Logic:** 
  * A `useEffect` listens for the `message` event from the popup window.
  * A secondary `setInterval` checks `window.localStorage.getItem('card-payment-status')` every 250ms as a fallback.
  * When a status is found, `handleExternalPaymentStatus` executes `externalCardWindowRef.current?.close()`, sets `responseStatus = status`, `paymentResult = status`, and `cardFlowStep = 'status-loader'`.
  * `closePaymentResult` executes cleanup: destroys the external window reference, removes legacy DOM nodes (`card-jsp-response-modal`), removes the `wallet-result-active` body class, resets states, and triggers `onBack()` if successful.

### Inline OTP Flow (`validateOtp`, `otpMutation`, `resendCardOtp`)
* **File:** `useCard.js`
* **Logic:** If the bank demands an inline OTP instead of a redirect.
  * `validateOtp` ensures the input passes `/^\d{4,8}$/`.
  * `otpMutation` posts to `/verify-payment-otp`. It contains a backdoor: if `SHOULD_BYPASS_DEFAULT_OTP` is true and the input matches `DEFAULT_PAYMENT_OTP`, it returns a hardcoded mock success object bypassing the API. On success, it calls `startCardBankFlow()`.
  * `resendCardOtp` clears the OTP state and temporarily switches `cardOtpStage` from 'entry' to 'sending' for 1200ms to simulate network delay.

---

## Step 7: Legacy UI Overlay Integration
### `useCardPaymentResponse` Hook integration
* **File:** `useCard.js` (Invoked near the end of the hook)
* **Logic:** It is passed the `paymentResult` and `responseStatus` determined by `handleExternalPaymentStatus`. This hook bypasses React's virtual DOM completely. It imperatively creates and appends HTML elements using vanilla JavaScript to render the legacy JSP final receipt overlay on top of the screen.

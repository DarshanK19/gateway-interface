# Session Timeout & Redirection Flow Documentation

This document explains the step-by-step technical lifecycle, code architecture, and API synchronization flow implemented inside `SessionExpired.jsx` (`/src/components/ErrorPages/SessionExpired/SessionExpired.jsx`) to handle session expiration and automatic payment gateway redirection (`/api/sessionTimeOuts`).

---

## 1. High-Level Architecture & Flow Diagram

When a transaction session times out (e.g., after 15 minutes of inactivity on the checkout page or when explicitly triggered by the merchant gateway), the application renders the `SessionExpired` component. 

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant SE as SessionExpired Component
    participant API as /api/sessionTimeOuts Backend
    participant DOM as Hidden Redirection Form
    participant Merchant as Merchant Return URL (POST)

    SE->>SE: Component Mounts & Starts 10s Countdown Timer
    SE->>API: Trigger sessionTimeOuts({ trackingId, settingTransPageTemplate, paymentOption })
    Note over SE,API: Promise stored in apiPromiseRef to prevent race conditions
    API-->>SE: Returns 200 OK with { encRequest, merchantOrderNo, accessCode, returnUrl }
    SE->>SE: Extract fields via findDeepKey() and pickFirst()
    SE->>DOM: Directly sync input values (encResp, orderNo, accessCode)
    
    alt Countdown Hits 0 OR User Clicks "Redirect Automatically"
        SE->>SE: handleRedirect() invoked
        SE->>SE: Check if apiPromiseRef is still pending (Await if needed)
        SE->>DOM: Final payload precedence check & update input values
        DOM->>Merchant: Browser submits <form method="POST"> to returnUrl
    end
```

---

## 2. Step-by-Step Code Execution Flow

### Phase 1: Component Mounting & Network API Trigger (`useEffect`)
When `SessionExpired` mounts, it extracts the current checkout state (`trackingId`, `sessionId`, `selectedPaymentMethod`) from the `Zustand` store (`useCheckoutStore`) and fires the session timeout API request (`/api/sessionTimeOuts`).

#### Key Architectural Highlights:
- **`apiCalledRef` Guard:** Ensures the network request is triggered exactly **once** across re-renders.
- **`apiPromiseRef` Storage:** Storing the active API promise directly inside `apiPromiseRef.current` ensures that if the redirection triggers prior to the API completing, the redirect handler (`handleRedirect`) can `await` the existing promise rather than failing or submitting empty data.
- **Payment Option Code Mapping:** Maps the selected payment method (`CARD`, `UPI`, `NETBANKING`, etc.) to the exact option codes expected by the transaction API (`OPTCRDC`, `OPTUPI`, `OPTNBK`).

```javascript
useEffect(() => {
  if (apiCalledRef.current) return;

  let isMounted = true;
  const triggerTimeoutApi = async () => {
    try {
      const trackingIdRaw =
        sessionData?.trackingId || sessionData?.tracking_id || sessionId || '';

      const METHOD_TO_OPTION_MAP = {
        CARD: 'OPTCRDC',
        NETBANKING: 'OPTNBK',
        UPI: 'OPTUPI',
        WALLET: 'OPTWLT',
        EMI: 'OPTEMI',
        NEFT_RTGS: 'OPTNEFT',
        ENACH: 'OPTNACH',
        PAY_LATER: 'OPTPL',
      };

      const paymentOption =
        activeCardDetails?.payOptType ||
        sessionData?.paymentOption ||
        METHOD_TO_OPTION_MAP[selectedPaymentMethod] ||
        'OPTCRDC';

      const settingTransPageTemplate =
        sessionData?.settingTransPageTemplate || '3.0';

      if (trackingIdRaw) {
        apiCalledRef.current = true;
        // Store API promise in ref to guarantee synchronization across race conditions
        apiPromiseRef.current = sessionTimeOuts({
          trackingId: trackingIdRaw,
          settingTransPageTemplate,
          paymentOption,
        });
        const response = await apiPromiseRef.current;
        // ... proceeds to Phase 2
```

---

### Phase 2: Deep Extraction & DOM Synchronization
Because backend response structures can vary (`response.data.data`, `response.data`, or top-level properties), the component uses recursive regex extraction (`findDeepKey`) along with a hierarchical precedence selector (`pickFirst`).

#### Key Architectural Highlights:
- **`findDeepKey(obj, pattern)`:** Recursively traverses all top-level and nested objects inside the API response (`data`, `error`, etc.) matching regex patterns (`/^enc_?req(uest)?$/i`, `/^merchant_?order_?(no|id)?$/i`, `/^access_?code$/i`) to reliably locate parameters.
- **Immediate DOM Synchronization:** React state updates (`setTimeoutPayload`) are batched and asynchronous. To eliminate any window of vulnerability where a fast redirect could occur before the React DOM re-renders, the input field values are **immediately synced to the actual DOM elements via query selectors**.

```javascript
        if (isMounted) {
          const resData = response?.data?.data || response?.data || response || {};
          const returnedUrl =
            resData?.returnUrl || resData?.orderUrl || response?.returnUrl || response?.orderUrl;
          if (returnedUrl) setApiReturnUrl(returnedUrl);

          // Deep search and hierarchical fallback selection
          const encRequest = pickFirst(
            findDeepKey(response, /^enc_?req(uest)?$/i),
            resData?.encRequest,
            sessionData?.encRequest,
            getUrlOrGlobalEncRequest()
          );
          const merchantOrderNo = pickFirst(
            findDeepKey(response, /^merchant_?order_?(no|id)?$/i),
            resData?.merchantOrderNo,
            sessionData?.merchantOrderNo
          );
          const accessCode = pickFirst(
            findDeepKey(response, /^access_?code$/i),
            resData?.accessCode,
            sessionData?.accessCode
          );

          setTimeoutPayload({ encRequest, merchantOrderNo, accessCode });

          // Direct DOM synchronization to eliminate React batching/timing lag
          if (formRef.current) {
            const encInput = formRef.current.querySelector('input[name="encResp"]');
            const orderInput = formRef.current.querySelector('input[name="orderNo"]');
            const accessCodeInput = formRef.current.querySelector('input[name="accessCode"]');
            if (encInput && encRequest) encInput.value = encRequest;
            if (orderInput && merchantOrderNo) orderInput.value = merchantOrderNo;
            if (accessCodeInput && accessCode) accessCodeInput.value = accessCode;
          }
        }
```

---

### Phase 3: Countdown Timer & Slide-up Animation
A second `useEffect` manages the 10-second countdown (`countdown`). Once `countdown` reaches `0`, it triggers `handleRedirect()`.

```javascript
useEffect(() => {
  if (countdown <= 0) {
    if (!isRedirectingRef.current && formattedUrl && formattedUrl !== '#') {
      handleRedirect();
    }
    return;
  }

  const timer = setTimeout(() => {
    setCountdown((prev) => prev - 1);
  }, 1000);

  return () => clearTimeout(timer);
}, [countdown, formattedUrl, effectivePayload]);
```

---

### Phase 4: Redirection & Form Submission (`handleRedirect`)
`handleRedirect()` can be triggered either automatically by the countdown timer (`countdown <= 0`) or manually when the user clicks the redirection link/button.

#### Key Architectural Highlights:
1. **Guaranteed Synchronization (`await apiPromiseRef.current`)**: If redirection is triggered while `/api/sessionTimeOuts` is still in flight (`(pending)`), `handleRedirect` `await`s the network promise before submitting the form.
2. **Precedence Enforcement**: Right before submitting, `handleRedirect` evaluates the freshest data across `latestPayload`, `timeoutPayload`, `effectivePayload`, and existing DOM inputs to guarantee no stale values override the fresh API response.
3. **Form Submission (`formRef.current.submit()`)**: Submits the hidden `<form>` via `POST` to the merchant's `returnUrl` containing exactly three parameters: `encRequest`, `merchantOrderNo`, and `accessCode`.

```javascript
const handleRedirect = async (e) => {
  if (e && e.preventDefault) e.preventDefault();
  if (isRedirectingRef.current) return;
  if (!formattedUrl || formattedUrl === '#') return;

  let latestPayload = { ...effectivePayload, ...timeoutPayload };

  // Guarantee synchronization if redirection triggers prior to API completion
  if (!latestPayload.encRequest && apiPromiseRef.current) {
    try {
      const resp = await apiPromiseRef.current;
      const resData = resp?.data?.data || resp?.data || resp || {};
      const fetchedEnc = pickFirst(
        findDeepKey(resp, /^enc_?req(uest)?$/i),
        resData?.encRequest,
        resp?.encRequest
      );
      const fetchedOrder = pickFirst(
        findDeepKey(resp, /^merchant_?order_?(no|id)?$/i),
        resData?.merchantOrderNo,
        resp?.merchantOrderNo
      );
      const fetchedAccess = pickFirst(
        findDeepKey(resp, /^access_?code$/i),
        resData?.accessCode,
        resp?.accessCode
      );
      if (fetchedEnc || fetchedOrder || fetchedAccess) {
        latestPayload = {
          encRequest: fetchedEnc || latestPayload.encRequest,
          merchantOrderNo: fetchedOrder || latestPayload.merchantOrderNo,
          accessCode: fetchedAccess || latestPayload.accessCode,
        };
      }
    } catch (err) {
      console.error('Error waiting for sessionTimeOuts inside handleRedirect:', err);
    }
  }

  isRedirectingRef.current = true;
  if (formRef.current) {
    const encInput = formRef.current.querySelector('input[name="encResp"]');
    const orderInput = formRef.current.querySelector('input[name="orderNo"]');
    const accessCodeInput = formRef.current.querySelector('input[name="accessCode"]');

    const finalEncRequest = pickFirst(
      latestPayload.encRequest,
      timeoutPayload?.encRequest,
      effectivePayload.encRequest,
      encInput?.value,
      sessionData?.encRequest,
      getUrlOrGlobalEncRequest()
    );
    const finalOrderNo = pickFirst(
      latestPayload.merchantOrderNo,
      timeoutPayload?.merchantOrderNo,
      effectivePayload.merchantOrderNo,
      orderInput?.value,
      sessionData?.merchantOrderNo
    );
    const finalAccessCode = pickFirst(
      latestPayload.accessCode,
      timeoutPayload?.accessCode,
      effectivePayload.accessCode,
      accessCodeInput?.value,
      sessionData?.accessCode
    );

    if (encInput && finalEncRequest) encInput.value = finalEncRequest;
    if (orderInput && finalOrderNo) orderInput.value = finalOrderNo;
    if (accessCodeInput && finalAccessCode) accessCodeInput.value = finalAccessCode;

    if (finalEncRequest || finalOrderNo || finalAccessCode) {
      formRef.current.submit();
      return;
    }
  }

  window.location.href = formattedUrl;
};
```

---

## 3. Hidden Form DOM Structure

The JSX renders a hidden form right below the popup modal:

```jsx
{formattedUrl && formattedUrl !== '#' && (
  <form
    ref={formRef}
    action={formattedUrl}
    method="POST"
    style={{ display: 'none' }}
  >
    <input type="hidden" name="encResp" value={effectivePayload.encRequest || ''} />
    <input type="hidden" name="orderNo" value={effectivePayload.merchantOrderNo || ''} />
    <input type="hidden" name="accessCode" value={effectivePayload.accessCode || ''} />
  </form>
)}
```

---

## 4. Browser DevTools Behavior Notes & Troubleshooting

### Why the `sessionTimeOuts` Response Body Wipes Out upon Navigation
Even when **"Preserve log"** is checked in Chrome/Edge DevTools:
- DevTools retains the *list of requests, status codes, and HTTP headers* across page navigations.
- However, when the browser performs a top-level `POST` navigation (`formRef.current.submit()`) to a cross-origin domain (`www.google.com` or merchant website), Chrome unloads the previous page's renderer process memory.
- Due to Chrome's process isolation across domain navigations, clicking on the `sessionTimeOuts` entry in DevTools after redirection often results in the **Response** or **Preview** tab displaying **"Failed to load response data"** or appearing blank. This is purely a Chrome DevTools memory/renderer isolation limitation upon navigating away from the SPA.

### How to Inspect the Exact Sent Redirection Payload
To verify what parameters (`encRequest`, `merchantOrderNo`, `accessCode`) were submitted across the wire during redirection:
1. Open the DevTools **Network** tab and check **Preserve log**.
2. Let the session timeout redirect (`form.submit()`) complete.
3. Locate the top-level document `POST` request to the `returnUrl` domain in the request list.
4. Click on the request and select the **Payload** (or **Form Data**) tab.
5. You will see the exact `encRequest`, `merchantOrderNo`, and `accessCode` submitted to the merchant server.

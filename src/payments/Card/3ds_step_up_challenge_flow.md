# 3D Secure 2.0 Step-Up Challenge (ACS OTP Modal) Flow & Architecture Guide

This document provides a comprehensive, chronological, and technical breakdown of exactly what happens behind the scenes from the exact millisecond a customer clicks **"Pay"** on our React single-page application (SPA) until the **HDFC Bank / Bank ACS OTP input screen** is successfully rendered inside our custom popup modal.

---

## 1. Architectural Overview & Sequence Diagram

In our V2 React Checkout Architecture (`gateway-interface`), we maintain **100% SPA control** during 3D Secure Step-Up Challenge (`SHOW_CHALLENGE`) authentication. Instead of navigating the top-level browser window away to legacy intermediate pages or bank URLs, the React application intercepts server redirection responses and safely confines them inside an isolated `<iframe name="challenge-iframe">` within a responsive modal popup (`600x500px`).

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant SPA as React SPA (Card.jsx / useCard.js)
    participant Backend as Gateway Backend (/api/ccavenue/api/updateTransaction)
    participant CCAvenue as Payment Gateway (CCAvenue / MPGS)
    participant BankACS as HDFC Bank ACS Server (3DS Step-Up)

    Customer->>SPA: Click "Pay" (Enter Card: 5459...8262, Expiry: 01/33, CVV: 470)
    SPA->>Backend: POST /api/ccavenue/api/updateTransaction (JSON Payload)
    Backend->>CCAvenue: Initiate 3DS Transaction (BIN check -> REQUIRES_CUSTOMER_ACTION)
    CCAvenue-->>Backend: Return raw HTML form targeting mpgs3DsIframeCall
    Backend-->>SPA: HTTP 200 OK (Structured JSON: data.artifacts.challenge / data.actionUrl)
    
    Note over SPA: useCard.js evaluates JSON structure directly<br/>Detects "mpgs" / "card-service" -> isChallenge: true<br/>Routes state to CardProcessingLoader modal
    
    SPA->>SPA: Render Modal Popup & <iframe name="challenge-iframe">
    SPA->>CCAvenue: Auto-submit hidden form into target="challenge-iframe"<br/>POST https://qasecure3.ccavenue.com/card-service/mpgs3DsIframeCall<br/>(encRequest, access_code)
    
    Note over CCAvenue,BankACS: CCAvenue server talks to Mastercard Directory Server<br/>Receives Bank ACS Challenge Request (creq) token
    
    CCAvenue-->>SPA: Return 2nd HTML Form inside iframe<br/>(<form action="securehdfc-acs2ui..." value="creq">)
    SPA->>BankACS: Auto-submit 2nd form from inside iframe<br/>POST https://securehdfc-acs2ui... (creq token)
    BankACS-->>Customer: Render OTP Input Screen inside Modal Iframe
```

---

## 2. Chronological Breakdown by Phase

### Phase 1: Clicking "Pay" (Frontend -> Backend)
When the customer enters card number `5459648821538262`, expiry `01/33`, and CVV `470` and clicks the **Pay** button:

1. **Validation & State Update**:
   The `useCard.js` React hook validates the form fields, clears previous errors (`setFieldErrors({})`), and triggers the `updateTransaction` mutation.
2. **Exact Request Payload (`POST /api/ccavenue/api/updateTransaction`)**:
   The frontend sends an HTTP `POST` request to our backend API containing the card data and browser fingerprint:
   ```json
   {
     "payment_method": "CARD",
     "card_number": "5459648821538262",
     "expiry_month": "01",
     "expiry_year": "2033",
     "cvv": "470",
     "save_card": false,
     "browser_info": {
       "colorDepth": 24,
       "javaEnabled": false,
       "screenHeight": 945,
       "screenWidth": 1107,
       "timeZoneOffset": -330,
       "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)..."
     }
   }
   ```

---

### Phase 2: Gateway Negotiation (Backend -> Gateway -> Backend)
1. Our backend forwards the transaction request to the upstream payment gateway (**CCAvenue / MPGS Directory Server**).
2. The gateway performs a BIN check (`545964`) and identifies the card as enrolled in **3D Secure 2.0 Mastercard Identity Check**.
3. Because authentication is required (`REQUIRES_CUSTOMER_ACTION`), CCAvenue generates an encrypted session payload (`encRequest`) and returns an HTML intermediate form.
4. **Backend Response to Frontend**:
   Our backend wraps this response and returns it to `useCard.js` inside `data.iFrame` (or `data.tcResponse`):
   ```json
   {
     "code": 0,
     "message": "Success",
     "data": {
       "status": "REQUIRES_CUSTOMER_ACTION",
       "nextAction": "SHOW_CHALLENGE",
       "artifacts": {
         "challenge": {
           "actionUrl": "https://qasecure3.ccavenue.com/card-service/mpgs3DsIframeCall",
           "method": "POST",
           "formFields": {
             "encRequest": "fc0f4f22132165ce55a907b07...",
             "access_code": "AVBX39JH80CI28XBIC"
           }
         }
       }
     }
   }
   ```

---

### Phase 3: Frontend JSON Evaluation & Challenge Routing (`useCard.js`)
Instead of executing imperative DOM injection or parsing raw HTML strings (`data.iFrame`), our React SPA strictly consumes clean, structured JSON from the backend API:

1. **JSON Evaluation (`useCard.js`)**:
   When `onSuccess(data)` receives the backend response, it inspects `data.artifacts.challenge` or `data.actionUrl` directly.
2. **Extracted Challenge Fields**:
   The `challengeObj` provides the exact parameters required by our modal loader:
   * **Target Action URL**: `https://qasecure3.ccavenue.com/card-service/mpgs3DsIframeCall`
   * **Form Method**: `POST`
   * **Form Fields**: `{ encRequest: "fc0f4f22...", access_code: "AVBX39JH..." }`
3. **Challenge Detection (`useCard.js`)**:
   The hook evaluates the structured JSON against our 3DS Step-Up detection criteria:
   ```javascript
   const isChallenge =
     challengeObj.isChallenge ||
     challengeObj.nextAction === 'SHOW_CHALLENGE' ||
     data?.nextAction === 'SHOW_CHALLENGE' ||
     'creq' in challengeObj || 'jwt' in challengeObj ||
     (challengeObj.url && (
       challengeObj.url.toLowerCase().includes('/creq/') ||
       challengeObj.url.toLowerCase().includes('/challenge') ||
       challengeObj.url.toLowerCase().includes('3ds') ||
       challengeObj.url.toLowerCase().includes('iframecall') ||
       challengeObj.url.toLowerCase().includes('mpgs') ||
       challengeObj.url.toLowerCase().includes('card-service')
     ));
   ```
   Because the URL contains `"mpgs"` and `"card-service"`, `isChallenge` is flagged as `true`.
4. **State Transition**:
   `useCard.js` stores the extracted artifact into `challengeArtifact` and transitions the UI state:
   ```javascript
   setChallengeArtifact(challengeObj);
   setCardFlowStep('bank-page');
   ```

---

### Phase 4: Modal Popup & Iframe Submission (`CardProcessingLoader.jsx`)
When `cardFlowStep === 'bank-page'` with `isChallenge: true`, React mounts the `<CardProcessingLoader />` challenge modal:

1. **Rendering the Isolated Iframe (CardProcessingLoader.jsx)**:
   React renders a responsive dialog popup (`600x500px`) centered over the checkout UI containing:
   ```html
   <iframe name="challenge-iframe" width="100%" height="100%" style="border: none;"></iframe>
   ```
2. **Rendering the Hidden Form (CardProcessingLoader.jsx)**:
   Directly alongside the iframe, React renders a dynamic `<form>` whose `target` attribute explicitly points **inside** the iframe (`name="challenge-iframe"`):
   ```html
   <form id="challenge-form" action="https://qasecure3.ccavenue.com/card-service/mpgs3DsIframeCall" method="POST" target="challenge-iframe">
     <input type="hidden" name="encRequest" value="fc0f4f22132165ce55a907b07..." />
     <input type="hidden" name="access_code" value="AVBX39JH80CI28XBIC" />
   </form>
   ```
3. **Auto-Submission via Ref Callback**:
   As soon as the `<form>` element mounts in the virtual DOM, React triggers `formNode.submit()`.
   * **Result**: The browser executes an HTTP `POST` request carrying `encRequest` and `access_code` directly to `https://qasecure3.ccavenue.com/card-service/mpgs3DsIframeCall`, loading the response **inside `<iframe name="challenge-iframe">`**. The parent React window is untouched.

---

### Phase 5: The Dual-Hop Redirection inside the Modal (`mpgs3DsIframeCall` -> HDFC Bank)
Inside `<iframe name="challenge-iframe">`, a two-step server hop occurs:

#### Hop 1: CCAvenue Intermediate Page (`mpgs3DsIframeCall`)
1. CCAvenue's server processes the `encRequest` inside our iframe, communicates with Mastercard's ACS Directory, and obtains the base64-encoded **Challenge Request (`creq`) token**.
2. CCAvenue returns a second HTML form back inside our iframe targeting HDFC Bank's Access Control Server (ACS):
   ```html
   <form action="https://securehdfc-acs2ui-b1-indmum-mumsif.hdfc.bank.in/v1/acs/services/browser/creq/L/8888/7e9bc308-7a9c-11f1-81cc-99b0109251ef" id="challenge-form" name="challenge-form" target="_parent" method="post">
     <input type="hidden" id="creq" name="creq" value="eyJ0aHJlZURTU2VydmVyVHJhbnNJRCI6ImRhN2ExNjQ2LTcxNTktNDRkZC05MTE2LThlOGIxNzU5MzI1MiIsImFjc1RyYW5zSUQiOiI1NDExNjIyMS03YTAwLTExZjEtODFjYy1jM2EwOTM1ZmNkNDgiLCJjaGFsbGVuZ2VXaW5kb3dTaXplIjoiMDUiLCJtZXNzYWdlVHlwZSI6IkNSZXEiLCJtZXNzYWdlVmVyc2lvbiI6IjIuMi4wIn0">
   </form>
   <script>document.forms['challenge-form'].submit();</script>
   ```

#### Hop 2: HDFC Bank ACS Server (`securehdfc-acs2ui...`)
1. The `<script>` tag inside Hop 1 immediately runs, automatically submitting the `creq` token via `POST` to HDFC Bank's URL (`https://securehdfc-acs2ui-b1-indmum-mumsif.hdfc.bank.in/...`).
2. **Bank OTP Screen Renders**: HDFC Bank's server validates the `creq` session token (`threeDSServerTransID` and `acsTransID`) and renders the **HDFC Bank OTP Verification Screen** (`Enter 6-digit OTP sent to XXXXXX1234`) cleanly inside our `600x500px` modal iframe!

---

## 4. Data Flow Summary Matrix

| Step | Source -> Target | Action / Method | Data Payload Sent / Received |
| :--- | :--- | :--- | :--- |
| **1. Initiate Pay** | React (`useCard.js`) -> Backend | `POST /api/ccavenue/api/updateTransaction` | `card_number`, `expiry_month`, `expiry_year`, `cvv`, `browser_info` |
| **2. Backend Response** | Backend -> React (`useCard.js`) | HTTP `200 OK` (JSON) | Structured JSON (`data.artifacts.challenge` or `data.actionUrl` + `data.formFields`) |
| **3. JSON Evaluation** | `useCard.js` | Direct JS Object Access | Extracts `actionUrl: ".../mpgs3DsIframeCall"` and `formFields: { encRequest, access_code }` |
| **4. Modal Submission** | React (`CardProcessingLoader`) -> CCAvenue | `POST mpgs3DsIframeCall`<br/>(`target="challenge-iframe"`) | `encRequest`, `access_code` |
| **5. ACS Token Hop** | CCAvenue Server -> Iframe | HTML Form Response | `<form action="https://securehdfc-acs2ui..." value="creq">` |
| **6. Bank OTP Load** | Iframe -> HDFC Bank ACS | `POST https://securehdfc-acs2ui...` | `creq` base64 token (`eyJ0aHJl...`) |

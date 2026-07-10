# 3DS Device Data Collection (DDC) & Authentication Redirection Architecture Guide

This comprehensive technical specification details the implementation of **3D Secure 2.0 Device Data Collection (DDC / 3DS Method)** and **Bank Authentication Redirection** across our payment gateway ecosystem. 

It provides an in-depth explanation of the **Why**, **What**, **Who**, and **How**, contrasting our **Legacy Server-Rendered Architecture** (`cybs.html`, `mpgs.html`) with our **Modern V2 React Architecture** (`API_REFERENCE.md`, `gateway-interface`) and incorporating the **Latest Schema Updates** from backend engineering.

---

## 1. Executive Summary & The "What"

> [!IMPORTANT]
> **What is 3DS Device Data Collection (DDC)?**  
> DDC (also known as the **3DS Method** in EMVCo specifications) is a background, silent browser-profiling mechanism used during 3D Secure 2.0 card transactions. It allows the card issuer's Access Control Server (ACS) or 3DS vendor (e.g., CardinalCommerce, MPGS) to gather device fingerprinting data (screen resolution, browser language, time zone, installed plugins, user-agent, IP address) *before* prompting the user for an OTP or step-up authentication.

### Key Objectives of DDC
1. **Silent Profiling**: Executes invisibly inside a hidden `10px by 10px` iframe without disrupting the customer's checkout experience.
2. **Risk Assessment**: Supplies rich contextual data to the issuer's fraud evaluation engine.
3. **Frictionless Determination**: Enables issuers to approve low-risk transactions silently (**Frictionless Flow**), completely skipping the SMS OTP or banking app challenge screen.

---

## 2. The "Why" — Strategic & Technical Drivers

Why do we implement DDC and why are we migrating from legacy server-rendered HTML pages to a unified React/V2 API model?

### Why DDC is Required (Domain Drivers)
- **Higher Conversion Rates**: By providing rich device data to issuers, up to 70–80% of transactions can qualify for **Frictionless Authentication** (no OTP required), dramatically reducing cart abandonment.
- **Regulatory Compliance**: Satisfies **Strong Customer Authentication (SCA)** and **EMVCo 3DS 2.0+** mandates across global banking networks.
- **Fraud Reduction**: Identifies automated bots, spoofed devices, and suspicious velocity patterns before payment authorization is attempted.

### Why Migrate from Legacy to Modern V2 (Architecture Drivers)
- **Eliminating Tight Coupling**: In the legacy architecture, the backend was forced to generate and serve processor-specific HTML/JSP templates (`cybs.html` for CyberSource, `mpgs.html` for Mastercard).
- **Single Page Application (SPA) Parity**: Full-page form redirects and server-rendered intermediate pages break the smooth transitions of modern React SPAs.
- **Unified Contract**: The V2 API (`CheckoutActionResponse`) normalizes all 3DS vendors into a single declarative `artifacts` schema, shifting rendering logic entirely to the frontend.

---

## 3. The "Who" — Key Stakeholders & System Actors

```mermaid
graph TD
    A[🧑 Customer / Cardholder] -->|Initiates Payment| B[💻 React SPA / Checkout UI]
    B -->|API Requests| C[⚙️ Payment Gateway Backend]
    C -->|Routing & Encryption| D[🏛️ Payment Gateway / Processor<br>CyberSource / MPGS / CCAvenue]
    D -->|3DS Method / ACS Profiling| E[🛡️ 3DS Vendor / ACS<br>CardinalCommerce / Bank ACS]
```

| Actor / Component | Role & Responsibilities |
| :--- | :--- |
| **Customer / Cardholder** | Initiates the payment journey by entering card details and interacting with challenge screens when step-up authentication is required. |
| **Frontend UI (`gateway-interface`)** | The React SPA responsible for capturing card inputs, rendering hidden DDC iframes, listening for completion events, and displaying bank redirect/challenge modals. |
| **Gateway Backend (`updateTransaction`)** | Validates requests, resolves processing routes, communicates with gRPC card services, and returns unified `CheckoutActionResponse` payloads. |
| **Payment Processor (CyberSource / MPGS)** | The acquiring gateway that tokenizes card data, interfaces with card networks (Visa, Mastercard), and orchestrates 3DS enrollment verification. |
| **3DS Vendor / ACS (Cardinal / Bank)** | The fraud detection service (e.g., CardinalCommerce) and the Issuing Bank's Access Control Server that evaluates device data and serves OTP/biometric challenges. |

---

## 4. The "How" — Legacy Server-Rendered Architecture

In our legacy architecture, when a transaction required 3DS Device Data Collection or Bank Authentication, the backend directly rendered an intermediate HTML/JSP page to the user's browser. 

Let's examine the exact mechanics of the two legacy files: **`cybs.html`** and **`mpgs.html`**.

### A. CyberSource & CardinalCommerce Flow (`cybs.html`)

`cybs.html` is tailored for **CyberSource**, which uses **CardinalCommerce** as its 3DS 2.0 profiling engine.

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant Browser as Browser (cybs.html)
    participant Cardinal as CardinalCommerce (DDC)
    participant Backend as Gateway Backend (/cybs3DsIframeCall)

    Backend->>Browser: Render cybs.html (with respParam1, respParam2, encReq)
    Note over Browser: window.onload triggers ddcForm.submit()
    Browser->>Cardinal: POST JWT (respParam2) to respParam1 (in hidden iframe)
    Note over Browser: User sees "Loading Bank Page..." spinner
    Cardinal-->>Browser: postMessage({ Status: true, SessionId: "..." })
    Note over Browser: window.addEventListener("message") catches event
    Browser->>Browser: Set #ddcEventData.value = JSON.stringify(data)
    Browser->>Backend: Auto-submit #redirectForm (command, trackingId, encReq, ddcEventData)
    Backend-->>Browser: Return Bank 3DS OTP Challenge Screen
```

#### Key Implementation Details of `cybs.html`:
1. **The Hidden DDC Form & Iframe**:
   ```html
   <iframe name="ddc-iframe" style="display:none" width="10" height="10"></iframe>
   <form id="ddc-form" action="{{respParam1}}" method="POST" target="ddc-iframe">
       <input type="hidden" name="JWT" value="{{respParam2}}">
   </form>
   ```
   On page load, `ddcIframe.js` executes `ddcForm.submit()`. This POSTs the encrypted `JWT` (`{{respParam2}}`) into the hidden iframe pointing to CardinalCommerce's profiling server (`{{respParam1}}`).

2. **The Cross-Origin `postMessage` Listener**:
   ```javascript
   window.addEventListener("message", (event) => {
       if (event.origin.includes("cardinalcommerce.com")) {
           let data = JSON.parse(event.data);
           if (data && data.Status) {
               document.getElementById('ddcEventData').value = JSON.stringify(data).replace(/"/g, '&quot;');
               document.getElementById('redirectForm').submit();
           }
       }
   }, false);
   ```
   Unlike standard HTTP redirects, CardinalCommerce communicates back to the parent window via HTML5 `postMessage`. Once profiling finishes, the script captures the profiling session result and injects it into the hidden `#ddcEventData` input.

3. **The Step-up Challenge Redirect**:
   Once `ddcEventData` is set, the script submits `#redirectForm` to `./card-service/cybs3DsIframeCall`, which signals the backend to initiate the CyberSource 3DS enrollment check.

---

### B. Mastercard MPGS Flow (`mpgs.html`)

`mpgs.html` is designed for **Mastercard Payment Gateway Services (MPGS)**. While the visual loading screen is identical, the underlying 3DS Method mechanics differ significantly.

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant Browser as Browser (mpgs.html)
    participant MPGS as MPGS / ACS Server
    participant Backend as Gateway Backend (actionUrl)

    Backend->>Browser: Render mpgs.html (with respParam2, respParam3, actionUrl)
    Note over Browser: window.onload sets 9000ms fallback timeout
    Browser->>MPGS: POST threeDSMethodData (respParam2) to respParam3 (in hidden iframe)
    Note over Browser: User sees "Loading Bank Page..." text
    MPGS->>MPGS: Profile browser & correlate session on server-side
    Note over Browser: After timeout or script trigger: loadAfterTime()
    Browser->>Backend: Auto-submit #redirectForm (trackingId, encReq)
    Backend-->>Browser: Return Mastercard ACS Challenge / Redirect
```

#### Key Implementation Details of `mpgs.html`:
1. **EMVCo Standard Field Naming**:
   ```html
   <form id="ddc-form" method="POST" action="{{respParam3}}" target="ddc-iframe">
       <input type="hidden" name="threeDSMethodData" value="{{respParam2}}">
   </form>
   ```
   Instead of Cardinal's `JWT`, MPGS strictly follows the EMVCo specification requiring the form parameter to be named **`threeDSMethodData`**.

2. **Server-Side Correlation vs. PostMessage**:
   In MPGS, the 3DS profiling server does **not** send a `postMessage` back to the browser. Instead, when the hidden iframe POSTs `threeDSMethodData`, the ACS records the device fingerprint on their backend and correlates it with the transaction ID server-side.

3. **The Timeout Fallback Mechanism**:
   Because there is no guaranteed client-side completion event from MPGS, `methodDataIframe.js` relies on an asynchronous timer:
   ```javascript
   window.onload = function() {
       setTimeout(loadAfterTime, 9000); // 9-second fallback timer
   };
   function loadAfterTime() {
       var ddcForm = document.querySelector('#redirectForm');
       if (ddcForm) { ddcForm.submit(); }
   }
   ```
   This ensures that even if the 3DS Method iframe takes long to load or fails silently, the browser automatically submits `#redirectForm` to `{{actionUrl}}` after 9 seconds to continue the payment flow.

---

## 5. The "How" — Modern V2 React Architecture & Latest Schema

In our modern architecture (**Trans Template 3.0** / `gateway-interface` paired with `API_REFERENCE.md`), we completely eliminate server-rendered HTML intermediate pages.

Instead, the backend returns a structured JSON payload (**`CheckoutActionResponse`**), and the React application dynamically drives the DDC and challenge workflows.

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant React as React SPA (Card.jsx / client.js)
    participant Backend as Gateway Backend (/api/v2/updateTransaction)
    participant Vendor as 3DS Server / Bank ACS

    User->>React: Submit Card Details (Card Number, CVV, Expiry)
    React->>Backend: POST /api/v2/updateTransaction (JSON Payload)
    Backend-->>React: 200 OK CheckoutActionResponse<br>(status: CUSTOMER_ACTION, nextAction: SHOW_CHALLENGE, artifacts.ddc)
    
    Note over React: Read provider (CYBS vs MPGS)<br>Render hidden DDC iframe & apply brand pageForm (#1572e8)
    React->>Vendor: Background POST to DDC URL (in hidden iframe)
    
    alt If provider === "CYBS" (CardinalCommerce)
        Vendor-->>React: postMessage({ Status: true })
        React->>Backend: POST to artifacts.ddc.redirectUrl (/api/v1/3ds/verify-enrollment)
    else If provider === "MPGS" or Server-Correlated
        React->>Backend: Poll / POST to redirectUrl after fallback timer
    end

    Backend-->>React: CheckoutActionResponse<br>(nextAction: SHOW_CHALLENGE, artifacts.challenge)
    Note over React: Read provider (CYBS vs MPGS)<br>Render name="challenge-iframe" & auto-submit POST form (JWT vs creq)
    User->>React: Complete Bank OTP Challenge inside Responsive Modal (600x500)
    React->>Backend: Poll Status -> COMPLETED
    React->>User: Display Success Receipt / Redirect to Merchant
```

### 1. The Updated V2 API Contract (Latest Schema - July 2026)
Following the latest updates from backend engineering (Kuldeep Singh), the response schema for both **DDC Profiling (`SHOW_DDC`)** and **Step-Up Authentication (`SHOW_CHALLENGE`)** has been refined:

#### A. DDC Profiling Payload (`SHOW_DDC`)
```json
{
  "status": "REQUIRES_CUSTOMER_ACTION",
  "nextAction": "SHOW_DDC",
  "error": null,
  "artifacts": {
    "ddc": {
      "url": "https://3ds-server.com/ddc",
      "jwt": "eyJhbGciOiJSUzI1NiJ9...",
      "referenceId": "QSI789",
      "provider": "CYBS",
      "redirectUrl": "/api/v2/3ds/verify-enrollment",
      "displayData": {
        "storeName": "Acme Corp",
        "logoUrl": "https://cdn.merchant.com/logo.png",
        "pageForm": "#1572e8",
        "amount": "1500.00",
        "currency": "INR",
        "currencyHtml": "₹"
      }
    }
  },
  "renderedContent": null,
  "transaction": { ... }
}
```

#### B. Step-Up Challenge Payload (`SHOW_CHALLENGE`)
```json
{
  "status": "REQUIRES_CUSTOMER_ACTION",
  "nextAction": "SHOW_CHALLENGE",
  "error": null,
  "artifacts": {
    "challenge": {
      "url": "https://acs.bank.com/stepup",
      "type": "JWT",
      "token": "eyJhbGciOiJSUzI1NiJ9...",
      "width": 600,
      "height": 500,
      "referenceId": "QSI456",
      "provider": "CYBS"
    }
  },
  "renderedContent": null,
  "transaction": { ... }
}
```

#### 🔥 Key Schema Enhancements:
1. **Unified Action Routing (`nextAction` & `status`)**:
   - Supports both `"REQUIRES_CUSTOMER_ACTION"` and `"CUSTOMER_ACTION"` status codes.
   - Explicitly directs the UI workflow via `nextAction: "SHOW_DDC"` (silent background profiling) vs `nextAction: "SHOW_CHALLENGE"` (user-facing OTP challenge screen).
2. **Normalized Branding Location (`displayData` vs `context.merchantProfile`)**:
   - Merchant branding tokens (`storeName`, `logoUrl`, `pageForm` hex color, `amount`, `currencyHtml`) are now cleanly localized inside `displayData` (with backward-compatible support for `context.merchantProfile`).
3. **Explicit Challenge Window Dimensions (`width: 600, height: 500`)**:
   - EMVCo 3DS 2.0 specifications mandate specific modal window sizes for bank OTP challenges. The backend supplies these exact dimensions directly in `artifacts.challenge`.

---

## 6. Verify Enrollment Step-Up Challenge: CYBS vs MPGS

When DDC profiling finishes and the backend executes `/verify-enrollment`, if the card issuer requires step-up authentication (SMS OTP, banking app push notification, or biometric check), the backend returns `nextAction: "SHOW_CHALLENGE"`.

### Why Standard GET Iframes Fail for 3DS 2.0 Challenge
A common pitfall in single-page applications is attempting to load the bank's ACS URL via a standard GET request:
```jsx
// ❌ WRONG: Will fail with HTTP 405 Method Not Allowed or 400 Bad Request
<iframe src={challenge.url} />
```
The EMVCo 3DS 2.0 specification strictly forbids GET requests for challenge initiation. The issuing bank's Access Control Server (ACS) requires an **HTTP POST request** containing an encrypted authentication token.

### Legacy Server-Rendered Challenge Architecture (`verifyenrollCYBS.html` vs `verifyenrollMPGS.html`)
In the legacy architecture, the backend served intermediate HTML pages just to execute this POST form submission:

#### 1. CyberSource (`verifyenrollCYBS.html`)
```html
<iframe name="step-up-iframe" width="600" height="500"></iframe>
<form id="step-up-form" action="{{respParam1}}" method="post" target="step-up-iframe">
    <input type="hidden" name="JWT" value="{{respParam2}}">
</form>
<script>stepUpForm.submit();</script>
```
- **Parameter Name**: Requires submitting `<input name="JWT" />`.
- **Token Value**: Uses CyberSource's encrypted JSON Web Token (`respParam2`).

#### 2. Mastercard MPGS (`verifyenrollMPGS.html`)
```html
<iframe name="challenge-iframe" width="600" height="500"></iframe>
<form id="challenge-form" action="{{respParam3}}" method="post" target="challenge-iframe">
    <input type="hidden" name="creq" value="{{respParam2}}">
</form>
<script>challengeForm.submit();</script>
```
- **Parameter Name**: Requires submitting `<input name="creq" />` (EMVCo Challenge Request token).
- **Token Value**: Uses the EMVCo standard base64url-encoded `creq` string (`respParam2`).

---

### Modern React SPA Challenge Implementation (`CardProcessingLoader.jsx`)
In our modern React SPA, we completely eliminate `verifyenrollCYBS.html` and `verifyenrollMPGS.html`. Instead, we implement an intelligent, self-executing POST challenge iframe handler directly inside our modal component:

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant React as React SPA (CardProcessingLoader.jsx)
    participant ACS as Bank ACS Server (https://acs.bank.com/stepup)

    Note over React: Receive nextAction: "SHOW_CHALLENGE"<br>Read provider (CYBS vs MPGS) & dimensions (600x500)
    React->>React: Render <iframe name="challenge-iframe" width="600" height="500" />
    React->>React: Render hidden <form action={url} method="POST" target="challenge-iframe" />
    
    alt If provider === "MPGS"
        React->>React: Attach <input name="creq" value={token} />
    else If provider === "CYBS" (or default)
        React->>React: Attach <input name="JWT" value={token} />
    end

    Note over React: React Callback Ref executes formNode.submit()
    React->>ACS: HTTP POST (JWT or creq) directly into "challenge-iframe"
    ACS-->>React: Bank ACS renders Step-Up OTP Screen inside Modal Iframe
    User->>ACS: Enter Bank OTP / Approve via Push Notification
    ACS-->>React: ACS completes authentication & redirects to Gateway Return URL
```

#### Key Technical Implementation in React:
1. **Dynamic Parameter Resolution**:
   We evaluate `challengeArtifact.provider` in real-time:
   ```javascript
   const inputName = challengeArtifact.provider === 'MPGS' ? 'creq' : 'JWT';
   const inputValue = challengeArtifact.token || challengeArtifact.jwt || challengeArtifact.creq || '';
   ```
2. **Iframe Targeting via Form `target`**:
   We bind the React form's `target` attribute to the iframe's `name` attribute:
   ```jsx
   <iframe name="challenge-iframe" width={challengeArtifact.width || '100%'} height={challengeArtifact.height || '620px'} />
   <form action={challengeArtifact.url} method="POST" target="challenge-iframe" ref={...}>
     <input type="hidden" name={inputName} value={inputValue} />
   </form>
   ```
3. **Idempotent Auto-Submission**:
   Using a React callback ref with a DOM dataset attribute (`formNode.dataset.submitted`), we guarantee that the form submits **exactly once** when mounted, avoiding double-POST errors or iframe reload loops:
   ```javascript
   ref={(formNode) => {
     if (formNode && !formNode.dataset.submitted) {
       formNode.dataset.submitted = 'true';
       formNode.submit();
     }
   }}
   ```

---

## 7. Architecture Comparison Matrix

| Feature / Dimension | Legacy Architecture (`cybs.html`, `mpgs.html`, `verifyenroll*`) | Modern V2 Architecture (`API_REFERENCE.md` + Latest Spec) |
| :--- | :--- | :--- |
| **Delivery Mechanism** | Server-rendered HTML/JSP files served directly by backend controllers. | Pure JSON API payloads (`CheckoutActionResponse`) consumed by React SPA. |
| **Vendor Abstraction** | **Poor**: Backend must maintain separate HTML templates for each processor (`name="JWT"` vs `name="threeDSMethodData"` vs `name="creq"`). | **Excellent**: Backend normalizes all vendors into `artifacts.ddc` and `artifacts.challenge`, explicitly tagging the `provider` (`CYBS` vs `MPGS`). |
| **User Experience** | Disruptive full-page browser navigation and flashing intermediate URLs (`/intermediatepage`). | Fluid, SPA-native transitions with modals and background hidden iframes. |
| **Challenge Submission** | Requires loading intermediate HTML files (`verifyenrollCYBS.html`) just to submit an HTTP POST form. | Native React form auto-submitting into a dynamically dimensioned `<iframe name="challenge-iframe">`. |
| **UI Theming & Branding** | Server-side string interpolation into inline `<style>` tags (`--color: {{pageForm}}`). | Clean JSON tokens (`pageForm: "#1572e8"`, `currencyHtml: "₹"`) localized in `displayData` and consumed by React style providers. |

---

## 8. Implementation Checklist & Best Practices

> [!TIP]
> **For Frontend Developers working on `gateway-interface`**:
> When implementing or debugging payment flows involving DDC and 3DS challenges, strictly adhere to the following best practices:

- [ ] **Handle Both Statuses & NextActions**: Recognize both `"CUSTOMER_ACTION"` and `"REQUIRES_CUSTOMER_ACTION"`, as well as `nextAction: "SHOW_DDC"` and `"SHOW_CHALLENGE"`.
- [ ] **Switch on `artifacts.ddc.provider` & `artifacts.challenge.provider`**:
  - For DDC (`SHOW_DDC`): If `CYBS`, submit `name="JWT"` and listen for `postMessage`. If `MPGS`, submit `name="threeDSMethodData"` and set a timeout fallback timer.
  - For Challenge (`SHOW_CHALLENGE`): If `CYBS`, submit `name="JWT"`. If `MPGS`, submit `name="creq"` via POST into `<iframe name="challenge-iframe">`.
- [ ] **Support `displayData` Branding**: Check `displayData` before falling back to `context.merchantProfile` for `storeName`, `logoUrl`, `pageForm`, `amount`, and `currencyHtml`.
- [ ] **Dynamic Window Sizing**: Apply `challengeArtifact.width` and `challengeArtifact.height` to your modal container to conform to EMVCo ACS display guidelines.
- [ ] **Idempotent Form Submissions**: Always guard programmatic form submissions with a flag (`dataset.submitted`) to prevent React re-renders from triggering duplicate authentication requests.

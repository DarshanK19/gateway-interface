/**
 * Utility to parse raw HTML redirection pages or URL strings returned by backend APIs (e.g. CCAvenue QA iFrame/tcResponse).
 * Extracts form action, HTTP method, hidden input fields, and brand/display metadata so that our React SPA
 * can render a unified, custom React loader (BankRedirectionLoader) instead of executing imperative document.write().
 */

export function extractRedirectFromHtml(htmlOrUrl, fallbackData = {}) {
  if (!htmlOrUrl || typeof htmlOrUrl !== 'string' || !htmlOrUrl.trim()) {
    return null;
  }

  const trimmed = htmlOrUrl.trim();

  // 1. If it's a direct URL (not HTML), return a GET redirection object
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    (!trimmed.includes('<html') && !trimmed.includes('<form') && !trimmed.includes('<body'))
  ) {
    if (trimmed.startsWith('Error') || trimmed === 'null' || trimmed === '#') {
      return null;
    }
    return {
      actionUrl: trimmed,
      method: 'GET',
      formFields: {},
      loaderPage: {
        heading: fallbackData.heading || `Redirecting to ${fallbackData.bankName || 'your Bank'}`,
        subHeading: fallbackData.subHeading || 'Please wait while we process your request',
        merchantName: fallbackData.merchantName || 'Merchant Store',
        merchantLogo: fallbackData.merchantLogo || '',
        bankName: fallbackData.bankName || 'your Bank',
        bankLogo: fallbackData.bankLogo || '',
        amount: fallbackData.amount || '',
        currency: fallbackData.currency || 'INR',
      },
      isHtmlRedirect: true,
    };
  }

  // 2. Otherwise, parse as HTML Document
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'text/html');

    // Find the primary redirection form. Prioritize known IDs, otherwise find first form with valid action URL
    let targetForm =
      doc.getElementById('challenge-form') ||
      doc.querySelector('form[name="challenge-form"]') ||
      doc.getElementById('redirectForm') ||
      doc.querySelector('form[name="redirectForm"]') ||
      doc.getElementById('paymentForm') ||
      doc.getElementById('payForm') ||
      doc.getElementById('redirect_form') ||
      doc.getElementById('form1');

    if (!targetForm) {
      const forms = Array.from(doc.querySelectorAll('form'));
      targetForm =
        forms.find((f) => {
          const action = f.getAttribute('action');
          return (
            action &&
            action !== 'null' &&
            action !== '#' &&
            action.trim() !== '' &&
            !action.startsWith('javascript:') &&
            f.getAttribute('id') !== 'ddc-form' // avoid 3DS DDC background profiling form if another form exists
          );
        }) || forms[0];
    }

    if (!targetForm) {
      return null;
    }

    const actionUrl = targetForm.getAttribute('action');
    if (!actionUrl || actionUrl === 'null' || actionUrl === '#' || actionUrl.trim() === '') {
      return null;
    }

    const method = (targetForm.getAttribute('method') || 'POST').toUpperCase();
    const formFields = {};

    targetForm.querySelectorAll('input, select, textarea').forEach((input) => {
      const name = input.getAttribute('name') || input.getAttribute('id');
      const value = input.getAttribute('value') || input.value || '';
      if (name && input.type !== 'submit' && input.type !== 'button') {
        formFields[name] = value;
      }
    });

    // Detect if this is a 3DS Step-Up Challenge (ACS OTP modal) vs a normal bank redirection page
    const isChallenge =
      Boolean(doc.querySelector('iframe')) ||
      targetForm.getAttribute('id') === 'challenge-form' ||
      targetForm.getAttribute('name') === 'challenge-form' ||
      targetForm.getAttribute('target') === 'challenge-iframe' ||
      'creq' in formFields ||
      'JWT' in formFields ||
      'jwt' in formFields ||
      'PaReq' in formFields ||
      actionUrl.toLowerCase().includes('/creq/') ||
      actionUrl.toLowerCase().includes('/stepup') ||
      actionUrl.toLowerCase().includes('/challenge') ||
      actionUrl.toLowerCase().includes('3ds') ||
      actionUrl.toLowerCase().includes('iframecall') ||
      actionUrl.toLowerCase().includes('mpgs') ||
      actionUrl.toLowerCase().includes('card-service');

    const provider = 'creq' in formFields || actionUrl.toLowerCase().includes('/creq/') || actionUrl.toLowerCase().includes('mpgs') || actionUrl.toLowerCase().includes('3ds') ? 'MPGS' : ('JWT' in formFields || 'jwt' in formFields ? 'CYBS' : 'GENERIC');

    // Extract display metadata from the server HTML if available
    const h4Text = doc.querySelector('h4')?.textContent?.trim();
    const pText =
      doc.querySelector('.bank-loader-page p, .payment-banks-popup p, .processing-text')?.textContent?.trim();
    
    let logoSrc = doc.querySelector('.brand-logo img, .merchant-logo img')?.getAttribute('src');
    if (logoSrc && !logoSrc.startsWith('http://') && !logoSrc.startsWith('https://') && !logoSrc.startsWith('data:')) {
      if (logoSrc.startsWith('/')) {
        logoSrc = `https://qasecure3.ccavenue.com${logoSrc}`;
      } else {
        logoSrc = `https://qasecure3.ccavenue.com/${logoSrc}`;
      }
    }

    const storeText =
      doc.querySelector('.mer-store-name span, .brand-name span, .brand-name')?.textContent?.trim();

    const resultObj = {
      actionUrl,
      url: actionUrl,
      method,
      formFields,
      isChallenge,
      provider,
      creq: formFields.creq || '',
      jwt: formFields.JWT || formFields.jwt || '',
      token: formFields.creq || formFields.JWT || formFields.jwt || '',
      loaderPage: {
        heading: h4Text || fallbackData.heading || `Redirecting to ${fallbackData.bankName || 'your Bank'}`,
        subHeading: pText || fallbackData.subHeading || 'Please wait while we process your request',
        merchantName: storeText || fallbackData.merchantName || 'Merchant Store',
        merchantLogo: logoSrc || fallbackData.merchantLogo || '',
        bankName: fallbackData.bankName || 'your Bank',
        bankLogo: fallbackData.bankLogo || '',
        amount: fallbackData.amount || '',
        currency: fallbackData.currency || 'INR',
      },
      isHtmlRedirect: true,
    };

    console.group('🔍 [DEBUGGER] 2. htmlRedirectParser Extracted Object');
    console.log('Parsed HTML Form Action:', actionUrl);
    console.log('Is 3DS Challenge Step-Up?', isChallenge);
    console.log('Extracted Token (creq/JWT):', resultObj.token);
    console.log('All Form Fields:', formFields);
    console.groupEnd();
    debugger; // PAUSE HERE TO INSPECT PARSED HTML DATA

    return resultObj;
  } catch (err) {
    console.error('[htmlRedirectParser] Failed to parse HTML redirect response:', err);
    return null;
  }
}

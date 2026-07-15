import { useState, useEffect } from 'react';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { formatAmount, getCurrencySymbol } from '../../utils/currencyFormatter';

export default function CardProcessingLoader({
  cardFlowStep,
  redirectUrl,
  bankPageHtml,
  ddcArtifact,
  challengeArtifact,
  formattedAmount,
}) {
  const [progress, setProgress] = useState(0);
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData) || {};

  useEffect(() => {
    if (cardFlowStep === 'bank-page' || cardFlowStep === 'idle') return;
    const timer = setInterval(() => {
      setProgress((prev) => (prev >= 360 ? 0 : prev + 4));
    }, 30);
    return () => clearInterval(timer);
  }, [cardFlowStep]);

  useEffect(() => {
    if (cardFlowStep !== 'idle') {
      console.log(`[3DS UI] Loader step active: "${cardFlowStep}"`, {
        hasDdcArtifact: !!ddcArtifact,
        hasChallengeArtifact: !!challengeArtifact,
        redirectUrl: redirectUrl || null,
      });
    }
  }, [cardFlowStep, ddcArtifact, challengeArtifact, redirectUrl]);

  if (
    cardFlowStep !== 'confirming' &&
    cardFlowStep !== 'status-loader' &&
    cardFlowStep !== 'bank-page' &&
    cardFlowStep !== 'ddc-profiling'
  ) {
    return null;
  }

  const pickFirst = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== '');

  const renderHiddenInputs = (formFields, fallbackItem) => {
    if (Array.isArray(formFields) && formFields.length > 0) {
      return formFields.map((field, idx) => {
        const key = field.name || field.key || String(idx);
        const val = field.value ?? '';
        return <input key={key || idx} type="hidden" name={key} value={val} />;
      });
    }
    if (formFields && typeof formFields === 'object' && !Array.isArray(formFields) && Object.keys(formFields).length > 0) {
      return Object.entries(formFields).map(([key, val]) => (
        <input key={key} type="hidden" name={key} value={val ?? ''} />
      ));
    }
    if (fallbackItem) {
      let name = fallbackItem.provider === 'MPGS' || fallbackItem.type === 'CREQ' ? 'creq' : 'JWT';
      if (fallbackItem.isDdc) {
        name = fallbackItem.provider === 'CYBS' ? 'JWT' : 'threeDSMethodData';
      }
      const val = fallbackItem.token || fallbackItem.jwt || fallbackItem.creq || fallbackItem.threeDSMethodData || '';
      if (val) return <input type="hidden" name={name} value={val} />;
    }
    return null;
  };

  const isTopLevelRedirect =
    cardFlowStep === 'bank-page' &&
    challengeArtifact &&
    !challengeArtifact.isChallenge &&
    !challengeArtifact.creq &&
    !challengeArtifact.jwt &&
    !challengeArtifact.token &&
    (challengeArtifact.actionUrl || challengeArtifact.formFields || challengeArtifact.loaderPage);

  const merchantProfile = ddcArtifact?.displayData || ddcArtifact?.context?.merchantProfile || challengeArtifact?.displayData || challengeArtifact?.context?.merchantProfile || {};
  const brandColor = merchantProfile.pageForm || '#10498B';

  // Prioritize clean 3-letter ISO code (INR, USD) over HTML entity strings (&#8377;)
  const rawCurrencyCode = pickFirst(
    challengeArtifact?.loaderPage?.currency,
    merchantProfile.currency,
    ddcArtifact?.currency,
    challengeArtifact?.currency,
    sessionData.order?.currency,
    sessionData.currency,
    'INR'
  );
  const displayCurrencyHtml = getCurrencySymbol(rawCurrencyCode || 'INR');

  const rawAmount = pickFirst(
    challengeArtifact?.loaderPage?.amount,
    merchantProfile.amount,
    formattedAmount,
    ddcArtifact?.amount,
    ddcArtifact?.grossAmt,
    ddcArtifact?.netAmt,
    challengeArtifact?.amount,
    challengeArtifact?.grossAmt,
    challengeArtifact?.netAmt,
    sessionData.pricing?.total,
    sessionData.pricing?.amount,
    sessionData.pricing?.netAmount,
    sessionData.pricing?.grossAmount,
    sessionData.amount,
    sessionData.grossAmt,
    sessionData.netAmt,
    sessionData.invoiceAmt,
    ''
  );
  const displayAmount = rawAmount !== '' && rawAmount !== null && rawAmount !== undefined ? formatAmount(rawAmount, rawCurrencyCode || 'INR') : '';

  const merchantLogo = pickFirst(
    challengeArtifact?.loaderPage?.merchantLogo,
    merchantProfile.logoUrl,
    merchantProfile.logo,
    ddcArtifact?.logoUrl,
    ddcArtifact?.merchantLogo,
    challengeArtifact?.logoUrl,
    challengeArtifact?.merchantLogo,
    sessionData.merchant?.logo,
    sessionData.merchantLogo,
    sessionData.logoUrl,
    '/checkout/images/txnpage_default_logo.png'
  );

  const webStoreName = pickFirst(
    challengeArtifact?.loaderPage?.merchantName,
    challengeArtifact?.loaderPage?.merchantWebStorename,
    merchantProfile.storeName,
    merchantProfile.merchantName,
    merchantProfile.merchantWebStorename,
    ddcArtifact?.storeName,
    ddcArtifact?.merchantName,
    ddcArtifact?.merchantWebStorename,
    ddcArtifact?.settingWebStoreName,
    challengeArtifact?.storeName,
    challengeArtifact?.merchantName,
    challengeArtifact?.merchantWebStorename,
    challengeArtifact?.settingWebStoreName,
    sessionData.settingWebStoreName,
    sessionData.merchant?.name,
    sessionData.merchantName,
    sessionData.storeName,
    sessionData.merchant_name,
    'Merchant Store'
  );

  return (
    <>
      <div className="overlay wallet-processing-overlay" style={{ display: 'block' }} />
      
      {/* Hidden DDC Iframe & Form for 3DS Profiling */}
      {cardFlowStep === 'ddc-profiling' && ddcArtifact && (
        <div style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
          <iframe
            name="ddc-iframe"
            title="3DS Method Iframe"
            style={{ display: 'none', width: '10px', height: '10px' }}
          />
          <form
            id="ddc-form"
            action={ddcArtifact.url}
            method="POST"
            target="ddc-iframe"
            ref={(formNode) => {
              if (formNode && !formNode.dataset.submitted) {
                formNode.dataset.submitted = 'true';
                formNode.submit();
              }
            }}
          >
            {renderHiddenInputs(ddcArtifact.formFields, {
              provider: ddcArtifact.provider,
              token: ddcArtifact.threeDSMethodData || ddcArtifact.jwt || ddcArtifact.token || '',
              isDdc: true,
            }) || (
              <input
                type="hidden"
                name={ddcArtifact.provider === 'CYBS' ? 'JWT' : 'threeDSMethodData'}
                value={ddcArtifact.threeDSMethodData || ddcArtifact.jwt || ddcArtifact.token || ''}
              />
            )}
          </form>
        </div>
      )}

      {cardFlowStep === 'bank-page' && !isTopLevelRedirect ? (
        <div
          className="response-status-container payment-loader active"
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#fff',
            width: challengeArtifact?.width ? `${challengeArtifact.width}px` : '100%',
            maxWidth: '800px',
            height: challengeArtifact?.height ? `${challengeArtifact.height}px` : '80vh',
            minHeight: '500px',
            margin: 'auto',
            position: 'relative',
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            overflow: 'hidden'
          }}
        >
          {challengeArtifact ? (
            <>
              <iframe
                name="challenge-iframe"
                title="3DS Challenge Authentication"
                style={{
                  width: '100%',
                  height: '100%',
                  border: 0,
                  background: '#fff',
                }}
              />
              <form
                id="challenge-form"
                action={challengeArtifact.url || challengeArtifact.actionUrl}
                method={challengeArtifact.method || 'POST'}
                target="challenge-iframe"
                ref={(formNode) => {
                  if (formNode && !formNode.dataset.submitted) {
                    formNode.dataset.submitted = 'true';
                    window.__lastFormNode = formNode;
                    setTimeout(() => {
                      formNode.submit();
                    }, 50);
                  }
                }}
              >
                {renderHiddenInputs(challengeArtifact.formFields, challengeArtifact)}
              </form>
            </>
          ) : (
            <iframe
              title="Bank payment page"
              src={redirectUrl || undefined}
              srcDoc={bankPageHtml || undefined}
              style={{
                width: '100%',
                height: '100%',
                minHeight: 620,
                border: 0,
                background: '#fff',
              }}
            />
          )}
        </div>
      ) : (
        <div className="payment-banks-popup-container payment-banks-popup2 external-3" style={{ display: 'block' }}>
          <div className="payment-banks-popup" style={{ '--brand-color': brandColor }}>
            
            <div className="seamless-popup-header">
              <div className="merchant-logo">
                <span className="mer-logo logo-border">
                  <img src={merchantLogo} alt={webStoreName} />
                </span>
                <span className="mer-store-name">{webStoreName}</span>
              </div>

              <div className="seamless-data">
                <span className="payto-text">
                  <span className="pay-heading">Paying</span>
                  <span>{displayCurrencyHtml} {displayAmount}</span>
                </span>
              </div>
            </div>

            <div className="bank-loader-page">
              <h4>
                {challengeArtifact?.loaderPage?.heading || (cardFlowStep === 'ddc-profiling' ? 'Securing your payment...' : 'Loading Bank Page...')}
              </h4>
              <p>
                {challengeArtifact?.loaderPage?.subHeading || (cardFlowStep === 'ddc-profiling'
                  ? 'Please wait while we verify your device security.'
                  : 'Please wait while we redirect you to your bank page.')}
              </p>

              <div id="progressCircle" style={{ '--progress': `${progress}deg` }}></div>
            </div>

            <div className="copy-text response_footer">
              <div className="power-main">
                <span>{challengeArtifact?.loaderPage?.footerText || 'Secured by'}</span>
                {challengeArtifact?.loaderPage?.securedByLogo ? (
                  <img src={challengeArtifact.loaderPage.securedByLogo} alt="Secured by" style={{ height: '20px', marginLeft: '6px' }} />
                ) : (
                  <img src="/checkout/images/cc-logo.png" alt="CCAvenue" style={{ height: '20px', marginLeft: '6px' }} />
                )}
              </div>
            </div>

            {/* Hidden Form for Top-Level Bank Redirection (INHOUSE / Common Loader) */}
            {isTopLevelRedirect && challengeArtifact?.actionUrl && (
              <form
                id="top-level-redirect-form"
                action={challengeArtifact.actionUrl}
                method={challengeArtifact.method || 'POST'}
                target="_top"
                ref={(formNode) => {
                  if (formNode && !formNode.dataset.submitted) {
                    formNode.dataset.submitted = 'true';
                    window.__lastFormNode = formNode;
                    setTimeout(() => {
                      formNode.submit();
                    }, 50);
                  }
                }}
                style={{ display: 'none' }}
              >
                {renderHiddenInputs(challengeArtifact.formFields, challengeArtifact)}
              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
}



import { useEffect, useRef, useState } from 'react';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { formatAmount, getCurrencySymbol } from '../../utils/currencyFormatter';
import './BankRedirectionLoader.scss';

export default function BankRedirectionLoader({ redirectData, onCancel }) {
  const [progress, setProgress] = useState(0);
  const formRef = useRef(null);
  const submittedRef = useRef(false);

  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData) || {};

  const {
    actionUrl,
    method = 'POST',
    autoSubmit = true,
    formFields = {},
    loaderPage = {},
    displayData = {},
    context = {},
  } = redirectData || {};

  // Rotate progress circle smoothly from 0 to 360 degrees over ~1.8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 360) {
          clearInterval(interval);
          return 360;
        }
        return prev + 6;
      });
    }, 30);

    return () => clearInterval(interval);
  }, []);

  // Auto-submit form when progress completes or after delay
  useEffect(() => {
    if (progress >= 360 && autoSubmit !== false && !submittedRef.current && actionUrl) {
      submittedRef.current = true;
      console.log('[BankRedirectionLoader] Auto-submitting redirection form to:', actionUrl, {
        method,
        fieldsCount: Object.keys(formFields || {}).length,
      });
      if (formRef.current) {
        formRef.current.submit();
      }
    }
  }, [progress, autoSubmit, actionUrl, method, formFields]);

  // Robust fallback extraction across QA, Mock, and Production
  const pickFirst = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== '');

  // Prioritize clean 3-letter ISO code (INR, USD) over HTML entity strings (&#8377;)
  const rawCurrencyCode = pickFirst(
    loaderPage.currency,
    redirectData.currency,
    displayData.currency,
    sessionData.order?.currency,
    sessionData.currency,
    'INR'
  );
  const currencySymbol = getCurrencySymbol(rawCurrencyCode || 'INR');

  const rawAmount = pickFirst(
    loaderPage.amount,
    redirectData.amount,
    redirectData.grossAmt,
    redirectData.netAmt,
    redirectData.invoiceAmt,
    displayData.amount,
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
  const amountStr = rawAmount !== '' && rawAmount !== null && rawAmount !== undefined ? formatAmount(rawAmount, rawCurrencyCode || 'INR') : '';

  const merchantName = pickFirst(
    loaderPage.merchantName,
    loaderPage.merchantWebStorename,
    redirectData.merchantName,
    redirectData.merchantWebStorename,
    redirectData.storeName,
    redirectData.settingWebStoreName,
    redirectData.merchant_name,
    displayData.storeName,
    context.merchantProfile?.storeName,
    sessionData.settingWebStoreName,
    sessionData.merchant?.name,
    sessionData.merchantName,
    sessionData.storeName,
    sessionData.merchant_name,
    'Merchant Store'
  );

  const merchantLogo = pickFirst(
    loaderPage.merchantLogo,
    redirectData.merchantLogo,
    redirectData.logoUrl,
    redirectData.merchant_logo,
    displayData.logoUrl,
    context.merchantProfile?.logoUrl,
    sessionData.merchant?.logo,
    sessionData.merchantLogo,
    sessionData.logoUrl
  );

  const bankName = pickFirst(
    loaderPage.bankName,
    redirectData.bankName,
    redirectData.bank_name,
    redirectData.issuingBank,
    redirectData.issuing_bank,
    redirectData.cardBankName,
    redirectData.bank,
    displayData.bankName,
    redirectData.cardTypeDetails?.issuingBank,
    sessionData.bankName,
    sessionData.netBankingBank,
    sessionData.cardBankName,
    'your Bank'
  );

  const bankLogo = pickFirst(
    loaderPage.bankLogo,
    redirectData.bankLogo,
    redirectData.bank_logo,
    redirectData.bankIcon,
    redirectData.bank_icon,
    redirectData.logo,
    displayData.bankLogo,
    sessionData.bankLogo,
    sessionData.bank_logo
  );

  const heading = pickFirst(loaderPage.heading, redirectData.heading, displayData.heading, `Redirecting to ${bankName}`);
  const subHeading = pickFirst(
    loaderPage.subHeading,
    redirectData.subHeading,
    displayData.subHeading,
    'Please wait while we process your request'
  );
  const footerText = pickFirst(loaderPage.footerText, redirectData.footerText, 'Secured by');
  const securedByLogo = pickFirst(loaderPage.securedByLogo, redirectData.securedByLogo);

  useEffect(() => {
    console.log('[BankRedirectionLoader] Dynamic loader active. Extracted display data:', {
      merchantName,
      merchantLogo: !!merchantLogo,
      bankName,
      bankLogo: !!bankLogo,
      amountStr,
      currencySymbol,
      actionUrl,
    });
  }, [merchantName, merchantLogo, bankName, bankLogo, amountStr, currencySymbol, actionUrl]);

  return (
    <div className="bank-redirection-overlay active">
      <div className="payment-banks-popup">
        <div className="seamless-popup-header">
          <div className="merchant-logo">
            {merchantLogo && (
              <span className="mer-logo logo-border">
                <img src={merchantLogo} alt={merchantName} />
              </span>
            )}
            <span className="mer-store-name">
              <span>{merchantName}</span>
            </span>
          </div>

          {amountStr && (
            <div className="seamless-data">
              <span className="payto-text">
                <span className="pay-heading">Paying</span>
                <span className="pay-amount">{currencySymbol} {amountStr}</span>
              </span>
            </div>
          )}
        </div>

        <div className="bank-loader-page">
          <div className="payment-details-data">
            <div className="progress-icons">
              <svg className="progress-svg" viewBox="0 0 100 100">
                <circle
                  className="progress-bg"
                  cx="50"
                  cy="50"
                  r="44"
                />
                <circle
                  className="progress-bar"
                  cx="50"
                  cy="50"
                  r="44"
                  style={{
                    strokeDasharray: 276.46,
                    strokeDashoffset: 276.46 - (276.46 * progress) / 360,
                  }}
                />
              </svg>

              {bankLogo ? (
                <img src={bankLogo} alt={bankName} className="upi-mobile-icon" />
              ) : (
                <div className="upi-mobile-icon fallback-bank-icon">🏦</div>
              )}
            </div>

            <h4 id="redirect-msg">{heading}</h4>
            <p className="processing-text">
              {subHeading}
              <span className="line-bottom"></span>
            </p>
          </div>

          <div className="copy-text response_footer">
            <div className="power-main">
              <span>{footerText}</span>
              {securedByLogo ? (
                <img src={securedByLogo} alt="Secured by" className="secured-logo" />
              ) : (
                <strong className="secured-text">CCAvenue</strong>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hidden Form for Auto-Submission (Tab Replacement) */}
      {actionUrl && (
        <form
          ref={formRef}
          name="MalltoEpay"
          method={method || 'POST'}
          action={actionUrl}
          target="_top"
          style={{ display: 'none' }}
        >
          {Object.entries(formFields || {}).map(([key, val]) => (
            <input key={key} type="hidden" name={key} value={val || ''} />
          ))}
        </form>
      )}
    </div>
  );
}

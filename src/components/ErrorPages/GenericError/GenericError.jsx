import './GenericError.scss';

export default function GenericError({ errorCode, errorMessage, errorList, returnUrl, transactionId, merchantOrderNo, orderUrl }) {
  const displayCode = errorCode || '400';
  const displayMessage = errorMessage || 'Payment request is invalid';

  const redirectUrl = orderUrl || returnUrl;
  let merchantDomain = 'www.merchant.com';
  let hrefUrl = redirectUrl || '#';
  if (redirectUrl) {
    try {
      merchantDomain = new URL(redirectUrl).hostname;
    } catch {
      merchantDomain = redirectUrl;
    }
  }

  let displayIdLabel = null;
  let displayIdValue = null;

  if (transactionId && transactionId !== '0' && transactionId !== 0) {
    displayIdLabel = 'Transaction ID:';
    displayIdValue = transactionId;
  } else if (merchantOrderNo && merchantOrderNo !== '0' && merchantOrderNo !== 0) {
    displayIdLabel = 'Order No:';
    displayIdValue = merchantOrderNo;
  }

  return (
    <>
      <div className="overlay" style={{ display: 'block', position: 'fixed', backgroundColor: 'rgba(57, 57, 57, 0.8)', zIndex: 3, opacity: 1 }} />
      <div className="generic-error-wrapper">
        <div className="opps">
        <img src="/checkout/images/opps.png" alt="opps" />
        <div className="opps-des">
          <h2>{displayCode}</h2>
          {errorList && errorList.length > 0 ? (
            <ul className="error-details-list">
              {errorList.map((err, index) => (
                <li key={index}>{err}</li>
              ))}
            </ul>
          ) : (
            <h3>{displayMessage}</h3>
          )}
          
          {displayIdValue && (
            <div className="transaction-details" style={{ marginTop: '15px', fontSize: '15px', color: '#555', fontWeight: '500' }}>
              {displayIdLabel} <strong>{displayIdValue}</strong>
            </div>
          )}

          <h6>
            You will be redirected to{' '}
            <a href={hrefUrl}>
              {merchantDomain}
            </a>
            <span />
          </h6>
        </div>
        <div className="cc-logo">
          <img src="/checkout/images/cc-logo.png" alt="CCAvenue" className="CCAvenues" />
        </div>
      </div>
      </div>
    </>
  );
}

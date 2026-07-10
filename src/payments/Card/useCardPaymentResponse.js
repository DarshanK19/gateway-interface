import { useEffect } from 'react';

export function useCardPaymentResponse({
  paymentResult,
  responseStatus,
  sessionConfig,
  responseDetails,
  closePaymentResult,
  retrySameCardOption,
}) {
  useEffect(() => {
    const normalizeStatus = (status) => {
      if (status === 'successful' || status === 'completed' || status === 'complete') return 'success';
      if (status === 'failed' || status === 'fail' || status === 'error' || status === 'unsuccessful') return 'failure';
      if (status === 'declined') return 'decline';
      return status;
    };

    const status = normalizeStatus(paymentResult || responseStatus);
    const terminalStatuses = ['success', 'failure', 'awaited', 'decline'];
    const existingModal = document.getElementById('card-jsp-response-modal');

    if (!terminalStatuses.includes(status)) {
      existingModal?.remove();
      return undefined;
    }

    existingModal?.remove();

    const amount = `${sessionConfig?.order?.currencySymbol || ''}${responseDetails.amount}`;
    const isSuccess = status === 'success';
    const isAwaited = status === 'awaited';
    const isDecline = status === 'decline';
    const isFailure = status === 'failure';
    const containerClass = [
      'thanks-popup-container',
      isSuccess ? 'success-payment-popup success-popup' : '',
      isAwaited ? 'awaited-payment-popup' : '',
      isDecline ? 'decline-payment-popup' : '',
      isFailure ? 'fail-payment-popup' : '',
      'active',
    ].filter(Boolean).join(' ');
    const title = isSuccess
      ? 'Payment Successful!'
      : isAwaited
        ? 'Payment Awaited!'
        : isDecline
          ? 'Payment Declined!'
          : 'Payment Unsuccessful!';
    const imageMarkup = isSuccess
      ? '<img src="/checkout/images/mandate_registered_successfully.gif" alt="" class="animation-show" /><img src="/checkout/images/payment_successful_green.png" alt="" class="animation-hide" />'
      : `<img src="${isAwaited ? '/checkout/images/awaited-icon.png' : '/checkout/images/payment_unsuccessful.png'}" alt="" />`;
    const rows = isAwaited
      ? `<tr><td>Amount</td><td><strong>${amount}</strong></td></tr><tr><td>Order #</td><td><strong>${responseDetails.orderId}</strong></td></tr><tr><td>CCAvenue Reference #</td><td><strong>${responseDetails.reference}</strong></td></tr><tr><td>Date</td><td><strong>${responseDetails.date}</strong></td></tr>`
      : `<tr><td>Amount<strong>${amount}</strong></td></tr><tr><td>Order #<strong>${responseDetails.orderId}</strong></td></tr><tr><td>CCAvenue Reference #<strong>${responseDetails.reference}</strong></td></tr><tr><td class="no-border">Date<strong>${responseDetails.date}</strong></td></tr>`;
    const retryMarkup = isFailure || isDecline
      ? `<div class="retry-payments-container payment-border-color"><strong>Retry payment of ${amount} with</strong><div class="retry-btn-list"><button type="button" class="btn btn-fill retry-payment">Same Option</button><button type="button" class="btn btn-fill retry-payment-onther">Another Option</button></div><div class="primary-bg"></div></div>`
      : '';

    const modal = document.createElement('div');
    modal.id = 'card-jsp-response-modal';
    modal.style.position = 'fixed';
    modal.style.inset = '0';
    modal.style.zIndex = '100000';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.maxWidth = '768px';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.margin = 'auto';
    modal.style.paddingRight = window.innerWidth > 767 ? '25px' : '0';
    modal.innerHTML = `<div class="${containerClass} wallet-inline-response"><div class="thanks-popup-content"><div class="${isSuccess ? 'pay-popup' : ''}"><div class="thanks-popup"><div class="popup-header popup-default"><button type="button" class="close card-main-close" aria-label="Close">&times;</button><h2>${imageMarkup}</h2><h5 class="${isAwaited || isFailure || isDecline ? 'unsuccessful-text' : ''}"><strong>${title}</strong></h5>${isFailure || isDecline ? `<h5 class="aborted-text"><strong>${isDecline ? 'Payment Declined!' : 'Payment Aborted!'}</strong></h5>` : ''}<p>${isFailure || isDecline ? 'Payment processing cancelled by user on the bank page' : 'You will be redirected in 5 seconds'}</p></div><div class="popup-body"><div class="popup-info"><table border="0" align="center"><tbody>${rows}</tbody></table></div>${retryMarkup}<div class="go-back">Go back to <a href="http://${responseDetails.merchant}/" title="${responseDetails.merchant}">${responseDetails.merchant}</a></div></div></div></div></div></div>`;

    const responseFrame = document.querySelector('.response-status-container .response-loader-data');
    if (responseFrame) {
      responseFrame.innerHTML = '';
      responseFrame.appendChild(modal);
      modal.style.position = 'absolute';
      modal.style.inset = '0';
      modal.style.maxWidth = 'none';
      modal.style.width = '100%';
      modal.style.height = '100%';
      modal.style.paddingRight = '0';
      modal.style.zIndex = '10';
    } else {
      document.body.appendChild(modal);
    }

    modal.querySelector('.card-main-close')?.addEventListener('click', closePaymentResult);
    modal.querySelector('.retry-payment-onther')?.addEventListener('click', closePaymentResult);
    modal.querySelector('.retry-payment')?.addEventListener('click', () => {
      modal.remove();
      retrySameCardOption();
    });

    const timerId = window.setTimeout(() => {
      const popup = modal.querySelector('.thanks-popup');
      const header = modal.querySelector('.popup-header');
      if (!popup || !header) return;

      header.classList.remove('popup-default');
      popup.style.height = '100%';
      popup.style.bottom = '0';
    }, isSuccess ? 1000 : 500);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [paymentResult, responseStatus, sessionConfig, responseDetails, closePaymentResult, retrySameCardOption]);
}

import { useCheckoutStore } from '../../context/CheckoutContext';
import { useLabels } from '../../hooks/useLabels';
import Contact from '../../steps/Contact/Contact';
import OTP from '../../steps/OTP/OTP';
import Billing from '../../steps/Billing/Billing';
import Shipping from '../../steps/Shipping/Shipping';
import PaymentSelection from '../../steps/PaymentSelection/PaymentSelection';
import Result from '../../steps/Result/Result';
import UPI from '../../payments/UPI/UPI';
import BankRedirectionLoader from '../BankRedirectionLoader/BankRedirectionLoader';
import { getPreviousCheckoutStep } from '../../utils/checkoutStepRules';
import './StepRenderer.scss';

const ExpiredStep = () => {
  const { getLabel } = useLabels();
  return (
    <div className="step-renderer__expired">
      <div className="step-renderer__expired-icon">
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      </div>
      <h2 className="step-renderer__expired-title">{getLabel('session_expired')}</h2>
      <p className="step-renderer__expired-text">Your checkout session has expired. Please restart the payment process.</p>
      <button onClick={() => window.location.reload()} className="step-renderer__expired-btn">
        {getLabel('restart_checkout')}
      </button>
    </div>
  );
};

const ProcessingStep = () => (
  <div className="step-renderer__processing">
    <h2 className="step-renderer__processing-title">Payment processing</h2>
    <p className="step-renderer__processing-text">Your payment is being processed. Please wait while we confirm the transaction.</p>
    <div className="step-renderer__processing-spinner" />
  </div>
);

const stepComponents = {
  CONTACT: Contact,
  OTP: OTP,
  OTP_VERIFICATION: OTP,
  BILLING: Billing,
  SHIPPING: Shipping,
  PAYMENT_SELECTION: PaymentSelection,
  AWAITING_PAYMENT: UPI,
  PROCESSING: ProcessingStep,
  SUCCESS: Result,
  FAILURE: Result,
  EXPIRED: ExpiredStep,
};

export default function StepRenderer({ sessionId }) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const setSessionData = store((state) => state.setSessionData);
  const currentStep = store((state) => state.currentStep) || 'CONTACT';

  if (sessionData?.actionUrl && (sessionData?.formFields || sessionData?.loaderPage)) {
    return <BankRedirectionLoader redirectData={sessionData} />;
  }

  const StepComponent = stepComponents[currentStep] || Contact;
  const handleStepBack = () => {
    const previousStep = getPreviousCheckoutStep(currentStep, sessionData);
    if (!previousStep) return;

    setSessionData({
      ...(sessionData || {}),
      state: previousStep,
    });
  };

  return <StepComponent key={`step-${currentStep}`} sessionId={sessionId} onBack={handleStepBack} />;
}

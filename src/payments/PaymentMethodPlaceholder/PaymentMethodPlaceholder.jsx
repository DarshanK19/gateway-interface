import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import { useCheckoutStore } from '../../context/CheckoutContext';
import '../../steps/shared/steps.scss';

export default function PaymentMethodPlaceholder({ sessionId, onBack, title, description, submitLabel = 'Continue', payload }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const setPaymentError = store((state) => state.setPaymentError);

  const mutation = useMutation({
    mutationFn: () => client.post(`/session/${sessionId}/pay/${payload.endpoint}`, payload.body),
    onSuccess: (data) => setSessionData(data),
    onError: (error) => {
      setPaymentError(error.response?.data?.message || "Payment service is currently unavailable.");
    }
  });

  return (
    <div className="main-template">
      <CheckoutHeader title={title} onBack={onBack} />
      <div className="main-body">
        {mutation.isError && (
          <div className="error-message" style={{ color: '#d32f2f', padding: '12px 16px', backgroundColor: '#fdecea', borderRadius: '8px', marginBottom: '16px', fontSize: '14px', fontWeight: '500' }}>
            {mutation.error?.response?.data?.message || "Payment failed. Please try another method."}
          </div>
        )}
        <div className="inner">
          <div className="inner-content">
            <div className="container">
              <div className="sub-title">{description}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="main-footer">
        <div className="action">
          <button type="button" className="btn btn-fill" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? 'Processing...' : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

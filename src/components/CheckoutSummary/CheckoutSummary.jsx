import { useMemo } from 'react';
import { useCheckoutStore } from '../../context/CheckoutContext';

const stepLabels = {
  CONTACT: 'Contact',
  OTP: 'OTP',
  BILLING: 'Billing',
  SHIPPING: 'Shipping',
  PAYMENT_SELECTION: 'Payment',
  PROCESSING: 'Processing',
  SUCCESS: 'Success',
  FAILURE: 'Failure',
};

const orderedSteps = ['CONTACT', 'OTP', 'BILLING', 'SHIPPING', 'PAYMENT_SELECTION', 'PROCESSING', 'SUCCESS'];

export default function CheckoutSummary() {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const currentState = (sessionData?.state || 'CONTACT').toUpperCase();
  const amount = sessionData?.amount || 'N/A';
  const currency = sessionData?.currency || 'INR';
  const selectedPaymentMethod = sessionData?.selected_payment_method || store((state) => state.selectedPaymentMethod);

  const statusText = useMemo(() => {
    if (currentState === 'SUCCESS') return 'Checkout complete';
    if (currentState === 'FAILURE') return 'Payment failed';
    if (currentState === 'PROCESSING') return 'Waiting for confirmation';
    return `Next: ${stepLabels[currentState] || currentState}`;
  }, [currentState]);

  return (
    <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:w-96">
      <div className="mb-6">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Checkout summary</p>
        <h2 className="mt-3 text-2xl font-semibold text-slate-900">{statusText}</h2>
      </div>
      <div className="space-y-4">
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Total amount</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{amount} {currency}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Payment method</p>
          <p className="mt-2 font-semibold text-slate-900">{selectedPaymentMethod || 'Not selected'}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Active step</p>
          <p className="mt-2 font-semibold text-slate-900">{stepLabels[currentState] || currentState}</p>
        </div>
        <div className="space-y-3">
          {orderedSteps.map((step) => {
            const completed = orderedSteps.indexOf(step) < orderedSteps.indexOf(currentState);
            const active = step === currentState;
            return (
              <div key={step} className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : completed
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  {orderedSteps.indexOf(step) + 1}
                </div>
                <span className={`text-sm ${active ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>
                  {stepLabels[step]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

import { useState } from 'react';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { cancelTransactions } from '../../../api/card';
import Modal from '../BaseModal/BaseModal';
import './PaymentCancellationModal.scss';

const CANCEL_REASONS = [
  { id: '41', label: 'Wish to review my order again' },
  { id: '42', label: 'Have second thoughts about making this payment' },
  { id: '43', label: 'Can not find my Bank/Credit Card in the payment modes' },
  { id: '44', label: 'Wish to pay through another payment mode' },
  { id: '45', label: 'Do not want to share my payment details online' },
  { id: '46', label: 'Other Reason', isOther: true },
];

export default function PaymentCancellationModal({ show, onClose }) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const setSessionData = store((state) => state.setSessionData);
  const [reasonId, setReasonId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const selectedOption = CANCEL_REASONS.find((opt) => opt.id === reasonId);
  const showFeedbackField = reasonId === '46';
  const displayMessage = error || (!reasonId ? 'Please select any of the above reason' : '');

  const handleConfirm = async () => {
    if (!reasonId) {
      setError('Please select any of the above reason');
      return;
    }
    if (showFeedbackField && !feedback.trim()) {
      setError('Please enter your cancellation reason');
      return;
    }

    const cancelComment = showFeedbackField
      ? feedback.trim()
      : selectedOption?.label || '';

    const latestSessionData = store.getState().sessionData || sessionData || {};
    const trackingIdRaw =
      latestSessionData?.trackingId ||
      latestSessionData?.tracking_id ||
      latestSessionData?.transaction_id ||
      latestSessionData?.transactionId ||
      store.getState().sessionId ||
      '';

    const cardName =
      latestSessionData?.cardName ||
      latestSessionData?.cardHolderName ||
      latestSessionData?.customer?.name ||
      '';

    const METHOD_TO_OPTION_MAP = {
      CARD: 'OPTCRDC',
      NETBANKING: 'OPTNBK',
      UPI: 'OPTUPI',
      WALLET: 'OPTWLT',
      EMI: 'OPTEMI',
      NEFT_RTGS: 'OPTNEFT',
      ENACH: 'OPTNACH',
      PAY_LATER: 'OPTPL',
    };

    const activeCardDetails = store.getState().activeCardDetails;
    const selectedPaymentMethod = store.getState().selectedPaymentMethod;

    const paymentOption =
      activeCardDetails?.payOptType ||
      latestSessionData?.paymentOption ||
      latestSessionData?.payOption ||
      METHOD_TO_OPTION_MAP[selectedPaymentMethod] ||
      'OPTCRDC';

    setIsLoading(true);
    setError('');

    try {
      const payload = {
        trackingId: trackingIdRaw,
        cancelComment,
        cardName,
        paymentOption,
      };
      console.log('Triggering cancelTransactions API with dynamic payload:', payload);

      const response = await cancelTransactions(payload);

      const isSuccess =
        response?.success === true ||
        (response?.data &&
          response?.data?.errorCode === 0 &&
          !response?.data?.isError);

      if (isSuccess) {
        const abortedData = response?.data || response || {};
        setSessionData({
          ...(latestSessionData || {}),
          ...abortedData,
          state: 'FAILURE',
          status: 'FAILURE',
          orderStatus: abortedData.orderStatus || 'Aborted',
          transStatus: abortedData.transStatus || 'TS-AUTABRT',
          cancellation_reason: selectedOption?.label || reasonId,
          cancellation_feedback: showFeedbackField ? feedback.trim() : '',
        });
        onClose();
      } else {
        const errorMsg =
          response?.errorMessage ||
          response?.errorDesc ||
          response?.data?.errorMessage ||
          response?.data?.errorDesc ||
          response?.data?.message ||
          response?.error?.errorDescription ||
          response?.error?.message ||
          response?.message ||
          'Something Went Wrong';
        setError(errorMsg);
      }
    } catch (err) {
      const errorMsg =
        err?.errorMessage ||
        err?.errorDesc ||
        err?.data?.errorMessage ||
        err?.message ||
        'Something Went Wrong';
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal title="Payment Cancellation Reason" show={show} onClose={onClose} scope="panel" className="cancellation-feedback-modal">
      <div className="cancel-inner-data" id="cancellation-feedback">
        <div className="cancel-feedback">
          {CANCEL_REASONS.map((option) => {
            const isChecked = reasonId === option.id;
            return (
              <div key={option.id} className="check-radio">
                <input
                  type="radio"
                  name="cancel-feedbacks"
                  id={option.id}
                  checked={isChecked}
                  disabled={isLoading}
                  onChange={() => {
                    setReasonId(option.id);
                    setError('');
                  }}
                />
                <label
                  htmlFor={option.id}
                  onClick={() => {
                    if (!isLoading) {
                      setReasonId(option.id);
                      setError('');
                    }
                  }}
                >
                  {option.isOther ? (
                    <>
                      <input
                        type="text"
                        name="otherReason"
                        className="cancel-input"
                        id="otherReason"
                        placeholder="Other Reason"
                        disabled={!isChecked || isLoading}
                        value={feedback}
                        onChange={(e) => {
                          setFeedback(e.target.value);
                          setError('');
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isChecked && !isLoading) {
                            setReasonId(option.id);
                            setError('');
                          }
                        }}
                      />
                      <span className="radio-before">
                        <span className="radio-after" />
                      </span>
                    </>
                  ) : (
                    <>
                      {` ${option.label}`}
                      <span className="radio-before">
                        <span className="radio-after" />
                      </span>
                    </>
                  )}
                </label>
              </div>
            );
          })}
        </div>
        {displayMessage ? (
          <p className="error-message" style={{ display: 'block' }}>
            {displayMessage}
          </p>
        ) : null}
        <div className="cancel-btn-list">
          <button
            type="button"
            className="select-btn blue-btn confirmCancel btn btn-fill"
            id="cancel-transaction-btn"
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

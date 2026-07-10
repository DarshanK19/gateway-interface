import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { sessionConfig } from '../../utils/sessionConfigHelpers';
import '../../steps/shared/steps.scss';
import '../shared/payments.scss';

export default function PayLater({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const [selectedOption, setSelectedOption] = useState(sessionConfig.payLaterOptions[0]?.id || '');
  const [cardNumber, setCardNumber] = useState('');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (payload) => client.post(`/session/${sessionId}/pay/pay-later`, payload),
    onSuccess: (data) => {
      setError('');
      setSessionData(data);
    },
    onError: (e) => setError(e.message),
  });

  const selectedConfig = sessionConfig.payLaterOptions.find((option) => option.id === selectedOption);

  const handleProceed = () => {
    setError('');
    if (selectedConfig?.requiresCard && !cardNumber.trim()) {
      setError('Please enter the linked card number');
      return;
    }

    mutation.mutate({ provider: selectedOption, card_number: cardNumber.trim() || undefined });
  };

  return (
    <div className="main-template pay-later-sec">
      <CheckoutHeader title="Pay Later" onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="inner-content">
            <div className="container">
              <div className="sub-title">Select pay later option</div>
              <div className="pay-later-opt-container">
                {sessionConfig.payLaterOptions.map((option) => (
                  <div key={option.id} className="wallet-types">
                    <div className="wallet-list">
                      <div className="check-radio">
                        <input
                          type="radio"
                          id={`pay-later-${option.id}`}
                          name="pay-later-option"
                          checked={selectedOption === option.id}
                          onChange={() => setSelectedOption(option.id)}
                        />
                        <label htmlFor={`pay-later-${option.id}`}>
                          <span className="title-heading">{option.label}</span>
                          <span className="radio-before"><span className="radio-after" /></span>
                        </label>
                      </div>
                    </div>
                    <div className={`pay-later-logo ${option.id}`} />
                  </div>
                ))}
              </div>

              {selectedConfig?.requiresCard && (
                <div className="field" style={{ marginTop: 16 }}>
                  <div className={`form-group${cardNumber ? ' active' : ''}`}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder=" "
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                    />
                    <label className="control-label">Linked Card Number</label>
                  </div>
                </div>
              )}

              {error && <div className="error-text" style={{ marginTop: 8 }}>{error}</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        <div className="action">
          <button type="button" className="btn btn-fill" disabled={mutation.isPending} onClick={handleProceed}>
            {mutation.isPending ? 'Processing...' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}

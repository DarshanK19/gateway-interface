import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import CheckoutHeader from '../../components/CheckoutHeader/CheckoutHeader';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { sessionConfig } from '../../utils/sessionConfigHelpers';
import '../../steps/shared/steps.scss';
import '../shared/payments.scss';

const ACCOUNT_TYPES = ['Savings', 'Current'];

export default function ENach({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const [bankId, setBankId] = useState(sessionConfig.netbankingAllBanks[0]?.id || '');
  const [accountType, setAccountType] = useState(ACCOUNT_TYPES[0]);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (payload) => client.post(`/session/${sessionId}/pay/enach`, payload),
    onSuccess: (data) => {
      setError('');
      setSessionData(data);
    },
    onError: (e) => setError(e.message),
  });

  const handleProceed = () => {
    setError('');
    if (!agree) {
      setError('Please accept the e-NACH mandate note');
      return;
    }

    mutation.mutate({ bank: bankId, account_type: accountType });
  };

  return (
    <div className="main-template e-nach-sec">
      <CheckoutHeader title="E-NACH" onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="inner-content">
            <div className="container enach-form">
              <div className="enach-note">
                <p><strong>Amount:</strong> {sessionConfig.enach.amount}</p>
                <p><strong>Frequency:</strong> {sessionConfig.enach.frequency}</p>
                <p><strong>Schedule Date:</strong> {sessionConfig.enach.scheduleDate}</p>
                <p><strong>Expiry Date:</strong> {sessionConfig.enach.expiryDate}</p>
                <p><strong>Merchant Name:</strong> {sessionConfig.enach.merchantName}</p>
              </div>

              <div className="shipping-select dropdown-select select-top" style={{ marginTop: 18 }}>
                <label>Bank</label>
                <select className="form-select" value={bankId} onChange={(e) => setBankId(e.target.value)}>
                  {sessionConfig.netbankingAllBanks.map((bank) => (
                    <option key={bank.id} value={bank.id}>{bank.name}</option>
                  ))}
                </select>
              </div>

              <div className="account-value enach-inline-radio">
                {ACCOUNT_TYPES.map((type) => (
                  <div key={type} className="check-radio">
                    <input
                      type="radio"
                      id={`enach-${type}`}
                      name="enach-account-type"
                      checked={accountType === type}
                      onChange={() => setAccountType(type)}
                    />
                    <label htmlFor={`enach-${type}`}>
                      {type}
                      <span className="radio-before"><span className="radio-after" /></span>
                    </label>
                  </div>
                ))}
              </div>

              <div className="checkbox save-card enach-checkbox">
                <input type="checkbox" id="enach-agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <label htmlFor="enach-agree">
                  I authorize this e-NACH mandate.
                  <span className="checkbox-before" /><span className="tick-before" /><span className="tick-after" />
                </label>
              </div>

              {error && <div className="error-text" style={{ marginTop: 8 }}>{error}</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        <div className="action">
          <button type="button" className="btn btn-fill" disabled={mutation.isPending} onClick={handleProceed}>
            {mutation.isPending ? 'Processing...' : 'Create Mandate'}
          </button>
        </div>
      </div>
    </div>
  );
}

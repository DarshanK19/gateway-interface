import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import { useCheckoutStore } from '../../context/CheckoutContext';
import { useOffers } from '../../hooks/useOffers';
import { sessionConfig } from '../../config/sessionConfig';
import FooterAmount from '../../components/FooterAmount/FooterAmount';
import OffersPanel from '../../components/OffersPanel/OffersPanel';

/**
 * Migration of EMI Payment Gateway components from JSP to React.
 * Porting: emi.jsp, emi-credit-card.jsp, emi-debit-card.jsp, emi-no-cost.jsp, emi-cardless.jsp
 */

function ArrowRight() {
  return (
    <span className="arrow-right">
      <svg className="arrow-svg" width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
        <g fillRule="evenodd">
          <path className="line-arrow" d="M0 5h7" />
          <path className="tip-arrow" d="M1 1l4 4-4 4" />
        </g>
      </svg>
    </span>
  );
}



function EMITabs({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'credit-card-emi', label: 'Credit Card' },
    { id: 'debit-card-emi', label: 'Debit Card' },
    { id: 'no-cost-emi', label: 'No Cost' },
    { id: 'cardless-emi', label: 'Cardless' },
  ];

  return (
    <div className="emi-top-header">
      <div className="emi-payment-options">
        {tabs.map((tab) => (
          <a
            key={tab.id}
            href="javascript:void(0);"
            className={`emi-payment-list ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </a>
        ))}
      </div>
      {activeTab === 'credit-card-emi' && <div className="search-panel">
        <div className="search-relative">
          <div className="search-control">
            <input className="form-control inputs-value input-focus coupon-control" type="text" placeholder="Search Bank " id="search-code" />
            <button className="primary-link search-btn" disabled>
              <svg viewBox="0 0 512 512">
                <path d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z" />
              </svg>
            </button>
          </div>
        </div>
      </div>}
    </div>
  );
}

function EMIPlanItem({ plan, selected, onSelect }) {
  return (
    <div className={`emi-list ${selected ? 'active' : ''}`} onClick={onSelect}>
      <div className="emi-plan-check">
        <span className="title-heading">
          <strong>{plan.monthly} x {plan.tenure} month</strong>
          {plan.isNoCost ? (
            <span className="emi-nocost-text"> No Cost EMI</span>
          ) : (
            <span> Interest {plan.interest} @ {plan.rate} p.a.</span>
          )}
        </span>
        <span className="emi-total-cost">
          <strong>{plan.total}</strong>
          <span>Total Cost</span>
        </span>
      </div>
      {selected && (
        <div className="emi-option-details" style={{ display: 'block' }}>
          <div className={`emi-list-details ${plan.isNoCost ? 'no-cost' : ''}`}>
            <div className="plan-emi-rate interest-rate">
              <strong>Principal Amount </strong>
              <span>{plan.principal}</span>
            </div>
            <div className="plan-emi-rate interest-amount">
              <strong>Interest</strong>
              <span className={plan.isNoCost ? 'no-cost' : ''}>{plan.interest} @{plan.rate} p.a</span>
            </div>
            {plan.isNoCost && (
              <div className="plan-emi-rate emi-discount-amount">
                <strong>EMI Discount</strong>
                <span className="no-cost primary-link">{plan.interest}</span>
              </div>
            )}
            <div className="plan-emi-rate totalpay-amount">
              <strong>Total {plan.isNoCost ? 'EMI Cost' : 'Cost'}</strong>
              <span>{plan.total}</span>
            </div>
          </div>
          <div className="emi-plan-des emi-info">
            <ul className="debit-emi-text-list">
              {plan.isNoCost ? (
                <>
                  <li>You get an upfront "EMI discount" of <strong>{plan.interest}</strong> equal to the interest charged by your bank.</li>
                  <li>Your card will be charged for <strong>{plan.total}</strong> + Platform Fee & GST as applicable</li>
                </>
              ) : (
                <li>Your card will be charged for <strong>{plan.total}</strong> + Platform Fee & GST as applicable</li>
              )}
              <li>Bank processing fee of <strong>{currencySymbol}200.00</strong> + GST on interest would be charged</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function HDFCDebitForm() {
  const [option, setOption] = useState('pancard'); // 'card' or 'pancard'

  return (
    <div className="debit-card-form">
      <div className="card-container">
        <div className="row">
          <div className="col col-12">
            <div className="form-group">
              <input className="form-control inputs-value input-focus mobile-no" type="tel" placeholder=" " defaultValue="9874563210" />
              <label className="control-label">Mobile Number (Registered with bank)</label>
              <div className="error-text">Enter Mobile Number</div>
            </div>
          </div>
          <div className="col col-12">
            <div className="account-value hdfc-emi-value inputs-value">
              <div className="check-radio">
                <input
                  type="radio"
                  name="hdfc-emi-option"
                  id="hdfc-card"
                  checked={option === 'card'}
                  onChange={() => setOption('card')}
                />
                <label htmlFor="hdfc-card">
                  Card Number
                  <span className="radio-before"><span className="radio-after"></span></span>
                </label>
              </div>
              <div className="check-radio">
                <input
                  type="radio"
                  name="hdfc-emi-option"
                  id="hdfc-pancard"
                  checked={option === 'pancard'}
                  onChange={() => setOption('pancard')}
                />
                <label htmlFor="hdfc-pancard">
                  Pan Number
                  <span className="radio-before"><span className="radio-after"></span></span>
                </label>
              </div>
            </div>
          </div>
          {option === 'card' && (
            <div className="col col-12 card-dt" id="hdfc-card-number">
              <div className="form-group card">
                <span className="card-list card_icon"></span>
                <input className="form-control inputs-value input-focus" id="emi-hdfc-card" type="tel" placeholder=" " maxLength="22" />
                <label className="control-label">Card Number</label>
                <div className="error-text">Enter a valid card number</div>
              </div>
            </div>
          )}
          {option === 'pancard' && (
            <div className="col col-12 card-dt" id="hdfc-pancard-number">
              <div className="form-group">
                <input className="form-control inputs-value input-focus" id="emi-credit-pancard" type="text" placeholder=" " maxLength="22" />
                <label className="control-label">Pan Number</label>
                <div className="error-text">Enter a valid Pan number</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BankOptionList({ bank, isOpen, onToggle, selectedPlan, onSelectPlan, type }) {
  const plans = bank.plans || [];

  return (
    <div className={`bank-option-list ${isOpen ? 'bank-option-active' : ''}`} onClick={() => !isOpen && onToggle()}>
      <div className="bank-option-heading" onClick={(e) => {
        if (isOpen) {
          e.stopPropagation();
          onToggle();
        }
      }}>
        <div className={`bank-logo ${bank.id === 'StateBankofIndia' ? 'sbi-bank' : bank.id === 'AxisBank' ? 'axis-bank' : bank.id === 'HDFCBank' ? 'hdfc-bank' : ''}`}>
          <img src={bank.icon} alt={bank.name} />
        </div>
        <div className="bank-emi-desc">
          <span className="emi-heading">
            <span className="heading-title">{bank.name}</span>
            {(type === 'no-cost-emi' || bank.hasNoCost) && <span className="heading-nocost emi-nocost-text"> No Cost EMI Available</span>}
          </span>
          <span className="emi-small">{bank.emiText}</span>
        </div>
        <a href="javascript:void(0);" className="arrow-action"></a>
      </div>
      {isOpen && (
        <div className="emi-plan-list-all emi-banks-tenure" style={{ display: 'block' }}>
          {type === 'debit-card-emi' && bank.id === 'HDFCBank' && (
            <HDFCDebitForm />
          )}
          {plans.map((plan, idx) => (
            <EMIPlanItem
              key={idx}
              plan={plan}
              selected={selectedPlan === `${bank.id}-${idx}`}
              onSelect={() => onSelectPlan(`${bank.id}-${idx}`)}
            />
          ))}
          <div className="emi-list make-full-payment">
            <div className="emi-plan-check">
              <span className="title-heading primary-link">Make full payment</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CardlessOptionList({ option, isOpen, onToggle, mobileNumber, onMobileChange, openBank, onToggleBank, selectedPlan, onSelectPlan }) {
  return (
    <div className={`cardless-option-list ${isOpen ? 'active' : ''}`} onClick={() => !isOpen && onToggle()}>
      <div className="cardless-option-heading" onClick={(e) => {
        if (isOpen) {
          e.stopPropagation();
          onToggle();
        }
      }}>
        <div className="cardless-logo">
          <img src={option.icon} alt={option.name} />
        </div>
        <div className="cardless-emi-desc">
          <span className="emi-heading">
            <span className="heading-title">{option.name}</span>
          </span>
        </div>
        <a href="javascript:void(0);" className="arrow-action"></a>
      </div>
      {isOpen && (
        <div className="cardless-banks-tenure" style={{ display: 'block' }}>
          <div className="insta-emi-bank-tenure">
            <div className="insta-card-form-data show-emi" id="instacred-value">
              <div className="field">
                <div className="form-group">
                  <input
                    className="form-control inputs-value input-focus mobile-no"
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => onMobileChange(e.target.value)}
                    placeholder=" "
                  />
                  <label className="control-label">Mobile Number (Registered with bank)</label>
                  <div className="error-text">Enter Mobile Number</div>
                </div>
              </div>
            </div>
          </div>
          <div className="insteademi-plan">
            <div className="emi-banks-plans">
              {option.banks.map((bank) => (
                <BankOptionList
                  key={bank.id}
                  bank={bank}
                  type="cardless-emi"
                  isOpen={openBank === bank.id}
                  onToggle={() => onToggleBank(bank.id)}
                  selectedPlan={selectedPlan}
                  onSelectPlan={onSelectPlan}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EMI({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const appliedOffer = store((state) => state.appliedOffer);
  const orderAmount = sessionConfig.order.amount;

  const [selectedType, setSelectedType] = useState(null);
  const [openBank, setOpenBank] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isCardlessOpen, setIsCardlessOpen] = useState(true);
  const [mobileNumber, setMobileNumber] = useState('9874563210');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (payload) => client.post(`/session/${sessionId}/pay/emi`, payload),
    onSuccess: (data) => setSessionData(data),
    onError: (e) => setError(e.message),
  });

  const handleBack = () => {
    if (selectedType) {
      setSelectedType(null);
      setOpenBank(null);
      setSelectedPlan(null);
    } else {
      onBack();
    }
  };

  const handleProceed = () => {
    setError('');

    if (!selectedType) {
      setError('Please select EMI option');
      return;
    }

    if (selectedType === 'cardless-emi' && !/^\d{10}$/.test(mobileNumber)) {
      setError('Enter Mobile Number');
      return;
    }

    if (!selectedPlan) {
      setError('Please select EMI plan');
      return;
    }

    mutation.mutate({ emi_type: selectedType, plan_id: selectedPlan });
  };

  const renderIndex = () => (
    <div className="main-body">
      <div className="inner">
        <div className="sub-title">Select EMI option</div>
        <div className="emi-content inner-content">
          <div className="container">
            <div className="emi-bank-options">
              {sessionConfig.emiOptions.map((option) => (
                <div
                  key={option.id}
                  className="emi-bank-options-list"
              onClick={() => {
                setSelectedType(option.id);
                setError('');
              }}
                  role="button"
                  tabIndex={0}
                >
                  <span className="emi-heading">
                    <span className="heading-title">{option.label}</span>
                    <span className="payment-option-list">
                      {option.icons.map((icon, idx) => (
                        <span key={idx} className="icon-circle">
                          <img src={icon} alt={`${option.label}`} />
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="emi-small">{option.emiText}</span>
                  <ArrowRight />
                </div>
              ))}
            </div>
            {error && <div className="temporarily-down-error card-top-error" style={{ display: 'block' }}>{error}</div>}
          </div>
        </div>
      </div>
    </div>
  );

  const renderEMIFlow = () => {
    const configData = sessionConfig.emiBankPlans[selectedType] || [];

    return (
      <div className="main-body">
        <EMITabs activeTab={selectedType} onTabChange={setSelectedType} />
        <div className="inner">
          <div className={`card-emi-content inner-content ${selectedType === 'cardless-emi' ? 'inners-content' : ''}`}>
            <div className="container">
              {selectedType === 'cardless-emi' ? (
                <div className="emi-banks-plans cardless-plans">
                  {configData.map((option) => (
                    <CardlessOptionList
                      key={option.id}
                      option={option}
                      isOpen={isCardlessOpen}
                      onToggle={() => setIsCardlessOpen(!isCardlessOpen)}
                      mobileNumber={mobileNumber}
                      onMobileChange={(value) => {
                        setMobileNumber(value.replace(/\D/g, '').slice(0, 10));
                        setError('');
                      }}
                      openBank={openBank}
                      onToggleBank={(id) => setOpenBank(openBank === id ? null : id)}
                      selectedPlan={selectedPlan}
                      onSelectPlan={(plan) => {
                        setSelectedPlan(plan);
                        setError('');
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="emi-banks-plans">
                  {configData.map((bank) => (
                    <BankOptionList
                      key={bank.id}
                      bank={bank}
                      type={selectedType}
                      isOpen={openBank === bank.id}
                      onToggle={() => setOpenBank(openBank === bank.id ? null : bank.id)}
                      selectedPlan={selectedPlan}
                      onSelectPlan={(plan) => {
                        setSelectedPlan(plan);
                        setError('');
                      }}
                    />
                  ))}
                </div>
              )}
              {error && <div className="temporarily-down-error card-top-error" style={{ display: 'block' }}>{error}</div>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const getContainerClass = () => {
    const { availableOffers, availableCoupons } = useOffers();
    const hasOffers = (availableOffers && availableOffers.length > 0) || (availableCoupons && availableCoupons.length > 0);
    const offerClass = (appliedOffer ? "offer-applied " : "") + (hasOffers ? "available-offer" : "");
    if (!selectedType) return `main-template emi ${offerClass}`;
    const noSearchClass =
      selectedType === 'debit-card-emi' || selectedType === 'cardless-emi'
        ? ' no-search-panel'
        : '';
    return `main-template emi-main-sec ${selectedType}${noSearchClass} ${offerClass}`;
  };

  return (
    <div className={getContainerClass()} id={selectedType || "emi"}>
      <div className="main-header">
        <div className="header-top">
          <span className="back-icon" onClick={handleBack} role="button" tabIndex={0}>
            <svg viewBox="0 0 15 14" width="15" height="14">
              <use xlinkHref="#back-arrow-icon"></use>
            </svg>
          </span>
          <span className="title">EMI Plans</span>
        </div>
        <OffersPanel contextTitle="EMI" />
      </div>

      {!selectedType ? renderIndex() : renderEMIFlow()}

      <div className="main-footer">
        <FooterAmount amount={orderAmount} />
        <div className="action">
          <button
            id="global-pay-now-btn"
            type="button"
            className="btn btn-fill btn-loading-effect"
            disabled={mutation.isPending}
            onClick={handleProceed}
          >
            {mutation.isPending ? <span className="btn-loader" /> : 'Proceed'}
          </button>
        </div>
      </div>
    </div>
  );
}

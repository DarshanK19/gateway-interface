import { useMemo, useState } from 'react';
import Modal from '../../Modals/BaseModal/BaseModal';
import FooterAmount from '../../FooterAmount/FooterAmount';
import { sessionConfig } from '../../../config/sessionConfig';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import './NeftRtgsStep.scss';

function resolveBankById(bankId) {
  return (
    sessionConfig.neftRtgs.featuredBanks.find((bank) => bank.id === bankId) ||
    sessionConfig.netbankingAllBanks.find((bank) => bank.id === bankId) ||
    null
  );
}

export default function NeftRtgsStep({
  onBack,
  onNext,
  amountLabel,
  initialBankId = '',
}) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const pricing = store((state) => state.pricing);
  const [currentStep, setCurrentStep] = useState('select');
  const [selectedBank, setSelectedBank] = useState(() => resolveBankById(initialBankId));
  const [showError, setShowError] = useState(false);
  const [showBanksModal, setShowBanksModal] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBankIconError, setSelectedBankIconError] = useState(false);
  const selectedBankId = selectedBank?.id || '';
  const resolvedAmount = amountLabel || sessionData?.amount || pricing?.total || sessionConfig.order.amount;

  const filteredBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();

    if (!query) {
      return sessionConfig.netbankingAllBanks;
    }

    return sessionConfig.netbankingAllBanks.filter((bank) =>
      bank.name.toLowerCase().includes(query)
    );
  }, [bankSearch]);

  const handleSelectBank = (bankOrId) => {
    const nextBank =
      typeof bankOrId === 'string'
        ? resolveBankById(bankOrId)
        : bankOrId;

    setSelectedBank(nextBank);
    setShowError(false);
    setSelectedBankIconError(false);
  };

  const handleNext = () => {
    if (!selectedBankId) {
      setShowError(true);
      return;
    }

    setCurrentStep('beneficiary');
    onNext?.(selectedBank);
  };

  const handleOpenBankModal = () => {
    setBankSearch('');
    setShowBanksModal(true);
  };

  const handleBankModalSelect = (bankId) => {
    handleSelectBank(bankId);
    setShowBanksModal(false);
  };

  const handleBack = () => {
    if (currentStep === 'beneficiary') {
      setCurrentStep('select');
      return;
    }

    onBack?.();
  };

  return (
    <section className="main-template netbanking-sec neft-rtgs-sec" id="neft-rtgs">
      <div className="main-header">
        <button
          type="button"
          className="back-icon"
          onClick={handleBack}
          aria-label="Back to payment options"
        >
          <svg viewBox="0 0 15 14" width="15" height="14" aria-hidden="true">
            <path
              d="M7.222 1 .93 7l6.292 6 1.04-1.088L3.804 7.66H14V6.34H3.803l4.46-4.252L7.222 1Z"
              fill="currentColor"
            />
          </svg>
        </button>
        <span className="title">
          {currentStep === 'beneficiary'
            ? sessionConfig.neftRtgs.howToPayTitle
            : sessionConfig.neftRtgs.title}
        </span>
      </div>

      <div className="main-body">
        <div className="inner">
          {currentStep === 'select' ? (
            <>
              <h3 className="sub-title neft-rtgs-sub-title">{sessionConfig.neftRtgs.subtitle}</h3>
              <div className="netbanking-content inner-content">
                <div className="container">
                  <div className="netbanking-list">
                    <ul>
                      {sessionConfig.neftRtgs.featuredBanks.map((bank) => {
                        const isSelected = selectedBankId === bank.id;

                        return (
                          <li key={bank.id}>
                            <a
                              href="#"
                              className={[
                                'neft-bank-option',
                                bank.cssClass,
                                isSelected ? 'is-selected' : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                              onClick={(event) => {
                                event.preventDefault();
                                handleSelectBank(resolveBankById(bank.id) || bank);
                              }}
                            >
                              <span className="bank-logo">
                                <img src={bank.icon} alt={bank.label} />
                              </span>
                              <span className="bank-text">{bank.shortLabel || bank.label}</span>
                            </a>
                            <span className="banking-list-after" />
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="netbanking-select">
                    <button
                      type="button"
                      className={`select-banks form-select form-group ${showError ? 'has-error' : ''}`}
                      onClick={handleOpenBankModal}
                    >
                      {selectedBank?.icon && !selectedBankIconError ? (
                        <img
                          key={`${selectedBank.id}-${selectedBank.icon}-${selectedBank.name || selectedBank.label}`}
                          className="selected-bank-icon"
                          src={selectedBank.icon}
                          alt={selectedBank.name || selectedBank.label || 'Selected bank'}
                          onError={() => setSelectedBankIconError(true)}
                        />
                      ) : null}
                      {selectedBank && (!selectedBank.icon || selectedBankIconError) ? (
                        <span className="selected-bank-icon selected-bank-icon-placeholder" aria-hidden="true" />
                      ) : null}
                      <span className="selected-bank-name">
                        {selectedBank?.name ||
                          selectedBank?.label ||
                          sessionConfig.neftRtgs.selectAnotherBankLabel}
                      </span>
                      <span className="select-banks-arrow" aria-hidden="true">
                        <svg viewBox="0 0 12 8" width="12" height="8">
                          <path d="M1.41.59 6 5.17 10.59.59 12 2l-6 6-6-6L1.41.59Z" fill="currentColor" />
                        </svg>
                      </span>
                    </button>
                    <div className={`error-text ${showError ? 'is-visible' : ''}`}>
                      {sessionConfig.neftRtgs.selectBankError}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="neft-rtgs-beneficiary-content inner-content">
              <div className="container">
                <div className="neft-data-details">
                  <h4>{sessionConfig.neftRtgs.beneficiary.dataHeading}</h4>
                  <p>{sessionConfig.neftRtgs.beneficiary.stepOne}</p>
                  <div className="neft-bank-detail">
                    {sessionConfig.neftRtgs.beneficiary.paymentRows.map((row) => (
                      <div key={row.id} className="bank-info-pay">
                        <strong>{row.label}</strong>
                        <span>{row.value}</span>
                      </div>
                    ))}
                  </div>
                  <p>{sessionConfig.neftRtgs.beneficiary.stepTwo}</p>
                  <div className="pay-note">
                    <p>
                      For <strong>OFFLINE PAYMENT</strong>,{' '}
                      <a
                        href={sessionConfig.neftRtgs.beneficiary.offlineChallanUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {sessionConfig.neftRtgs.beneficiary.offlineChallanText}
                      </a>{' '}
                      &amp; print the challan. Visit your bank branch with the printed challan and
                      make payment to the stated beneficiary by March 10, 2021.
                    </p>
                    <p>
                      <strong>Note:</strong> We have also sent above details to your email ID.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="main-footer">
        <FooterAmount
          amount={resolvedAmount}
        />
        <div className="action">
          {currentStep === 'select' ? (
            <button type="button" className="btn btn-fill btn-loading-effect" onClick={handleNext}>
              Next
            </button>
          ) : (
            <a
              href={sessionConfig.neftRtgs.beneficiary.loginUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-fill btn-loading-effect"
            >
              {sessionConfig.neftRtgs.beneficiary.loginLabel}
            </a>
          )}
        </div>
      </div>

      <Modal
        title={sessionConfig.neftRtgs.selectAnotherBankLabel}
        show={showBanksModal}
        onClose={() => setShowBanksModal(false)}
        scope="panel"
      >
        <div className="neft-banks-modal">
          <div className="neft-banks-modal__search">
            <span className="neft-banks-modal__search-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" width="16" height="16">
                <path
                  d="M8.5 2a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm0 1.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm5.85 10.79 3.43 3.42-1.06 1.06-3.42-3.43 1.05-1.05Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <input
              type="text"
              value={bankSearch}
              onChange={(event) => setBankSearch(event.target.value)}
              placeholder="Search bank"
              aria-label="Search bank"
            />
          </div>
          <div className="neft-banks-modal__list">
                    {filteredBanks.map((bank) => {
                      const isSelected = selectedBankId === bank.id;

              return (
                  <button
                  key={bank.id}
                  type="button"
                  className={`neft-banks-modal__item ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleBankModalSelect(bank)}
                >
                  <span className="neft-banks-modal__item-icon">
                    <img src={bank.icon} alt={bank.name} />
                  </span>
                  <span className="neft-banks-modal__item-name">{bank.name}</span>
                </button>
              );
            })}
            {!filteredBanks.length ? (
              <div className="neft-banks-modal__empty">No banks found.</div>
            ) : null}
          </div>
        </div>
      </Modal>
    </section>
  );
}

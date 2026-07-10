import './Loader.scss';

function SkeletonLine({ className = '' }) {
  return <div className={`loader__skeleton ${className}`.trim()} />;
}

export default function Loader() {
  return (
    <div className="wrapper loader-page" aria-hidden="true">
      <div className="content">
        <div className="info-section">
          <div className="overlay info-overlay" />
          <div className="loader loader--merchant">
            <div className="loader__merchant-header">
              <SkeletonLine className="loader__logo" />
              <div className="loader__merchant-heading">
                <SkeletonLine className="loader__title" />
                <SkeletonLine className="loader__subtitle" />
              </div>
            </div>

            <div className="loader__hero-card">
              <SkeletonLine className="loader__amount" />
              <SkeletonLine className="loader__hero-line" />
              <SkeletonLine className="loader__hero-line loader__hero-line--short" />
            </div>

            <div className="loader__info-list">
              <SkeletonLine className="loader__info-row" />
              <SkeletonLine className="loader__info-row" />
              <SkeletonLine className="loader__info-row loader__info-row--short" />
            </div>
          </div>
        </div>

        <div className="main-section">
          <div className="overlay main-overlay" />
          <div className="loader__checkout main-template payment-option available-offer">
            <div className="loader__checkout-header">
              <SkeletonLine className="loader__back-button" />
              <SkeletonLine className="loader__payment-title" />
            </div>

            <div className="main-body">
              <div className="inner">
                <div className="payment-content inner-content">
                  <div className="container loader__payment-container">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div key={index} className="payment-types loader__payment-types">
                        <div className="payment-options loader__payment-options">
                          <span className="payment-icon loader__payment-icon-wrap">
                            <SkeletonLine className="loader__payment-icon" />
                          </span>
                          <SkeletonLine className="loader__payment-name" />
                          <SkeletonLine className="loader__payment-offer" />
                          <span className="payment-option-list loader__payment-option-list">
                            <SkeletonLine className="loader__mini-icon" />
                            <SkeletonLine className="loader__mini-icon" />
                            <SkeletonLine className="loader__mini-icon" />
                          </span>
                          <SkeletonLine className="loader__payment-arrow" />
                        </div>
                        <span className="payment-hover-bg" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="main-footer loader__payment-footer">
              <div className="loader__footer-amount">
                <SkeletonLine className="loader__amount-label" />
                <SkeletonLine className="loader__amount-value" />
              </div>
              <div className="action loader__footer-action">
                <SkeletonLine className="loader__cta" />
              </div>
            </div>
          </div>
        </div>

        <div className="spacer">
          <div className="spacer-overlay" />
        </div>
      </div>
    </div>
  );
}

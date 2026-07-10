import { useStepStore } from '../../../store/stepStore';
import { getSessionConfig } from '../../../config/sessionConfig';
import './MerchantFooter.scss';

export default function MerchantFooter() {
  const sessionData = useStepStore((state) => state.sessionData);
  const themeAsset = sessionData?.uiConfig?.theme?.asset || sessionData?.theme?.asset || null;
  const securityBadge =
    sessionData?.secured_by ||
    sessionData?.securedBy ||
    sessionData?.merchant?.securedBy ||
    'Secured by';

  return (
    <footer className="merchant-footer">
      {themeAsset && (
        <div className="merchant-footer__asset">
          <img src={themeAsset} alt="Theme illustration" loading="lazy" />
        </div>
      )}
      <div className="merchant-footer__badge">
        <svg fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
        </svg>
        <span>{securityBadge}</span>
      </div>
    </footer>
  );
}

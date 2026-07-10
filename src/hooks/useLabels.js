import { useCheckoutStore } from '../context/CheckoutContext';
import { useTranslation } from 'react-i18next';

// Minimal fallback for legacy labels (if needed for non-i18n custom cases)
const legacyLabelOverrides = {
  // Add any custom overrides here if needed
};

export const useLabels = () => {
  const store = useCheckoutStore();
  const language = store((state) => state.language);
  const uiConfig = store((state) => state.uiConfig);
  const { t: i18nT } = useTranslation();

  const getLabel = (key) => {
    // First check merchant-provided labels from uiConfig
    if (uiConfig?.labels && uiConfig.labels[key]) {
      const label = uiConfig.labels[key];
      return label[language] || label.en || key;
    }

    // Then check legacy overrides
    if (legacyLabelOverrides[key]) {
      const label = legacyLabelOverrides[key];
      return label[language] || label.en || key;
    }

    // Finally, use i18next (source of truth for all app labels)
    return i18nT(key, key);
  };

  return { getLabel, language };
};
import { useEffect } from 'react';
import { useCheckoutStore } from '../../context/CheckoutContext';
import i18n from '../../i18n';

export default function LanguageProvider({ children }) {
  const store = useCheckoutStore();
  const language = store((state) => state.language);

  useEffect(() => {
    if (language) {
      i18n.changeLanguage(language).catch(() => { });
    }
  }, [language]);


  return <>{children}</>;
}

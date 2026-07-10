import { useEffect } from 'react';
import { useCheckoutStore } from '../../context/CheckoutContext';

const getThemeVarEntries = (theme) => {
  if (!theme) return [];

  const colors = theme.colors || {};
  const brandColor = colors.brand || colors.brandColor || theme.brand_color || theme.brandColor || theme.primary_color || theme.primaryColor;
  const contentColor = colors.content || colors.contentColor || theme.content_color || theme.contentColor || theme.text_color || theme.textColor;
  const highlightColor = colors.highlight || colors.highlightColor || theme.highlight_color || theme.highlightColor || theme.accent_color || theme.accentColor;

  return [
    ['--brand-color', brandColor],
    ['--content-color', contentColor],
    ['--highlight-color', highlightColor],
  ].filter(([, value]) => typeof value === 'string' && value.trim());
};

function getContrastColor(hexColor) {
  if (!hexColor) return '#ffffff';
  hexColor = hexColor.replace('#', '');
  if (hexColor.length === 3) {
    hexColor = hexColor[0] + hexColor[0] + hexColor[1] + hexColor[1] + hexColor[2] + hexColor[2];
  }
  const r = parseInt(hexColor.substr(0, 2), 16);
  const g = parseInt(hexColor.substr(2, 2), 16);
  const b = parseInt(hexColor.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  // Return dark color for light backgrounds, white for dark backgrounds
  return luminance < 0.75 ? '#ffffff' : '#101010';
}


export default function ThemeProvider({ children }) {
  const store = useCheckoutStore();
  const uiConfig = store((state) => state.uiConfig);
  const sessionData = store((state) => state.sessionData);
  const theme = uiConfig?.theme;

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const themeClass = `theme-${theme?.name?.toLowerCase() || 'default'}`;

    body.classList.add('rect-theme');
    body.classList.add(themeClass);

    Object.entries(theme?.colors || {}).forEach(([key, value]) => {
      if (typeof value === 'string' && value.trim()) {
        root.style.setProperty(`--theme-${key}`, value);
      }
    });

    getThemeVarEntries(theme).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    // Extract dynamic colors directly from the checkout session API
    if (sessionData) {
      // The variables might be directly on sessionData, or nested under transactionForm
      const themeSource = sessionData.transactionForm || sessionData;

      // console.log('Applying theme from session data:', themeSource);

      if (themeSource.pageForm) {
        root.style.setProperty('--color', themeSource.pageForm);
        root.style.setProperty('--brand-color', themeSource.pageForm); // The SCSS primarily uses this!
        root.style.setProperty('--paymenttext-color', getContrastColor(themeSource.pageForm));
      }
      if (themeSource.pageHeader) {
        root.style.setProperty('--page-header', themeSource.pageHeader);
      }
      if (themeSource.pagePriButtonBkg) {
        root.style.setProperty('--page-pri-btn-bkg', themeSource.pagePriButtonBkg);
      }
      if (themeSource.pageBackground) {
        body.style.backgroundColor = themeSource.pageBackground;
      }
    }

    return () => {
      body.classList.remove('rect-theme');
      body.classList.remove(themeClass);

      // Cleanup custom variables
      ['--brand-color', '--content-color', '--highlight-color', '--color', '--page-header', '--page-pri-btn-bkg'].forEach((key) => {
        root.style.removeProperty(key);
      });
      body.style.backgroundColor = '';
    };
  }, [theme, sessionData]);

  return (
    <>
      {children}
    </>
  );
}

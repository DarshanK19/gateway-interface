import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import english from './Languages/english.json';
import hindi from './Languages/hindi.json';
import marathi from './Languages/marathi.json';
import gujarati from './Languages/gujarati.json';
import bengali from './Languages/bengali.json';
import kannada from './Languages/kannada.json';
import punjabi from './Languages/punjabi.json';
import tamil from './Languages/tamil.json';
import telugu from './Languages/telugu.json';
import spanish from './Languages/spanish.json';
import french from './Languages/french.json';
import german from './Languages/german.json';
import italian from './Languages/italian.json';
import japanese from './Languages/japanese.json';
import portuguese from './Languages/portuguese.json';
import arabic from './Languages/arabic.json';
import chinesesimplified from './Languages/chinesesimplified.json';
import chinesetraditional from './Languages/chinesetraditional.json';

const resources = {
  en: {
    translation: english,
  },
  hi: {
    translation: hindi,
  },
  mr: {
    translation: marathi,
  },
  gu: {
    translation: gujarati,
  },
  bn: {
    translation: bengali,
  },
  kn: {
    translation: kannada,
  },
  pa: {
    translation: punjabi,
  },
  ta: {
    translation: tamil,
  },
  te: {
    translation: telugu,
  },
  es: {
    translation: spanish,
  },
  fr: {
    translation: french,
  },
  de: {
    translation: german,
  },
  it: {
    translation: italian,
  },
  ja: {
    translation: japanese,
  },
  pt: {
    translation: portuguese,
  },
  ar: {
    translation: arabic,
  },
  'zh-CN': {
    translation: chinesesimplified,
  },
  'zh-TW': {
    translation: chinesetraditional,
  },
};


// "zh-TW"

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import zh from './locales/zh.json';

// 获取浏览器语言并判断是否使用中文
const getBrowserLanguage = (): string => {
  const browserLang = navigator.language.toLowerCase();
  // 只有中文使用 zh，其他都使用 en
  return browserLang.startsWith('zh') ? 'zh' : 'en';
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: en,
      },
      zh: {
        translation: zh,
      },
    },
    lng: getBrowserLanguage(), // 默认语言从浏览器获取
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
  });

export default i18n;

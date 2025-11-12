import { create } from 'zustand';
import i18n from '../i18n/config';

export type Language = 'en' | 'zh';

interface LanguageStore {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
}

export const useLanguageStore = create<LanguageStore>((set, get) => ({
  language: (i18n.language.startsWith('zh') ? 'zh' : 'en') as Language,
  setLanguage: (language: Language) => {
    i18n.changeLanguage(language);
    set({ language });
  },
  toggleLanguage: () => {
    const currentLang = get().language;
    const newLang = currentLang === 'zh' ? 'en' : 'zh';
    i18n.changeLanguage(newLang);
    set({ language: newLang });
  },
}));

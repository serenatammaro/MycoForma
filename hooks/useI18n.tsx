import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LOCALE, getStrings, isLocale, pickStartLocale, type Locale } from '../locales';
import { localize } from '../engine/text';
import type { LocalizedText } from '../types/key';
import { deviceStorage } from '../services/storage';

export const LOCALE_STORAGE_KEY = 'mycoforma.locale.v1';

/** Starting language from the device's country (region, time zone) and languages. No network call. */
function deviceLocale(): Locale {
  try {
    const options = Intl.DateTimeFormat().resolvedOptions();
    const nav = typeof navigator !== 'undefined' ? (navigator as { languages?: readonly string[] }) : undefined;
    return pickStartLocale({
      languageTags: [...(nav?.languages ?? []), options.locale],
      timeZone: options.timeZone,
    });
  } catch {
    return DEFAULT_LOCALE;
  }
}

const LocaleContext = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
});

/** Holds the UI language: the user's saved choice, else Italian in Italy (or for Italian speakers), else English. */
export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(deviceLocale);
  useEffect(() => {
    deviceStorage.getItem(LOCALE_STORAGE_KEY).then((v) => {
      if (isLocale(v)) setLocaleState(v);
    });
  }, []);
  const value = useMemo(
    () => ({
      locale,
      setLocale(l: Locale) {
        setLocaleState(l);
        deviceStorage.setItem(LOCALE_STORAGE_KEY, l);
      },
    }),
    [locale],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** UI strings, the current locale and a localiser for dataset text (falls back to Italian). */
export function useI18n() {
  const { locale, setLocale } = useContext(LocaleContext);
  return useMemo(
    () => ({ locale, setLocale, t: getStrings(locale), l: (text: LocalizedText | undefined) => localize(text, locale) }),
    [locale, setLocale],
  );
}

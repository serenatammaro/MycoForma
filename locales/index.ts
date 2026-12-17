import { it, type Strings } from './it';
import { en } from './en';

export const SUPPORTED_LOCALES = ['it', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const ENABLED_LOCALES: Locale[] = ['it', 'en'];
export const DEFAULT_LOCALE: Locale = 'it';

const tables: Record<Locale, Strings> = { it: it as Strings, en };

export function getStrings(locale: Locale): Strings {
  return tables[locale] ?? tables[DEFAULT_LOCALE];
}

export function isLocale(x: unknown): x is Locale {
  return typeof x === 'string' && (ENABLED_LOCALES as string[]).includes(x);
}

/** Picks the starting locale from a device language tag (e.g. "en-GB" → en). Italian otherwise. */
export function localeFromTag(tag: string | undefined | null): Locale {
  const base = (tag ?? '').toLowerCase().split(/[-_]/)[0];
  return isLocale(base) ? base : DEFAULT_LOCALE;
}

/** Time zones of Italy, San Marino and Vatican City. */
const ITALIAN_TIME_ZONES = ['Europe/Rome', 'Europe/San_Marino', 'Europe/Vatican'];
const ITALIAN_REGIONS = ['IT', 'SM', 'VA'];

/**
 * Picks the starting language from what the device reports, without any network
 * call: Italian if the device is set to Italy (region or time zone) or lists
 * Italian among its languages; English otherwise.
 */
export function pickStartLocale(signals: { languageTags?: readonly string[]; timeZone?: string | null }): Locale {
  const tags = (signals.languageTags ?? []).filter(Boolean);
  const inItaly =
    (!!signals.timeZone && ITALIAN_TIME_ZONES.includes(signals.timeZone)) ||
    tags.some((t) => {
      const region = t.split(/[-_]/).slice(1).find((p) => /^[a-z]{2}$/i.test(p));
      return !!region && ITALIAN_REGIONS.includes(region.toUpperCase());
    });
  if (inItaly) return 'it';
  if (tags.some((t) => t.toLowerCase().split(/[-_]/)[0] === 'it')) return 'it';
  return 'en';
}

export type { Strings };

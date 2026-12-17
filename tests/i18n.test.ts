import { it as itStrings } from '../locales/it';
import { en as enStrings } from '../locales/en';
import { ENABLED_LOCALES, getStrings, localeFromTag, pickStartLocale } from '../locales';
import { localize } from '../engine';
import { ALL_DATASETS, GLOSSARY } from '../services/datasets';
import { PLANS } from '../services/plans';
import type { LocalizedText } from '../types/key';

function texts(): [string, LocalizedText][] {
  const out: [string, LocalizedText][] = [];
  for (const d of ALL_DATASETS) {
    out.push([`${d.id}.title`, d.title]);
    if (d.description) out.push([`${d.id}.description`, d.description]);
    for (const n of d.nodes) {
      if (n.kind === 'question') {
        out.push([`${n.id}.question`, n.question]);
        if (n.help) out.push([`${n.id}.help`, n.help]);
        if (n.howToObserve) out.push([`${n.id}.howToObserve`, n.howToObserve]);
        for (const o of n.options) {
          out.push([`${n.id}.${o.id}.label`, o.label]);
          if (o.characteristic) out.push([`${n.id}.${o.id}.characteristic`, o.characteristic]);
        }
      } else if (n.note) out.push([`${n.id}.note`, n.note]);
    }
  }
  for (const e of GLOSSARY.entries) {
    out.push([`glossary.${e.id}.term`, e.term]);
    out.push([`glossary.${e.id}.definition`, e.definition]);
  }
  for (const p of PLANS) {
    out.push([`plan.${p.id}.name`, p.name as LocalizedText]);
    out.push([`plan.${p.id}.description`, p.description as LocalizedText]);
  }
  return out;
}

describe('localisation', () => {
  it('Italian and English are both enabled', () => {
    expect(ENABLED_LOCALES).toEqual(['it', 'en']);
  });

  it('UI string tables have the same keys and no empty strings', () => {
    expect(Object.keys(enStrings).sort()).toEqual(Object.keys(itStrings).sort());
    for (const table of [itStrings, enStrings]) {
      for (const [k, v] of Object.entries(table)) {
        if (typeof v === 'string') expect([k, v.trim().length > 0]).toEqual([k, true]);
      }
    }
    expect(enStrings.infoSafety).toHaveLength(itStrings.infoSafety.length);
  });

  it('every content text (keys, glossary, plans) has an English translation', () => {
    const missing = texts().filter(([, t]) => !t.en?.trim()).map(([id]) => id);
    expect(missing).toEqual([]);
  });

  it('the English disclaimer exists and differs from the Italian one', () => {
    expect(getStrings('en').disclaimer).toMatch(/educational tool/);
    expect(getStrings('it').disclaimer).toMatch(/strumento didattico/);
  });

  it('falls back to Italian for a missing translation', () => {
    expect(localize({ it: 'Solo italiano' }, 'en')).toBe('Solo italiano');
  });

  it('picks the starting language from the device tag', () => {
    expect(localeFromTag('en-GB')).toBe('en');
    expect(localeFromTag('it_IT')).toBe('it');
    expect(localeFromTag('fr-FR')).toBe('it');
    expect(localeFromTag(undefined)).toBe('it');
  });
});

describe('starting language from the country', () => {
  it('uses Italian in Italy even when the device language is English', () => {
    expect(pickStartLocale({ languageTags: ['en-US'], timeZone: 'Europe/Rome' })).toBe('it');
    expect(pickStartLocale({ languageTags: ['en-IT'], timeZone: 'UTC' })).toBe('it');
    expect(pickStartLocale({ languageTags: ['en-GB'], timeZone: 'Europe/San_Marino' })).toBe('it');
  });
  it('uses Italian for Italian speakers abroad', () => {
    expect(pickStartLocale({ languageTags: ['de-DE', 'it-CH'], timeZone: 'Europe/Zurich' })).toBe('it');
  });
  it('uses English elsewhere', () => {
    expect(pickStartLocale({ languageTags: ['en-GB'], timeZone: 'Europe/London' })).toBe('en');
    expect(pickStartLocale({ languageTags: ['fr-FR'], timeZone: 'Europe/Paris' })).toBe('en');
    expect(pickStartLocale({})).toBe('en');
  });
});

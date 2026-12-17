import type { GlossaryEntry } from '../types/key';
import { localize } from '../engine/text';

/** Accent-insensitive normalisation ("cerebriforme" matches "Cerebrifórme"). */
export function normalise(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Terms matching the query first, then definitions; alphabetical within each group. */
export function searchGlossary(entries: GlossaryEntry[], query: string, locale = 'it'): GlossaryEntry[] {
  const sorted = [...entries].sort((a, b) => localize(a.term, locale).localeCompare(localize(b.term, locale), locale));
  const q = normalise(query);
  if (!q) return sorted;
  const inTerm = sorted.filter((e) => normalise(localize(e.term, locale)).includes(q));
  const inDef = sorted.filter((e) => !inTerm.includes(e) && normalise(localize(e.definition, locale)).includes(q));
  return [...inTerm, ...inDef];
}

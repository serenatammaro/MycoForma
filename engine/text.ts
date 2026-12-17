import type { GroupAnnotation, LocalizedText, TaxonGroup } from '../types/key';

/** Group name as printed in a given box: prefix, name, group qualifier, box suffix, brackets. */
export function formatGroupName(group: Pick<TaxonGroup, 'name' | 'qualifier'>, ann?: GroupAnnotation): string {
  const core = [ann?.prefix, group.name, group.qualifier, ann?.suffix].filter(Boolean).join(' ');
  return ann?.parenthesized ? `(${core})` : core;
}

/** Picks the text for `locale`, falling back to Italian (the source language). */
export function localize(text: LocalizedText | undefined, locale: string): string {
  if (!text) return '';
  return text[locale] ?? text.it;
}

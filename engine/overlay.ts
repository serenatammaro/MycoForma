/**
 * Content overlay: texts edited and photos added by reviewers in the app,
 * applied on top of the keys and glossary bundled with the app.
 *
 * Only texts and photos change: node ids, options and the path through the key
 * stay exactly as bundled, so saved sessions and history keep working.
 */
import type { Glossary, IdentificationKey, ImageMetadata, LocalizedText, ValidationStatus } from '../types/key';

/** dataset_id used for the glossary. */
export const GLOSSARY_DATASET_ID = 'glossary';

export type EditTargetKind = 'dataset' | 'question' | 'option' | 'result' | 'group' | 'glossary';
export type ImageTargetKind = 'question' | 'option' | 'group' | 'glossary';

/** Editable fields per element. `name` (group) is plain text, the others are per language. */
export const EDITABLE_FIELDS: Record<EditTargetKind, readonly string[]> = {
  dataset: ['title', 'description'],
  question: ['question', 'help', 'howToObserve'],
  option: ['label', 'characteristic', 'description'],
  result: ['note'],
  group: ['name', 'description'],
  glossary: ['term', 'definition'],
};

export interface ContentEdit {
  datasetId: string;
  targetKind: EditTargetKind;
  /** Node id; "nodeId/optionId" for options; group id; glossary entry id. */
  targetId: string;
  field: string;
  locale: 'it' | 'en';
  value: string;
}

export interface ContentImage {
  id: string;
  datasetId: string;
  targetKind: ImageTargetKind;
  targetId: string;
  uri: string;
  caption?: LocalizedText;
  author: string;
  licence: string;
  sort: number;
}

export interface ContentOverlay {
  edits: ContentEdit[];
  images: ContentImage[];
  /** Keys (and 'glossary') an admin marked as validated: shown to everyone. */
  published: string[];
}

export const EMPTY_OVERLAY: ContentOverlay = { edits: [], images: [], published: [] };

export const optionTargetId = (nodeId: string, optionId: string) => `${nodeId}/${optionId}`;
export const remoteImageId = (id: string) => `online:${id}`;

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function setText(obj: Record<string, unknown>, field: string, locale: string, value: string) {
  if (field === 'name') {
    if (locale === 'it') obj.name = value;
    return;
  }
  const current = (obj[field] as LocalizedText | undefined) ?? undefined;
  const next: LocalizedText = current ? { ...current } : { it: value };
  next[locale] = value;
  obj[field] = next;
}

function toMeta(img: ContentImage): ImageMetadata {
  return {
    id: remoteImageId(img.id),
    asset: '',
    uri: img.uri,
    caption: img.caption,
    alt: img.caption ?? { it: 'Foto', en: 'Photo' },
    author: img.author,
    licence: img.licence,
    status: 'draft' as ValidationStatus,
  };
}

const bySort = (a: ContentImage, b: ContentImage) => a.sort - b.sort || a.id.localeCompare(b.id);

/** Returns a copy of the key with the overlay's texts and photos for this key. */
export function applyKeyOverlay(key: IdentificationKey, overlay: ContentOverlay): IdentificationKey {
  const edits = overlay.edits.filter((e) => e.datasetId === key.id);
  const images = overlay.images.filter((i) => i.datasetId === key.id).sort(bySort);
  const published = overlay.published.includes(key.id);
  if (!edits.length && !images.length && !published) return key;

  const out = clone(key);
  const nodes = new Map(out.nodes.map((n) => [n.id, n]));
  const groups = new Map(out.groups.map((g) => [g.id, g]));
  const optionOf = (targetId: string) => {
    const [nodeId, optionId] = targetId.split('/');
    const node = nodes.get(nodeId);
    return node?.kind === 'question' ? node.options.find((o) => o.id === optionId) : undefined;
  };

  for (const e of edits) {
    if (!EDITABLE_FIELDS[e.targetKind]?.includes(e.field)) continue;
    let target: object | undefined;
    if (e.targetKind === 'dataset') target = out;
    else if (e.targetKind === 'question') target = nodes.get(e.targetId)?.kind === 'question' ? nodes.get(e.targetId) : undefined;
    else if (e.targetKind === 'result') target = nodes.get(e.targetId)?.kind === 'result' ? nodes.get(e.targetId) : undefined;
    else if (e.targetKind === 'option') target = optionOf(e.targetId);
    else if (e.targetKind === 'group') target = groups.get(e.targetId);
    if (target) setText(target as Record<string, unknown>, e.field, e.locale, e.value);
  }

  for (const img of images) {
    let target: { images?: string[] } | undefined;
    if (img.targetKind === 'question') {
      const n = nodes.get(img.targetId);
      target = n?.kind === 'question' ? n : undefined;
    } else if (img.targetKind === 'option') target = optionOf(img.targetId);
    else if (img.targetKind === 'group') target = groups.get(img.targetId);
    if (!target) continue;
    out.images = [...(out.images ?? []), toMeta(img)];
    target.images = [...(target.images ?? []), remoteImageId(img.id)];
  }

  // Validated by an admin in the app: the key as a whole counts as validated.
  if (published) out.status = 'validated';
  return out;
}

/** Returns a copy of the glossary with the overlay's texts and photos. */
export function applyGlossaryOverlay(glossary: Glossary, overlay: ContentOverlay): Glossary {
  const edits = overlay.edits.filter((e) => e.datasetId === GLOSSARY_DATASET_ID && e.targetKind === 'glossary');
  const images = overlay.images.filter((i) => i.datasetId === GLOSSARY_DATASET_ID && i.targetKind === 'glossary').sort(bySort);
  const published = overlay.published.includes(GLOSSARY_DATASET_ID);
  if (!edits.length && !images.length && !published) return glossary;

  const out = clone(glossary);
  const entries = new Map(out.entries.map((e) => [e.id, e]));
  for (const e of edits) {
    const entry = entries.get(e.targetId);
    if (entry && EDITABLE_FIELDS.glossary.includes(e.field)) setText(entry as unknown as Record<string, unknown>, e.field, e.locale, e.value);
  }
  for (const img of images) {
    const entry = entries.get(img.targetId);
    if (!entry) continue;
    out.images = [...(out.images ?? []), toMeta(img)];
    entry.images = [...(entry.images ?? []), remoteImageId(img.id)];
  }
  if (published) out.status = 'validated';
  return out;
}

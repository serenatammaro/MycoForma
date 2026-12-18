/**
 * Data model of an identification key.
 *
 * These types are platform-independent: the engine, the data validation
 * script and the tests use them without importing React Native.
 */

/** Localised text. `it` is mandatory (first language); other locales are optional. */
export type LocalizedText = { it: string } & Partial<Record<string, string>>;

/**
 * Scientific validation status, used for datasets, nodes, glossary entries and images.
 * - synthetic: invented test data for the engine, no scientific meaning.
 * - draft: transcription / text awaiting review.
 * - under_review: currently being checked by a qualified mycologist.
 * - validated: approved by a qualified mycologist (see `review` metadata).
 */
export type ValidationStatus = 'synthetic' | 'draft' | 'under_review' | 'validated';

export interface SourceReference {
  /** Bibliographic description of the source document. */
  document: string;
  page?: number;
  /** Where in the source the element comes from (e.g. "box 3, left branch"). */
  locator?: string;
  note?: string;
}

export interface AnswerOption {
  /** Unique within its question. `unknown` is reserved by the engine. */
  id: string;
  label: LocalizedText;
  /** Short phrase used in the summary of observed characteristics. */
  characteristic?: LocalizedText;
  description?: LocalizedText;
  /** Id of the next node (question or result). Several options/questions may share it. */
  next: string;
  glossary?: string[];
  images?: string[];
}

export interface QuestionNode {
  kind: 'question';
  id: string;
  /** binary = exactly two options; multiple = two or more. */
  type: 'binary' | 'multiple';
  question: LocalizedText;
  help?: LocalizedText;
  /** Shown when the user answers "Non so": how to observe this characteristic. */
  howToObserve?: LocalizedText;
  options: AnswerOption[];
  glossary?: string[];
  images?: string[];
  source?: SourceReference;
  status: ValidationStatus;
  /** Notes for the scientific reviewer (ambiguities, missing data, ...). */
  reviewNotes?: string[];
}

/**
 * How a group is printed in ONE specific box of the source (the same genus can
 * be printed differently in different boxes, e.g. "Agrocybe p.p." or "(Laccaria)").
 */
export interface GroupAnnotation {
  /** Printed in brackets in the source, e.g. "(Tubaria)". Meaning to be confirmed by the reviewer. */
  parenthesized?: boolean;
  /** Text printed before the name, e.g. "cfr.". */
  prefix?: string;
  /** Text printed after the name, e.g. "p.p.", "(con volva)". */
  suffix?: string;
}

export interface ResultNode {
  kind: 'result';
  id: string;
  /** Taxonomic / morphological groups compatible with the path (ids into `groups`). */
  groups: string[];
  /** Per-box annotations keyed by group id. */
  annotations?: Record<string, GroupAnnotation>;
  note?: LocalizedText;
  source?: SourceReference;
  status: ValidationStatus;
  /**
   * True when the source diagram continues beyond this point but the
   * transcription is not available yet. The UI shows an inconclusive result.
   */
  pendingTranscription?: boolean;
  reviewNotes?: string[];
}

export type KeyNode = QuestionNode | ResultNode;

export interface TaxonGroup {
  id: string;
  /** Name exactly as written in the source (never silently modernised). */
  name: string;
  rank: 'species' | 'genus' | 'family' | 'order' | 'morphological_group' | 'other';
  /** Qualifications written in the source (e.g. "p.p.", "s.l."). */
  qualifier?: string;
  description?: LocalizedText;
  images?: string[];
  status: ValidationStatus;
  reviewNotes?: string[];
}

export interface ImageMetadata {
  id: string;
  /** Key into the local asset registry (services/imageAssets.ts). Empty for online photos. */
  asset: string;
  /** Address of a photo added online by a reviewer (used instead of `asset`). */
  uri?: string;
  caption?: LocalizedText;
  alt: LocalizedText;
  author?: string;
  copyrightOwner?: string;
  licence?: string;
  sourceUrl?: string;
  status: ValidationStatus;
}

export interface ReviewRecord {
  reviewer: string;
  qualification: string;
  date: string;
  /** Confirmation that the rights to reuse the source material were verified. */
  rightsVerified: boolean;
  notes?: string;
}

export interface IdentificationKey {
  /** Dataset format version, for migrations. */
  schemaVersion: 1;
  id: string;
  /** Dataset content version (semver), independent from the app version. */
  version: string;
  title: LocalizedText;
  description?: LocalizedText;
  status: ValidationStatus;
  root: string;
  nodes: KeyNode[];
  groups: TaxonGroup[];
  images?: ImageMetadata[];
  sources?: SourceReference[];
  review?: ReviewRecord;
}

export interface GlossaryEntry {
  id: string;
  term: LocalizedText;
  definition: LocalizedText;
  /** Other glossary ids. */
  related?: string[];
  images?: string[];
  status: ValidationStatus;
}

export interface Glossary {
  schemaVersion: 1;
  version: string;
  status: ValidationStatus;
  entries: GlossaryEntry[];
  images?: ImageMetadata[];
}

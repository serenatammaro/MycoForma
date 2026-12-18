/**
 * Registry of identification datasets bundled with the app, and the gate that
 * decides which of them a user may open.
 *
 * Rule: datasets that pass `isProductionReady` (validated status on every
 * element, review record, rights verified) are offered to everyone. Synthetic
 * and draft datasets are offered only to reviewers (mycologists and admins,
 * a role assigned on the server), and in development and preview builds. The UI
 * always labels them.
 */
import type { IdentificationKey, Glossary } from '../types/key';
import { isProductionReady } from '../engine/validateKey';
import { APP_ENV, type AppEnv } from './appEnv';
import { canSeeDrafts } from './roles';
import type { UserRole } from '../types/account';

import demoKey from '../data/demo/demo-key.json';
import draftKey from '../data/draft/diagrammi-p34-35.draft.json';
import glossaryData from '../data/glossary.json';

/** All bundled datasets. Add validated datasets from data/validated/ here. */
export const ALL_DATASETS: IdentificationKey[] = [
  demoKey as IdentificationKey,
  draftKey as IdentificationKey,
];

export const GLOSSARY = glossaryData as Glossary;

/**
 * @param published keys an admin marked as validated in the app (shown to everyone).
 */
export function availableDatasets(
  datasets: IdentificationKey[],
  env: AppEnv,
  role?: UserRole | null,
  published: readonly string[] = [],
): IdentificationKey[] {
  if (env !== 'production' || canSeeDrafts(role)) return datasets;
  return datasets.filter((d) => published.includes(d.id) || isProductionReady(d));
}

export function getAvailableDatasets(role?: UserRole | null, published: readonly string[] = []): IdentificationKey[] {
  return availableDatasets(ALL_DATASETS, APP_ENV, role, published);
}

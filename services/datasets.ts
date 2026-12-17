/**
 * Registry of identification datasets bundled with the app, and the gate that
 * decides which of them may be enabled in a given build environment.
 *
 * Rule: in production ONLY datasets that pass `isProductionReady` (validated
 * status on every element, review record, rights verified) are offered.
 * Synthetic and draft datasets are available in development and preview builds
 * only, and the UI always labels them.
 */
import type { IdentificationKey, Glossary } from '../types/key';
import { isProductionReady } from '../engine/validateKey';
import { APP_ENV, type AppEnv } from './appEnv';

import demoKey from '../data/demo/demo-key.json';
import draftKey from '../data/draft/diagrammi-p34-35.draft.json';
import glossaryData from '../data/glossary.json';

/** All bundled datasets. Add validated datasets from data/validated/ here. */
export const ALL_DATASETS: IdentificationKey[] = [
  demoKey as IdentificationKey,
  draftKey as IdentificationKey,
];

export const GLOSSARY = glossaryData as Glossary;

export function availableDatasets(datasets: IdentificationKey[], env: AppEnv): IdentificationKey[] {
  if (env === 'production') return datasets.filter(isProductionReady);
  return datasets;
}

export function getAvailableDatasets(): IdentificationKey[] {
  return availableDatasets(ALL_DATASETS, APP_ENV);
}

export function findDataset(id: string): IdentificationKey | undefined {
  return getAvailableDatasets().find((d) => d.id === id);
}

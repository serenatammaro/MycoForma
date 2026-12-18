import { isProductionReady, productionBlockers, validateKey } from '../engine';
import { ALL_DATASETS, GLOSSARY, availableDatasets } from '../services/datasets';
import { resolveAppEnv } from '../services/appEnv';
import { clone, makeKey, makeValidatedKey } from './fixtures';

const codes = (k = makeKey(), production = false) => validateKey(k, { glossary: GLOSSARY, production }).errors.map((e) => e.code);

describe('key validation', () => {
  it('accepts the synthetic fixture', () => {
    expect(validateKey(makeKey()).ok).toBe(true);
  });

  it('detects a missing root', () => {
    expect(codes(makeKey({ root: 'nope' }))).toContain('MISSING_ROOT');
  });

  it('detects missing node references', () => {
    const k = clone(makeKey());
    (k.nodes[1] as any).options[0].next = 'ghost';
    expect(codes(k)).toContain('MISSING_NODE_REFERENCE');
  });

  it('detects unreachable nodes', () => {
    const k = clone(makeKey());
    k.nodes.push({ kind: 'result', id: 'orphan', groups: ['gA'], status: 'synthetic' });
    const report = validateKey(k);
    expect(report.errors.find((e) => e.code === 'UNREACHABLE_NODE')?.nodeId).toBe('orphan');
  });

  it('detects circular references', () => {
    const k = clone(makeKey());
    (k.nodes[3] as any).options[1].next = 'q2'; // q4 → q2 → q4
    expect(codes(k)).toContain('CIRCULAR_REFERENCE');
  });

  it('detects a self-loop', () => {
    const k = clone(makeKey());
    (k.nodes[0] as any).options[0].next = 'q1';
    expect(codes(k)).toContain('CIRCULAR_REFERENCE');
  });

  it('does not report shared nodes (DAG) as cycles', () => {
    expect(codes()).not.toContain('CIRCULAR_REFERENCE');
  });

  it('checks binary questions have exactly two options', () => {
    const k = clone(makeKey());
    (k.nodes[0] as any).options.push({ id: 'forse', label: { it: 'forse' }, next: 'q3' });
    expect(codes(k)).toContain('BINARY_OPTION_COUNT');
  });

  it('checks multiple-choice questions have at least two options', () => {
    const k = clone(makeKey());
    (k.nodes[1] as any).options = [(k.nodes[1] as any).options[2]];
    expect(codes(k)).toEqual(expect.arrayContaining(['TOO_FEW_OPTIONS']));
  });

  it('reserves the "unknown" option id', () => {
    const k = clone(makeKey());
    (k.nodes[1] as any).options[0].id = 'unknown';
    expect(codes(k)).toContain('RESERVED_OPTION_ID');
  });

  it('detects duplicate ids', () => {
    const k = clone(makeKey());
    k.nodes.push(clone(k.nodes[6]));
    expect(codes(k)).toContain('DUPLICATE_NODE_ID');
  });

  it('detects missing groups, glossary entries and images', () => {
    const k = clone(makeKey());
    (k.nodes[6] as any).groups = ['ghost'];
    (k.nodes[0] as any).glossary = ['non-esiste'];
    (k.nodes[0] as any).images = ['img-x'];
    expect(codes(k)).toEqual(expect.arrayContaining(['MISSING_GROUP_REFERENCE', 'MISSING_GLOSSARY_REFERENCE', 'MISSING_IMAGE_REFERENCE']));
  });

  it('flags empty results unless explicitly pending transcription', () => {
    const k = clone(makeKey());
    (k.nodes[6] as any).groups = [];
    expect(codes(k)).toContain('EMPTY_RESULT');
    (k.nodes[6] as any).pendingTranscription = true;
    const r = validateKey(k);
    expect(r.errors.map((e) => e.code)).not.toContain('EMPTY_RESULT');
    expect(r.warnings.map((e) => e.code)).toContain('PENDING_TRANSCRIPTION');
  });
});

describe('bundled datasets', () => {
  it.each(ALL_DATASETS.map((d) => [d.id, d] as const))('%s is structurally valid', (_id, d) => {
    const report = validateKey(d, { glossary: GLOSSARY });
    expect(report.errors).toEqual([]);
  });

  it('the draft transcription starts with "Il fungo presenta lamelle?"', () => {
    const draft = ALL_DATASETS.find((d) => d.id === 'diagrammi-p34-35')!;
    const root = draft.nodes.find((n) => n.id === draft.root)!;
    expect(root.kind === 'question' && root.question.it).toBe('Il fungo presenta lamelle?');
  });

  it('every glossary entry required by the brief exists', () => {
    const required = ['lamelle', 'tubuli', 'pori', 'aculei', 'imenoforo', 'sporoforo', 'carne-gessosa', 'carne-fibrosa', 'lattice', 'sporata', 'lamelle-libere', 'lamelle-decorrenti', 'lamelle-ceracee', 'velo-generale', 'velo-parziale', 'anello', 'cortina', 'volva', 'terricolo', 'lignicolo', 'mitra', 'gleba', 'peridio'];
    const ids = GLOSSARY.entries.map((e) => e.id);
    expect(ids).toEqual(expect.arrayContaining(required));
  });
});

describe('prevention of unvalidated content in production', () => {
  it('no bundled dataset is currently production ready', () => {
    for (const d of ALL_DATASETS) expect(isProductionReady(d)).toBe(false);
  });

  it('production exposes no draft or synthetic dataset to guests and users', () => {
    expect(availableDatasets(ALL_DATASETS, 'production')).toEqual([]);
    expect(availableDatasets(ALL_DATASETS, 'production', null)).toEqual([]);
    expect(availableDatasets(ALL_DATASETS, 'production', 'user')).toEqual([]);
  });

  it('production exposes draft datasets to mycologists and admins (reviewers)', () => {
    expect(availableDatasets(ALL_DATASETS, 'production', 'mycologist')).toHaveLength(ALL_DATASETS.length);
    expect(availableDatasets(ALL_DATASETS, 'production', 'admin')).toHaveLength(ALL_DATASETS.length);
  });

  it('development and preview expose draft/synthetic datasets (labelled in UI)', () => {
    expect(availableDatasets(ALL_DATASETS, 'development')).toHaveLength(ALL_DATASETS.length);
    expect(availableDatasets(ALL_DATASETS, 'preview')).toHaveLength(ALL_DATASETS.length);
  });

  it('a fully validated, reviewed key is allowed in production', () => {
    const v = makeValidatedKey();
    expect(productionBlockers(v)).toEqual([]);
    expect(availableDatasets([v, ...ALL_DATASETS], 'production')).toEqual([v]);
  });

  it('a single draft node blocks production', () => {
    const v = clone(makeValidatedKey());
    v.nodes[2].status = 'draft';
    expect(isProductionReady(v)).toBe(false);
    expect(validateKey(v, { production: true }).errors.map((e) => e.code)).toContain('UNVALIDATED_CONTENT');
  });

  it('missing review record or unverified reuse rights block production', () => {
    const noReview = { ...makeValidatedKey(), review: undefined };
    expect(isProductionReady(noReview)).toBe(false);
    const noRights = clone(makeValidatedKey());
    noRights.review!.rightsVerified = false;
    expect(isProductionReady(noRights)).toBe(false);
  });

  it('pending transcription blocks production', () => {
    const v = clone(makeValidatedKey());
    (v.nodes[6] as any).pendingTranscription = true;
    expect(isProductionReady(v)).toBe(false);
  });

  it('unset environment is production outside development builds', () => {
    expect(resolveAppEnv(undefined, false)).toBe('production');
    expect(resolveAppEnv(undefined, true)).toBe('development');
    expect(resolveAppEnv('preview', false)).toBe('preview');
    expect(resolveAppEnv('bogus', false)).toBe('production');
  });
});

/**
 * Synthetic fixtures: they test the ENGINE, not scientific correctness.
 *
 *            q1 (binary)
 *           /          \
 *        q2 (multiple)  q3 (binary)
 *       /   |    \       /     \
 *     q4   q4    rB    q4      rC        q4 is a SHARED node (3 incoming paths)
 *    /  \                                 rC reachable from q3 and q4 (multiple paths)
 *  rA    rC
 */
import type { IdentificationKey, KeyNode } from '../types/key';

const q = (id: string, type: 'binary' | 'multiple', options: [string, string][]): KeyNode => ({
  kind: 'question',
  id,
  type,
  question: { it: `Domanda ${id}?` },
  howToObserve: { it: `Come osservare ${id}` },
  status: 'synthetic',
  options: options.map(([oid, next]) => ({ id: oid, label: { it: oid }, characteristic: { it: `${id}:${oid}` }, next })),
});

export function makeKey(overrides: Partial<IdentificationKey> = {}): IdentificationKey {
  return {
    schemaVersion: 1,
    id: 'fixture',
    version: '1.0.0',
    title: { it: 'Fixture' },
    status: 'synthetic',
    root: 'q1',
    nodes: [
      q('q1', 'binary', [['si', 'q2'], ['no', 'q3']]),
      q('q2', 'multiple', [['x', 'q4'], ['y', 'q4'], ['z', 'rB']]),
      q('q3', 'binary', [['a', 'q4'], ['b', 'rC']]),
      q('q4', 'binary', [['si', 'rA'], ['no', 'rC']]),
      { kind: 'result', id: 'rA', groups: ['gA'], status: 'synthetic' },
      { kind: 'result', id: 'rB', groups: ['gB', 'gC'], status: 'synthetic' },
      { kind: 'result', id: 'rC', groups: ['gC'], status: 'synthetic' },
    ],
    groups: [
      { id: 'gA', name: 'Gruppo A', rank: 'other', status: 'synthetic' },
      { id: 'gB', name: 'Gruppo B', rank: 'other', status: 'synthetic' },
      { id: 'gC', name: 'Gruppo C', rank: 'other', status: 'synthetic' },
    ],
    images: [],
    ...overrides,
  };
}

/** Same structure, fully validated with a review record: production-ready. */
export function makeValidatedKey(): IdentificationKey {
  const k = makeKey({ id: 'fixture-validated', status: 'validated' });
  return {
    ...k,
    nodes: k.nodes.map((n) => ({ ...n, status: 'validated' as const })),
    groups: k.groups.map((g) => ({ ...g, status: 'validated' as const })),
    review: { reviewer: 'Revisore di prova', qualification: 'Micologo (fixture)', date: '2026-01-01', rightsVerified: true },
  };
}

export function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x));
}

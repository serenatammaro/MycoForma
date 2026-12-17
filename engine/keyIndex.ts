import type { IdentificationKey, KeyNode, QuestionNode, ResultNode, TaxonGroup } from '../types/key';

/** Fast lookup structure built once per key. */
export interface KeyIndex {
  key: IdentificationKey;
  nodes: Map<string, KeyNode>;
  groups: Map<string, TaxonGroup>;
}

const cache = new WeakMap<IdentificationKey, KeyIndex>();

export function indexKey(key: IdentificationKey): KeyIndex {
  const cached = cache.get(key);
  if (cached) return cached;
  const index: KeyIndex = {
    key,
    nodes: new Map(key.nodes.map((n) => [n.id, n])),
    groups: new Map(key.groups.map((g) => [g.id, g])),
  };
  cache.set(key, index);
  return index;
}

export function getNode(key: IdentificationKey, id: string): KeyNode | undefined {
  return indexKey(key).nodes.get(id);
}

export function getQuestion(key: IdentificationKey, id: string): QuestionNode | undefined {
  const n = getNode(key, id);
  return n?.kind === 'question' ? n : undefined;
}

export function getGroup(key: IdentificationKey, id: string): TaxonGroup | undefined {
  return indexKey(key).groups.get(id);
}

/**
 * All result nodes reachable from `startId` (inclusive). Used to tell the user
 * which groups are still NOT excluded when they stop at an unresolved question.
 * Cycle-safe.
 */
export function reachableResults(key: IdentificationKey, startId: string): ResultNode[] {
  const { nodes } = indexKey(key);
  const seen = new Set<string>();
  const out: ResultNode[] = [];
  const stack = [startId];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const node = nodes.get(id);
    if (!node) continue;
    if (node.kind === 'result') out.push(node);
    else for (const o of node.options) stack.push(o.next);
  }
  return out;
}

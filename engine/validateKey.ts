/**
 * Structural / integrity validation of an identification key.
 * Used by `npm run validate-data`, by the tests and (in development) at runtime.
 */
import type { Glossary, IdentificationKey, KeyNode } from '../types/key';
import { UNKNOWN_ANSWER } from '../types/session';

export type IssueCode =
  | 'MISSING_ROOT'
  | 'DUPLICATE_NODE_ID'
  | 'DUPLICATE_OPTION_ID'
  | 'DUPLICATE_GROUP_ID'
  | 'RESERVED_OPTION_ID'
  | 'MISSING_NODE_REFERENCE'
  | 'MISSING_GROUP_REFERENCE'
  | 'MISSING_GLOSSARY_REFERENCE'
  | 'MISSING_IMAGE_REFERENCE'
  | 'BINARY_OPTION_COUNT'
  | 'TOO_FEW_OPTIONS'
  | 'EMPTY_RESULT'
  | 'UNREACHABLE_NODE'
  | 'UNUSED_GROUP'
  | 'CIRCULAR_REFERENCE'
  | 'MISSING_ITALIAN_TEXT'
  | 'PENDING_TRANSCRIPTION'
  | 'UNVALIDATED_CONTENT'
  | 'MISSING_REVIEW_RECORD';

export interface ValidationIssue {
  severity: 'error' | 'warning';
  code: IssueCode;
  message: string;
  nodeId?: string;
}

export interface ValidationReport {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface ValidateOptions {
  glossary?: Glossary;
  /** Production mode: unvalidated content and pending transcription become errors. */
  production?: boolean;
}

function refsOf(node: KeyNode): { glossary: string[]; images: string[] } {
  if (node.kind === 'result') return { glossary: [], images: [] };
  const glossary = [...(node.glossary ?? []), ...node.options.flatMap((o) => o.glossary ?? [])];
  const images = [...(node.images ?? []), ...node.options.flatMap((o) => o.images ?? [])];
  return { glossary, images };
}

export function validateKey(key: IdentificationKey, opts: ValidateOptions = {}): ValidationReport {
  const issues: ValidationIssue[] = [];
  const err = (code: IssueCode, message: string, nodeId?: string) => issues.push({ severity: 'error', code, message, nodeId });
  const warn = (code: IssueCode, message: string, nodeId?: string) =>
    issues.push({ severity: 'warning', code, message, nodeId });

  const nodes = new Map<string, KeyNode>();
  for (const n of key.nodes) {
    if (nodes.has(n.id)) err('DUPLICATE_NODE_ID', `Duplicate node id "${n.id}"`, n.id);
    nodes.set(n.id, n);
  }
  const groupIds = new Set<string>();
  for (const g of key.groups) {
    if (groupIds.has(g.id)) err('DUPLICATE_GROUP_ID', `Duplicate group id "${g.id}"`);
    groupIds.add(g.id);
  }
  const imageIds = new Set((key.images ?? []).map((i) => i.id));
  const glossaryIds = opts.glossary ? new Set(opts.glossary.entries.map((e) => e.id)) : null;

  if (!nodes.has(key.root)) err('MISSING_ROOT', `Root node "${key.root}" does not exist`);

  const usedGroups = new Set<string>();
  for (const node of key.nodes) {
    if (node.kind === 'question') {
      if (!node.question?.it) err('MISSING_ITALIAN_TEXT', `Question "${node.id}" has no Italian text`, node.id);
      if (node.type === 'binary' && node.options.length !== 2) {
        err('BINARY_OPTION_COUNT', `Binary question "${node.id}" must have exactly 2 options`, node.id);
      }
      if (node.options.length < 2) err('TOO_FEW_OPTIONS', `Question "${node.id}" needs at least 2 options`, node.id);
      const optIds = new Set<string>();
      for (const o of node.options) {
        if (o.id === UNKNOWN_ANSWER) err('RESERVED_OPTION_ID', `"${UNKNOWN_ANSWER}" is reserved (node "${node.id}")`, node.id);
        if (optIds.has(o.id)) err('DUPLICATE_OPTION_ID', `Duplicate option "${o.id}" in "${node.id}"`, node.id);
        optIds.add(o.id);
        if (!o.label?.it) err('MISSING_ITALIAN_TEXT', `Option "${o.id}" in "${node.id}" has no Italian label`, node.id);
        if (!nodes.has(o.next)) {
          err('MISSING_NODE_REFERENCE', `Option "${o.id}" of "${node.id}" points to missing node "${o.next}"`, node.id);
        }
      }
    } else {
      for (const g of node.groups) {
        usedGroups.add(g);
        if (!groupIds.has(g)) err('MISSING_GROUP_REFERENCE', `Result "${node.id}" references missing group "${g}"`, node.id);
      }
      for (const a of Object.keys(node.annotations ?? {})) {
        if (!node.groups.includes(a)) {
          err('MISSING_GROUP_REFERENCE', `Result "${node.id}" annotates "${a}", which is not among its groups`, node.id);
        }
      }
      if (node.pendingTranscription) {
        (opts.production ? err : warn)('PENDING_TRANSCRIPTION', `Result "${node.id}" awaits transcription`, node.id);
      } else if (node.groups.length === 0) {
        err('EMPTY_RESULT', `Result "${node.id}" lists no groups`, node.id);
      }
    }
    const refs = refsOf(node);
    for (const gid of refs.glossary) {
      if (glossaryIds && !glossaryIds.has(gid)) {
        err('MISSING_GLOSSARY_REFERENCE', `"${node.id}" references missing glossary entry "${gid}"`, node.id);
      }
    }
    for (const iid of refs.images) {
      if (!imageIds.has(iid)) err('MISSING_IMAGE_REFERENCE', `"${node.id}" references missing image "${iid}"`, node.id);
    }
  }
  for (const g of key.groups) {
    for (const iid of g.images ?? []) {
      if (!imageIds.has(iid)) err('MISSING_IMAGE_REFERENCE', `Group "${g.id}" references missing image "${iid}"`);
    }
    if (!usedGroups.has(g.id)) warn('UNUSED_GROUP', `Group "${g.id}" is not used by any result`);
  }

  // Reachability and cycles (iterative DFS with colours).
  if (nodes.has(key.root)) {
    const colour = new Map<string, 1 | 2>(); // 1 = on stack, 2 = done
    const stack: { id: string; i: number }[] = [{ id: key.root, i: 0 }];
    colour.set(key.root, 1);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const node = nodes.get(top.id);
      const children = node?.kind === 'question' ? node.options.map((o) => o.next) : [];
      if (top.i < children.length) {
        const child = children[top.i++];
        if (!nodes.has(child)) continue;
        const c = colour.get(child);
        if (c === 1) err('CIRCULAR_REFERENCE', `Cycle: "${top.id}" → "${child}"`, top.id);
        else if (!c) {
          colour.set(child, 1);
          stack.push({ id: child, i: 0 });
        }
      } else {
        colour.set(top.id, 2);
        stack.pop();
      }
    }
    for (const n of key.nodes) {
      if (!colour.has(n.id)) err('UNREACHABLE_NODE', `Node "${n.id}" cannot be reached from the root`, n.id);
    }
  }

  if (opts.production) {
    for (const p of productionBlockers(key)) err(p.code, p.message, p.nodeId);
  }

  const errors = issues.filter((i) => i.severity === 'error');
  return { ok: errors.length === 0, errors, warnings: issues.filter((i) => i.severity === 'warning') };
}

/** Reasons why a key must not be enabled as a production identification key. */
export function productionBlockers(key: IdentificationKey): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  const add = (code: IssueCode, message: string, nodeId?: string) => out.push({ severity: 'error', code, message, nodeId });
  if (key.status !== 'validated') add('UNVALIDATED_CONTENT', `Dataset "${key.id}" has status "${key.status}"`);
  if (!key.review) add('MISSING_REVIEW_RECORD', `Dataset "${key.id}" has no scientific review record`);
  else if (!key.review.rightsVerified) add('MISSING_REVIEW_RECORD', `Reuse rights for "${key.id}" are not verified`);
  for (const n of key.nodes) {
    if (n.status !== 'validated') add('UNVALIDATED_CONTENT', `Node "${n.id}" has status "${n.status}"`, n.id);
    if (n.kind === 'result' && n.pendingTranscription) add('PENDING_TRANSCRIPTION', `Result "${n.id}" is incomplete`, n.id);
  }
  for (const g of key.groups) {
    if (g.status !== 'validated') add('UNVALIDATED_CONTENT', `Group "${g.id}" has status "${g.status}"`);
  }
  for (const i of key.images ?? []) {
    if (i.status !== 'validated') add('UNVALIDATED_CONTENT', `Image "${i.id}" has status "${i.status}"`);
  }
  return out;
}

export function isProductionReady(key: IdentificationKey): boolean {
  return productionBlockers(key).length === 0 && validateKey(key).ok;
}

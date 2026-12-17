/**
 * Pure, immutable identification-session engine.
 *
 * Every function takes the key and a session and returns a NEW session or a
 * derived view; nothing here depends on React Native, storage or the network.
 * The current position is always DERIVED from the root and the list of steps,
 * so invalidating later answers is simply truncating the step list.
 */
import type { IdentificationKey, QuestionNode, ResultNode, AnswerOption, LocalizedText } from '../types/key';
import { UNKNOWN_ANSWER, type IdentificationSession, type SessionStep } from '../types/session';
import { getNode, reachableResults } from './keyIndex';

export class EngineError extends Error {
  constructor(
    public code:
      | 'NODE_NOT_FOUND'
      | 'NOT_A_QUESTION'
      | 'OPTION_NOT_FOUND'
      | 'SESSION_FINISHED'
      | 'STEP_OUT_OF_RANGE'
      | 'DATASET_MISMATCH'
      | 'CYCLE_DETECTED',
    message: string,
  ) {
    super(message);
    this.name = 'EngineError';
  }
}

export type SessionPosition =
  /** Waiting for an answer to `node`. `number` is 1-based. */
  | { kind: 'question'; node: QuestionNode; number: number }
  /** A result node was reached. */
  | { kind: 'result'; node: ResultNode }
  /**
   * The user stopped with "Non so" at `node`. `stillCompatible` lists the
   * results that the answers given so far have NOT excluded.
   */
  | { kind: 'inconclusive'; node: QuestionNode; stillCompatible: ResultNode[] };

const now = () => new Date().toISOString();

export function createSession(key: IdentificationKey): IdentificationSession {
  const t = now();
  return { sessionSchema: 1, datasetId: key.id, datasetVersion: key.version, steps: [], startedAt: t, updatedAt: t };
}

function touch(session: IdentificationSession, steps: SessionStep[]): IdentificationSession {
  return { ...session, steps, updatedAt: now() };
}

function requireNode(key: IdentificationKey, id: string) {
  const node = getNode(key, id);
  if (!node) throw new EngineError('NODE_NOT_FOUND', `Node "${id}" does not exist in key "${key.id}"`);
  return node;
}

/** Walks the steps from the root and returns the current position. Throws if the session is inconsistent with the key. */
export function getPosition(key: IdentificationKey, session: IdentificationSession): SessionPosition {
  if (session.datasetId !== key.id) {
    throw new EngineError('DATASET_MISMATCH', `Session belongs to "${session.datasetId}", not "${key.id}"`);
  }
  let node = requireNode(key, key.root);
  const visited = new Set<string>([node.id]);
  for (let i = 0; i < session.steps.length; i++) {
    const step = session.steps[i];
    if (node.kind !== 'question') {
      throw new EngineError('SESSION_FINISHED', `Step ${i} answers after the result "${node.id}"`);
    }
    if (step.nodeId !== node.id) {
      throw new EngineError('NODE_NOT_FOUND', `Step ${i} refers to "${step.nodeId}" but the path is at "${node.id}"`);
    }
    if (step.answer === UNKNOWN_ANSWER) {
      if (i !== session.steps.length - 1) {
        throw new EngineError('SESSION_FINISHED', `"Non so" at step ${i} must be the last step`);
      }
      return { kind: 'inconclusive', node, stillCompatible: reachableResults(key, node.id) };
    }
    const option = node.options.find((o) => o.id === step.answer);
    if (!option) throw new EngineError('OPTION_NOT_FOUND', `Option "${step.answer}" not found in "${node.id}"`);
    node = requireNode(key, option.next);
    if (visited.has(node.id)) throw new EngineError('CYCLE_DETECTED', `Node "${node.id}" visited twice`);
    visited.add(node.id);
  }
  if (node.kind === 'result') return { kind: 'result', node };
  return { kind: 'question', node, number: session.steps.length + 1 };
}

export function isFinished(key: IdentificationKey, session: IdentificationSession): boolean {
  return getPosition(key, session).kind !== 'question';
}

/** Answers the current question with one of its options. */
export function answer(key: IdentificationKey, session: IdentificationSession, optionId: string): IdentificationSession {
  const pos = getPosition(key, session);
  if (pos.kind !== 'question') throw new EngineError('SESSION_FINISHED', 'The session is already finished');
  if (optionId === UNKNOWN_ANSWER) return answerUnknown(key, session);
  if (!pos.node.options.some((o) => o.id === optionId)) {
    throw new EngineError('OPTION_NOT_FOUND', `Option "${optionId}" not found in "${pos.node.id}"`);
  }
  return touch(session, [...session.steps, { nodeId: pos.node.id, answer: optionId }]);
}

/**
 * "Non so": the characteristic could not be determined. The session stops
 * with an inconclusive outcome. It is NEVER treated as a negative answer;
 * `goBack` removes it so the user can observe again.
 */
export function answerUnknown(key: IdentificationKey, session: IdentificationSession): IdentificationSession {
  const pos = getPosition(key, session);
  if (pos.kind !== 'question') throw new EngineError('SESSION_FINISHED', 'The session is already finished');
  return touch(session, [...session.steps, { nodeId: pos.node.id, answer: UNKNOWN_ANSWER }]);
}

/** Back to the previous question (removes the last answer). No-op at the first question. */
export function goBack(session: IdentificationSession): IdentificationSession {
  if (session.steps.length === 0) return session;
  return touch(session, session.steps.slice(0, -1));
}

/** Re-opens the question at `stepIndex`: that answer and every later one are discarded. */
export function rewindTo(session: IdentificationSession, stepIndex: number): IdentificationSession {
  if (stepIndex < 0 || stepIndex >= session.steps.length) {
    throw new EngineError('STEP_OUT_OF_RANGE', `No step ${stepIndex}`);
  }
  return touch(session, session.steps.slice(0, stepIndex));
}

/**
 * Changes the answer of an earlier step. All later answers are invalidated
 * (they may no longer be on the path), so the user continues from there.
 */
export function changeAnswer(
  key: IdentificationKey,
  session: IdentificationSession,
  stepIndex: number,
  optionId: string,
): IdentificationSession {
  const rewound = rewindTo(session, stepIndex);
  return answer(key, rewound, optionId);
}

export function restart(key: IdentificationKey): IdentificationSession {
  return createSession(key);
}

export interface AnsweredCharacteristic {
  stepIndex: number;
  nodeId: string;
  question: LocalizedText;
  /** null when the answer was "Non so". */
  option: AnswerOption | null;
  unknown: boolean;
}

/** Summary of the characteristics selected so far, in order. */
export function summarize(key: IdentificationKey, session: IdentificationSession): AnsweredCharacteristic[] {
  return session.steps.map((step, stepIndex) => {
    const node = getNode(key, step.nodeId);
    if (!node || node.kind !== 'question') {
      throw new EngineError('NODE_NOT_FOUND', `Step ${stepIndex} refers to missing question "${step.nodeId}"`);
    }
    const unknown = step.answer === UNKNOWN_ANSWER;
    return {
      stepIndex,
      nodeId: node.id,
      question: node.question,
      option: unknown ? null : node.options.find((o) => o.id === step.answer) ?? null,
      unknown,
    };
  });
}

/**
 * Checks a stored session against the current key (e.g. when resuming after an
 * app or dataset update). Returns the session if still valid, otherwise null.
 */
export function restoreSession(key: IdentificationKey, stored: unknown): IdentificationSession | null {
  if (!stored || typeof stored !== 'object') return null;
  const s = stored as IdentificationSession;
  if (s.sessionSchema !== 1 || !Array.isArray(s.steps)) return null;
  if (s.datasetId !== key.id || s.datasetVersion !== key.version) return null;
  try {
    getPosition(key, s);
    return s;
  } catch {
    return null;
  }
}

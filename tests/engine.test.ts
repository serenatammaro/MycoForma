import {
  answer,
  answerUnknown,
  changeAnswer,
  createSession,
  EngineError,
  getPosition,
  goBack,
  isFinished,
  reachableResults,
  restart,
  restoreSession,
  rewindTo,
  summarize,
} from '../engine';
import { UNKNOWN_ANSWER } from '../types/session';
import { makeKey } from './fixtures';

const key = makeKey();
const play = (...answers: string[]) => answers.reduce((s, a) => answer(key, s, a), createSession(key));

describe('decision-tree navigation', () => {
  it('starts at the root question with number 1', () => {
    const pos = getPosition(key, createSession(key));
    expect(pos).toMatchObject({ kind: 'question', number: 1 });
    expect(pos.kind === 'question' && pos.node.id).toBe('q1');
  });

  it('follows a binary question', () => {
    const pos = getPosition(key, play('no'));
    expect(pos.kind === 'question' && pos.node.id).toBe('q3');
  });

  it('follows a multiple-choice question', () => {
    const pos = getPosition(key, play('si', 'z'));
    expect(pos.kind).toBe('result');
    expect(pos.kind === 'result' && pos.node.groups).toEqual(['gB', 'gC']);
  });

  it('numbers questions by depth on the current path', () => {
    const pos = getPosition(key, play('si', 'x'));
    expect(pos).toMatchObject({ kind: 'question', number: 3 });
  });

  it('reaches a shared node from different paths', () => {
    for (const path of [['si', 'x'], ['si', 'y'], ['no', 'a']]) {
      const pos = getPosition(key, play(...path));
      expect(pos.kind === 'question' && pos.node.id).toBe('q4');
    }
  });

  it('reaches the same result through multiple paths', () => {
    expect(getPosition(key, play('no', 'b'))).toMatchObject({ kind: 'result', node: { id: 'rC' } });
    expect(getPosition(key, play('si', 'x', 'no'))).toMatchObject({ kind: 'result', node: { id: 'rC' } });
  });

  it('marks terminal results as finished and rejects further answers', () => {
    const s = play('si', 'x', 'si');
    expect(isFinished(key, s)).toBe(true);
    expect(() => answer(key, s, 'si')).toThrow(EngineError);
  });

  it('rejects options that do not belong to the current question', () => {
    expect(() => answer(key, createSession(key), 'x')).toThrow(/not found/);
  });

  it('is immutable', () => {
    const s0 = createSession(key);
    const s1 = answer(key, s0, 'si');
    expect(s0.steps).toHaveLength(0);
    expect(s1.steps).toHaveLength(1);
  });
});

describe('back navigation and changing answers', () => {
  it('goes back one question', () => {
    const s = goBack(play('si', 'x'));
    const pos = getPosition(key, s);
    expect(pos.kind === 'question' && pos.node.id).toBe('q2');
  });

  it('is a no-op at the first question', () => {
    const s = createSession(key);
    expect(goBack(s)).toBe(s);
  });

  it('goes back from a result', () => {
    const s = goBack(play('si', 'z'));
    expect(getPosition(key, s)).toMatchObject({ kind: 'question', node: { id: 'q2' } });
  });

  it('invalidates subsequent answers when an earlier answer changes', () => {
    const s = play('si', 'x', 'si'); // q1 → q2 → q4 → rA
    const changed = changeAnswer(key, s, 0, 'no'); // q1=no → q3
    expect(changed.steps).toEqual([{ nodeId: 'q1', answer: 'no' }]);
    expect(getPosition(key, changed)).toMatchObject({ kind: 'question', node: { id: 'q3' } });
  });

  it('rewindTo re-opens a question and discards it and later answers', () => {
    const s = rewindTo(play('si', 'x', 'si'), 1);
    expect(s.steps).toHaveLength(1);
    expect(getPosition(key, s)).toMatchObject({ kind: 'question', node: { id: 'q2' } });
    expect(() => rewindTo(s, 5)).toThrow(EngineError);
  });
});

describe('unknown answers and incomplete observations', () => {
  it('"Non so" yields an inconclusive outcome, never a negative answer', () => {
    const s = answerUnknown(key, play('si'));
    const pos = getPosition(key, s);
    expect(pos.kind).toBe('inconclusive');
    // Unknown must not route like any option (e.g. "z" → rB).
    expect(s.steps.at(-1)).toEqual({ nodeId: 'q2', answer: UNKNOWN_ANSWER });
  });

  it('answer(UNKNOWN) is equivalent to answerUnknown', () => {
    expect(getPosition(key, answer(key, play('si'), UNKNOWN_ANSWER)).kind).toBe('inconclusive');
  });

  it('lists every group still compatible from the unresolved question', () => {
    const pos = getPosition(key, answerUnknown(key, play('si')));
    if (pos.kind !== 'inconclusive') throw new Error('expected inconclusive');
    const ids = pos.stillCompatible.map((r) => r.id).sort();
    expect(ids).toEqual(['rA', 'rB', 'rC']);
  });

  it('allows going back after "Non so" to observe again', () => {
    const s = goBack(answerUnknown(key, play('si')));
    expect(getPosition(key, s)).toMatchObject({ kind: 'question', node: { id: 'q2' } });
  });

  it('rejects sessions with steps after an unknown answer', () => {
    const bad = { ...play('si'), steps: [{ nodeId: 'q1', answer: UNKNOWN_ANSWER }, { nodeId: 'q2', answer: 'x' }] };
    expect(() => getPosition(key, bad)).toThrow(EngineError);
  });

  it('an unfinished session is not finished (incomplete observation)', () => {
    expect(isFinished(key, play('si'))).toBe(false);
  });
});

describe('restart, summary, restore', () => {
  it('restart returns an empty session', () => {
    expect(restart(key).steps).toEqual([]);
  });

  it('summarises selected characteristics in order, including unknowns', () => {
    const items = summarize(key, answerUnknown(key, play('no', 'a')));
    expect(items.map((i) => (i.unknown ? 'unknown' : i.option?.id))).toEqual(['no', 'a', 'unknown']);
  });

  it('restores a valid stored session', () => {
    const s = play('si', 'x');
    expect(restoreSession(key, JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('refuses sessions from another dataset version or with broken steps', () => {
    const s = play('si');
    expect(restoreSession(makeKey({ version: '2.0.0' }), s)).toBeNull();
    expect(restoreSession(key, { ...s, steps: [{ nodeId: 'q1', answer: 'nope' }] })).toBeNull();
    expect(restoreSession(key, 'garbage')).toBeNull();
    expect(restoreSession(key, null)).toBeNull();
  });

  it('throws on a session for another dataset', () => {
    expect(() => getPosition(makeKey({ id: 'other' }), play('si'))).toThrow(/belongs/);
  });
});

describe('engine robustness on broken data', () => {
  it('throws a clear error on a missing node reference', () => {
    const broken = makeKey();
    (broken.nodes[0] as any).options[0].next = 'ghost';
    expect(() => getPosition(broken, answer(makeKey(), createSession(makeKey()), 'si'))).toThrow(/ghost/);
  });

  it('detects a cycle at runtime instead of looping forever', () => {
    const cyclic = makeKey();
    (cyclic.nodes[3] as any).options[0].next = 'q1'; // q4 → q1
    let s = createSession(cyclic);
    s = { ...s, steps: [{ nodeId: 'q1', answer: 'si' }, { nodeId: 'q2', answer: 'x' }, { nodeId: 'q4', answer: 'si' }] };
    expect(() => getPosition(cyclic, s)).toThrow(/visited twice/);
  });

  it('reachableResults terminates on cycles', () => {
    const cyclic = makeKey();
    (cyclic.nodes[3] as any).options[0].next = 'q1';
    expect(reachableResults(cyclic, 'q1').map((r) => r.id).sort()).toEqual(['rB', 'rC']);
  });
});

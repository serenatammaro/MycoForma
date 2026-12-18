import { createHash } from 'crypto';
import { accountsEnabled, AuthError, createLocalAuthProvider } from '../services/auth';
import { createSimulatedSubscriptionProvider, purchasesEnabled } from '../services/subscriptions';
import { currentPlanId, entitlementsFor, hasEntitlement } from '../services/plans';
import { buildHistoryEntry, createHistoryStore } from '../services/historyStore';
import { memoryStorage } from '../services/storage';
import { answer, answerUnknown, createSession } from '../engine';
import { ALL_DATASETS } from '../services/datasets';
import { makeKey } from './fixtures';
import type { UserAccount } from '../types/account';

const sha = async (s: string) => createHash('sha256').update(s).digest('hex');
const user: UserAccount = { id: 'u1', email: 'a@b.it', displayName: 'A', createdAt: '2026-01-01', role: 'user' };

describe('optional accounts (local dev provider)', () => {
  it('signs up, persists the session, signs out and back in', async () => {
    const mem = memoryStorage();
    const auth = createLocalAuthProvider(mem, sha);
    const u = await auth.signUp({ email: ' Test@Esempio.it ', password: 'password1', displayName: 'Ada' });
    expect(u.email).toBe('test@esempio.it');
    expect(await auth.getCurrentUser()).toEqual(u);
    // never stores the plain password
    expect([...mem.data.values()].join()).not.toContain('password1');
    await auth.signOut();
    expect(await auth.getCurrentUser()).toBeNull();
    expect(await auth.signIn({ email: 'test@esempio.it', password: 'password1' })).toEqual(u);
  });

  it('rejects wrong passwords, duplicates, weak passwords and bad emails', async () => {
    const auth = createLocalAuthProvider(memoryStorage(), sha);
    await auth.signUp({ email: 'x@y.it', password: 'password1', displayName: '' });
    await expect(auth.signIn({ email: 'x@y.it', password: 'sbagliata' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await expect(auth.signUp({ email: 'x@y.it', password: 'password1', displayName: '' })).rejects.toMatchObject({ code: 'EMAIL_IN_USE' });
    await expect(auth.signUp({ email: 'z@y.it', password: 'short', displayName: '' })).rejects.toBeInstanceOf(AuthError);
    await expect(auth.signUp({ email: 'non-email', password: 'password1', displayName: '' })).rejects.toMatchObject({ code: 'INVALID_EMAIL' });
  });

  it('local dev providers are disabled in production builds', () => {
    const auth = createLocalAuthProvider(memoryStorage(), sha);
    const subs = createSimulatedSubscriptionProvider(memoryStorage());
    expect(accountsEnabled('production', auth)).toBe(false);
    expect(purchasesEnabled('production', subs)).toBe(false);
    expect(accountsEnabled('development', auth)).toBe(true);
    expect(accountsEnabled('development', null)).toBe(false);
  });
});

describe('plans and entitlements', () => {
  it('guests can always use the identification key but have no history', () => {
    expect(currentPlanId(null, null)).toBe('guest');
    expect(hasEntitlement(null, null, 'identification')).toBe(true);
    expect(hasEntitlement(null, null, 'history')).toBe(false);
  });

  it('registered users get history on the free plan', () => {
    expect(currentPlanId(user, null)).toBe('free');
    expect(entitlementsFor(user, null).has('history')).toBe(true);
    expect(entitlementsFor(user, null).has('keys.extended')).toBe(false);
  });

  it('an active subscription unlocks the plus plan; an expired one does not', async () => {
    const subs = createSimulatedSubscriptionProvider(memoryStorage());
    const st = await subs.purchase(user.id, 'plus', 'monthly');
    expect(currentPlanId(user, st)).toBe('plus');
    expect(currentPlanId(user, { ...st, expiresAt: '2000-01-01T00:00:00Z' })).toBe('free');
    await subs.cancel(user.id);
    expect(await subs.getState(user.id)).toBeNull();
  });

  it('every plan includes identification (safety content is never paywalled)', () => {
    for (const plan of ['guest', 'free', 'plus'] as const) {
      const u = plan === 'guest' ? null : user;
      const sub = plan === 'plus' ? { activePlan: 'plus' as const, source: 't' } : null;
      expect(hasEntitlement(u, sub, 'identification')).toBe(true);
    }
  });
});

describe('history of finished sessions', () => {
  const key = makeKey();

  it('builds an entry only for finished sessions', () => {
    expect(buildHistoryEntry(key, answer(key, createSession(key), 'si'))).toBeNull();
    const e = buildHistoryEntry(key, ['si', 'x', 'si'].reduce((s, a) => answer(key, s, a), createSession(key)))!;
    expect(e.outcome).toBe('result');
    expect(e.compatibleGroups).toEqual(['Gruppo A']);
    expect(e.characteristics).toEqual([{ it: 'q1:si' }, { it: 'q2:x' }, { it: 'q4:si' }]);
  });

  it('records inconclusive sessions without groups', () => {
    const e = buildHistoryEntry(key, answerUnknown(key, createSession(key)))!;
    expect(e.outcome).toBe('inconclusive');
    expect(e.compatibleGroups).toEqual([]);
    expect(e.characteristics[0]).toEqual({ it: 'Domanda q1? — Non so' });
  });

  it('treats a pending-transcription branch as inconclusive', () => {
    const pendingKey = makeKey();
    pendingKey.nodes = pendingKey.nodes.map((n) => (n.id === 'rC' ? { ...n, groups: [], pendingTranscription: true } as typeof n : n));
    const s = ['no', 'b'].reduce((acc, a) => answer(pendingKey, acc, a), createSession(pendingKey));
    expect(buildHistoryEntry(pendingKey, s)!.outcome).toBe('inconclusive');
  });

  it('stores characteristics in both languages', () => {
    const draft = ALL_DATASETS.find((d) => d.id === 'diagrammi-p34-35')!;
    const s = answerUnknown(draft, answer(draft, createSession(draft), 'si'));
    expect(buildHistoryEntry(draft, s)!.characteristics).toEqual([
      { it: 'Funghi a lamelle', en: 'Gilled fungi' },
      { it: "Com'è la carne del fungo? — Non so", en: "What is the flesh like? — I don't know" },
    ]);
  });

  it('records annotated names as printed in the source box', () => {
    const draft = ALL_DATASETS.find((d) => d.id === 'diagrammi-p34-35')!;
    const s = ['si', 'fibrosa', 'bruna-ocra', 'decorrenti'].reduce((acc, a) => answer(draft, acc, a), createSession(draft));
    expect(buildHistoryEntry(draft, s)!.compatibleGroups).toEqual(['Paxillus', '(Tubaria)']);
  });

  it('stores entries per user, newest first, without duplicates; notes and deletion work', async () => {
    const store = createHistoryStore(memoryStorage());
    const s1 = answer(key, answer(key, createSession(key), 'no'), 'b');
    const e1 = buildHistoryEntry(key, s1)!;
    await store.add('u1', e1);
    await store.add('u1', e1);
    expect(await store.list('u1')).toHaveLength(1);
    expect(await store.list('u2')).toEqual([]);
    const s2 = { ...answerUnknown(key, createSession(key)), startedAt: 'later' };
    const e2 = buildHistoryEntry(key, s2)!;
    await store.add('u1', e2);
    expect((await store.list('u1'))[0].id).toBe(e2.id);
    expect((await store.updateNote('u1', e1.id, 'Bosco di faggi')).find((e) => e.id === e1.id)?.note).toBe('Bosco di faggi');
    expect(await store.remove('u1', e2.id)).toHaveLength(1);
  });
});

describe('store builds and account deletion', () => {
  const sha = async (s: string) => createHash('sha256').update(s).digest('hex');

  it('deletes the signed-in account so it can no longer sign in', async () => {
    const mem = memoryStorage();
    const auth = createLocalAuthProvider(mem, sha);
    await auth.signUp({ email: 'a@b.it', password: 'password1', displayName: 'A' });
    await auth.deleteAccount();
    expect(await auth.getCurrentUser()).toBeNull();
    await expect(auth.signIn({ email: 'a@b.it', password: 'password1' })).rejects.toBeInstanceOf(AuthError);
    // the email is free again
    await expect(auth.signUp({ email: 'a@b.it', password: 'password1', displayName: 'A' })).resolves.toBeTruthy();
  });

  it('switches off simulated purchases in store builds, even in preview', () => {
    const subs = createSimulatedSubscriptionProvider(memoryStorage());
    expect(purchasesEnabled('preview', subs)).toBe(true);
    expect(purchasesEnabled('preview', subs, true)).toBe(false);
  });
});

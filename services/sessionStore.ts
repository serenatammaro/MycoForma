/**
 * Local persistence of the unfinished identification session (device only).
 */
import type { IdentificationKey } from '../types/key';
import type { IdentificationSession } from '../types/session';
import { restoreSession } from '../engine/session';
import { readJson, type KeyValueStore } from './storage';

export const SESSION_STORAGE_KEY = 'mycoforma.session.v1';

export function createSessionStore(store: KeyValueStore) {
  return {
    async save(session: IdentificationSession): Promise<void> {
      await store.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    },
    /** Raw stored session (may refer to a dataset no longer available). */
    async loadRaw(): Promise<IdentificationSession | null> {
      return readJson<IdentificationSession>(store, SESSION_STORAGE_KEY);
    },
    /** Stored session if still consistent with `key`; otherwise clears it and returns null. */
    async load(key: IdentificationKey): Promise<IdentificationSession | null> {
      const raw = await readJson<unknown>(store, SESSION_STORAGE_KEY);
      if (raw == null) return null;
      const s = restoreSession(key, raw);
      if (!s) await store.removeItem(SESSION_STORAGE_KEY);
      return s;
    },
    async clear(): Promise<void> {
      await store.removeItem(SESSION_STORAGE_KEY);
    },
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;

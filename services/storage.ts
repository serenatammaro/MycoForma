import AsyncStorage from '@react-native-async-storage/async-storage';

/** Minimal key-value interface so services can be tested with an in-memory store. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * Wraps a store so that failures (e.g. localStorage blocked in a sandboxed web
 * frame or private browsing) fall back to memory instead of crashing the app.
 */
export function resilientStorage(primary: KeyValueStore): KeyValueStore {
  const fallback = memoryStorage();
  let broken = false;
  const run = async <T,>(op: (s: KeyValueStore) => Promise<T>): Promise<T> => {
    if (!broken) {
      try {
        return await op(primary);
      } catch {
        broken = true;
      }
    }
    return op(fallback);
  };
  return {
    getItem: (k) => run((s) => s.getItem(k)),
    setItem: (k, v) => run((s) => s.setItem(k, v)),
    removeItem: (k) => run((s) => s.removeItem(k)),
  };
}

export const deviceStorage: KeyValueStore = resilientStorage(AsyncStorage);

export function memoryStorage(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async getItem(k) {
      return data.has(k) ? data.get(k)! : null;
    },
    async setItem(k, v) {
      data.set(k, v);
    },
    async removeItem(k) {
      data.delete(k);
    },
  };
}

export async function readJson<T>(store: KeyValueStore, key: string): Promise<T | null> {
  const raw = await store.getItem(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

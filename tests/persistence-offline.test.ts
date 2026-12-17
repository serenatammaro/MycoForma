import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { answer, answerUnknown, createSession, getPosition } from '../engine';
import { createSessionStore, SESSION_STORAGE_KEY } from '../services/sessionStore';
import { deviceStorage, memoryStorage } from '../services/storage';
import { ALL_DATASETS, GLOSSARY } from '../services/datasets';
import { registerServiceWorker } from '../services/offline';
import { searchGlossary } from '../services/glossarySearch';
import { makeKey } from './fixtures';

const key = makeKey();

describe('session persistence', () => {
  it('saves and resumes an unfinished session', async () => {
    const store = createSessionStore(memoryStorage());
    const s = answer(key, createSession(key), 'si');
    await store.save(s);
    const resumed = await store.load(key);
    expect(resumed).toEqual(s);
    expect(getPosition(key, resumed!)).toMatchObject({ kind: 'question', node: { id: 'q2' } });
  });

  it('keeps unknown answers across a resume', async () => {
    const store = createSessionStore(memoryStorage());
    await store.save(answerUnknown(key, createSession(key)));
    const resumed = await store.load(key);
    expect(getPosition(key, resumed!).kind).toBe('inconclusive');
  });

  it('discards a stored session when the dataset version changed', async () => {
    const mem = memoryStorage();
    const store = createSessionStore(mem);
    await store.save(answer(key, createSession(key), 'si'));
    expect(await store.load(makeKey({ version: '9.9.9' }))).toBeNull();
    expect(mem.data.has(SESSION_STORAGE_KEY)).toBe(false);
  });

  it('survives corrupted storage', async () => {
    const mem = memoryStorage();
    mem.data.set(SESSION_STORAGE_KEY, '{not json');
    expect(await createSessionStore(mem).load(key)).toBeNull();
  });

  it('clear() removes the session (restart from home)', async () => {
    const store = createSessionStore(memoryStorage());
    await store.save(createSession(key));
    await store.clear();
    expect(await store.loadRaw()).toBeNull();
  });

  it('works with the AsyncStorage-backed device store', async () => {
    const store = createSessionStore(deviceStorage);
    const s = answer(key, createSession(key), 'no');
    await store.save(s);
    expect(JSON.parse((await AsyncStorage.getItem(SESSION_STORAGE_KEY))!)).toEqual(s);
    expect(await store.load(key)).toEqual(s);
  });
});

describe('offline operation', () => {
  const realFetch = global.fetch;
  beforeEach(() => {
    global.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as any;
  });
  afterEach(() => {
    global.fetch = realFetch;
  });

  it('datasets and glossary are bundled, not fetched', () => {
    expect(ALL_DATASETS.length).toBeGreaterThan(0);
    expect(GLOSSARY.entries.length).toBeGreaterThan(0);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('a complete identification session runs with the network down', async () => {
    const demo = ALL_DATASETS.find((d) => d.id === 'demo-sintetica')!;
    const store = createSessionStore(memoryStorage());
    let s = createSession(demo);
    s = answer(demo, s, 'si');
    s = answer(demo, s, 'chiara');
    s = answer(demo, s, 'si');
    await store.save(s);
    expect(getPosition(demo, (await store.load(demo))!)).toMatchObject({ kind: 'result', node: { id: 'demo-r1' } });
    expect(searchGlossary(GLOSSARY.entries, 'volva').length).toBeGreaterThan(0);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('ships a web service worker that caches the app shell', () => {
    const sw = join(__dirname, '..', 'public', 'sw.js');
    expect(existsSync(sw)).toBe(true);
    const code = readFileSync(sw, 'utf8');
    expect(code).toMatch(/caches\.open/);
    expect(code).toMatch(/addEventListener\('fetch'/);
  });

  it('registerServiceWorker is safe when unsupported', () => {
    expect(registerServiceWorker(undefined)).toBe(false);
    expect(registerServiceWorker({})).toBe(false);
  });
});

describe('glossary search', () => {
  it('is case and accent insensitive and ranks term matches first', () => {
    const res = searchGlossary(GLOSSARY.entries, 'LAMELLE');
    expect(res[0].term.it.toLowerCase()).toContain('lamelle');
    expect(searchGlossary(GLOSSARY.entries, '')).toHaveLength(GLOSSARY.entries.length);
    expect(searchGlossary(GLOSSARY.entries, 'zzzz')).toEqual([]);
  });
});

/**
 * Personal history of FINISHED identification sessions, for signed-in users.
 *
 * An entry records what the user observed and which groups the key considered
 * compatible. It is never an "identification" of a species: wording in the UI
 * must keep saying "gruppi compatibili".
 *
 * Stored on the device per user id (local accounts, `createHistoryStore`) or in
 * the server table history_entries (online accounts, see services/supabase.ts).
 */
import type { IdentificationKey, LocalizedText } from '../types/key';
import type { IdentificationSession } from '../types/session';
import { formatGroupName, getGroup, getPosition, summarize } from '../engine';
import { readJson, type KeyValueStore } from './storage';

export interface HistoryEntry {
  id: string;
  datasetId: string;
  datasetVersion: string;
  datasetStatus: IdentificationKey['status'];
  finishedAt: string;
  outcome: 'result' | 'inconclusive';
  /** Group names as written in the dataset (empty when inconclusive / pending transcription). */
  compatibleGroups: string[];
  /**
   * Snapshot of the observed characteristics in answer order, in every
   * language available. Entries saved by older versions are plain Italian strings.
   */
  characteristics: (string | LocalizedText)[];
  /** Raw steps, so the session can be reviewed again while the dataset version matches. */
  session: IdentificationSession;
  /** Optional personal note (place, date, habitat...), written by the user. */
  note?: string;
}

const key = (userId: string) => `mycoforma.history.${userId}.v1`;
export const HISTORY_LIMIT = 500;

/** Builds an entry from a finished session. Returns null if the session is not finished. */
export function buildHistoryEntry(k: IdentificationKey, session: IdentificationSession): HistoryEntry | null {
  const pos = getPosition(k, session);
  if (pos.kind === 'question') return null;
  const UNKNOWN: LocalizedText = { it: 'Non so', en: "I don't know" };
  const characteristics = summarize(k, session).map((c): LocalizedText => {
    if (c.unknown) {
      const out: LocalizedText = { it: `${c.question.it} — ${UNKNOWN.it}` };
      for (const loc of Object.keys(c.question)) if (loc !== 'it') out[loc] = `${c.question[loc]} — ${UNKNOWN[loc] ?? UNKNOWN.it}`;
      return out;
    }
    return { ...(c.option?.characteristic ?? c.option?.label ?? { it: '' }) };
  });
  const compatibleGroups =
    pos.kind === 'result'
      ? pos.node.groups.map((g) => {
          const group = getGroup(k, g);
          return group ? formatGroupName(group, pos.node.annotations?.[g]) : g;
        })
      : [];
  return {
    id: `${session.startedAt}-${Math.random().toString(36).slice(2, 8)}`,
    datasetId: k.id,
    datasetVersion: k.version,
    datasetStatus: k.status,
    finishedAt: new Date().toISOString(),
    outcome: pos.kind === 'result' && !pos.node.pendingTranscription ? 'result' : 'inconclusive',
    compatibleGroups,
    characteristics,
    session,
  };
}

/** Where a user's history lives: on the device (local accounts) or on the server (online accounts). */
export interface HistoryStore {
  /** Newest first. */
  list(userId: string): Promise<HistoryEntry[]>;
  add(userId: string, entry: HistoryEntry): Promise<HistoryEntry[]>;
  updateNote(userId: string, entryId: string, note: string): Promise<HistoryEntry[]>;
  remove(userId: string, entryId: string): Promise<HistoryEntry[]>;
  clear(userId: string): Promise<void>;
}

export function createHistoryStore(store: KeyValueStore): HistoryStore {
  const list = async (userId: string) => (await readJson<HistoryEntry[]>(store, key(userId))) ?? [];
  const write = (userId: string, entries: HistoryEntry[]) =>
    store.setItem(key(userId), JSON.stringify(entries.slice(0, HISTORY_LIMIT)));
  return {
    /** Newest first. */
    list,
    async add(userId: string, entry: HistoryEntry) {
      const entries = await list(userId);
      // Avoid duplicates when the same finished session is saved twice.
      if (entries.some((e) => e.session.startedAt === entry.session.startedAt && e.session.updatedAt === entry.session.updatedAt)) {
        return entries;
      }
      const next = [entry, ...entries];
      await write(userId, next);
      return next;
    },
    async updateNote(userId: string, entryId: string, note: string) {
      const next = (await list(userId)).map((e) => (e.id === entryId ? { ...e, note } : e));
      await write(userId, next);
      return next;
    },
    async remove(userId: string, entryId: string) {
      const next = (await list(userId)).filter((e) => e.id !== entryId);
      await write(userId, next);
      return next;
    },
    async clear(userId: string) {
      await store.removeItem(key(userId));
    },
  };
}


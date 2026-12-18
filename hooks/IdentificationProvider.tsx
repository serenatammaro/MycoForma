import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { IdentificationKey } from '../types/key';
import type { IdentificationSession } from '../types/session';
import * as engine from '../engine';
import { createSessionStore } from '../services/sessionStore';
import { buildHistoryEntry } from '../services/historyStore';
import { deviceStorage } from '../services/storage';
import { useAccount } from './AccountProvider';
import { useContent } from './ContentProvider';

const sessionStore = createSessionStore(deviceStorage);

interface IdentificationContextValue {
  ready: boolean;
  datasets: IdentificationKey[];
  dataset: IdentificationKey | null;
  session: IdentificationSession | null;
  position: engine.SessionPosition | null;
  /** True when an unfinished session exists (for "Continua riconoscimento"). */
  hasResumable: boolean;
  /** True when the finished session was stored in the user's history. */
  savedToHistory: boolean;
  start(datasetId: string): void;
  answer(optionId: string): void;
  answerUnknown(): void;
  goBack(): void;
  rewindTo(stepIndex: number): void;
  restart(): void;
  discard(): void;
}

const Ctx = createContext<IdentificationContextValue | null>(null);

export function IdentificationProvider({ children }: { children: React.ReactNode }) {
  const { user, entitlements, historyStore, ready: accountReady } = useAccount();
  // Keys this user may open (drafts only for reviewers), with reviewers' texts and photos.
  const { datasets } = useContent();
  const [ready, setReady] = useState(false);
  // Keep the id, not the object: edited texts and new photos show up at once.
  const [datasetId, setDatasetId] = useState<string | null>(null);
  const dataset: IdentificationKey | null = useMemo(() => datasets.find((d) => d.id === datasetId) ?? null, [datasets, datasetId]);
  const restored = useRef(false);
  const [session, setSession] = useState<IdentificationSession | null>(null);
  const [savedToHistory, setSavedToHistory] = useState(false);
  const savedFor = useRef<string | null>(null);

  // Resume the stored session, if it still matches an available dataset version.
  useEffect(() => {
    if (!accountReady || restored.current) return;
    restored.current = true;
    (async () => {
      const raw = await sessionStore.loadRaw();
      const ds = raw ? datasets.find((d) => d.id === raw.datasetId) : undefined;
      if (ds) {
        const s = await sessionStore.load(ds);
        if (s) {
          setDatasetId(ds.id);
          setSession(s);
        }
      } else if (raw) {
        await sessionStore.clear();
      }
      setReady(true);
    })();
  }, [datasets, accountReady]);

  const update = useCallback((s: IdentificationSession | null) => {
    setSession(s);
    if (s) sessionStore.save(s);
    else sessionStore.clear();
  }, []);

  const position = useMemo(() => {
    if (!dataset || !session) return null;
    try {
      return engine.getPosition(dataset, session);
    } catch {
      return null;
    }
  }, [dataset, session]);

  // Store finished sessions in the history of signed-in users.
  useEffect(() => {
    if (!dataset || !session || !position || position.kind === 'question') {
      setSavedToHistory(false);
      return;
    }
    // Decide once, at the moment the session finishes: signing in later does
    // not import sessions finished as a guest.
    const sig = `${session.startedAt}|${session.updatedAt}`;
    if (savedFor.current === sig) return;
    savedFor.current = sig;
    if (!user || !entitlements.has('history')) return;
    const entry = buildHistoryEntry(dataset, session);
    if (!entry) return;
    historyStore
      .add(user.id, entry)
      .then(() => setSavedToHistory(true))
      .catch(() => setSavedToHistory(false));
  }, [dataset, session, position, user, entitlements, historyStore]);

  const value = useMemo<IdentificationContextValue>(
    () => ({
      ready,
      datasets,
      dataset,
      session,
      position,
      hasResumable: !!session && position?.kind === 'question' && session.steps.length > 0,
      savedToHistory,
      start(datasetId) {
        const ds = datasets.find((d) => d.id === datasetId);
        if (!ds) return;
        setDatasetId(ds.id);
        update(engine.createSession(ds));
      },
      answer(optionId) {
        if (dataset && session) update(engine.answer(dataset, session, optionId));
      },
      answerUnknown() {
        if (dataset && session) update(engine.answerUnknown(dataset, session));
      },
      goBack() {
        if (session) update(engine.goBack(session));
      },
      rewindTo(i) {
        if (session) update(engine.rewindTo(session, i));
      },
      restart() {
        if (dataset) update(engine.restart(dataset));
      },
      discard() {
        update(null);
      },
    }),
    [ready, datasets, dataset, session, position, savedToHistory, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useIdentification(): IdentificationContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useIdentification must be used inside <IdentificationProvider>');
  return ctx;
}

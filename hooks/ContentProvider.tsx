import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import type { Glossary, IdentificationKey, LocalizedText } from '../types/key';
import {
  applyGlossaryOverlay,
  applyKeyOverlay,
  EMPTY_OVERLAY,
  remoteImageId,
  type ContentImage,
  type ContentOverlay,
  type EditTargetKind,
  type ImageTargetKind,
} from '../engine/overlay';
import { ALL_DATASETS, GLOSSARY, getAvailableDatasets } from '../services/datasets';
import { readCachedOverlay, writeCachedOverlay } from '../services/contentService';
import { deviceStorage } from '../services/storage';
import { canSeeDrafts, isAdmin } from '../services/roles';
import { useAccount } from './AccountProvider';

/** Longest side of uploaded photos, in pixels. */
const PHOTO_MAX_SIDE = 1600;

export interface PhotoDetails {
  caption?: LocalizedText;
  author: string;
  licence: string;
}

interface ContentContextValue {
  /** Keys this user may open, with reviewers' texts and photos applied. */
  datasets: IdentificationKey[];
  glossary: Glossary;
  /** Keys an admin marked as validated in the app. */
  published: string[];
  /** Mycologists and admins with online accounts. */
  canEdit: boolean;
  canPublish: boolean;
  /** Edit mode: shows the edit and photo buttons on screens. */
  editing: boolean;
  setEditing(on: boolean): void;
  /** Error of the last online load (the cached content stays in use). */
  loadError: string | null;
  reload(): Promise<void>;
  saveText(datasetId: string, targetKind: EditTargetKind, targetId: string, field: string, value: { it?: string; en?: string }): Promise<void>;
  addPhoto(datasetId: string, targetKind: ImageTargetKind, targetId: string, localUri: string, details: PhotoDetails): Promise<void>;
  /** Removes a photo added in the app (id as shown in the key: "online:…"). */
  removePhoto(imageId: string): Promise<void>;
  isOnlinePhoto(imageId: string): boolean;
  /** Publishing needs the confirmation that the rights holder authorised the reproduction. */
  setValidated(datasetId: string, validated: boolean, rights?: { confirmed: boolean; note?: string }): Promise<void>;
}

const Ctx = createContext<ContentContextValue | null>(null);

/** Resizes and compresses a picked photo, then reads it as bytes for the upload. */
async function preparePhoto(localUri: string): Promise<ArrayBuffer> {
  const out = await manipulateAsync(localUri, [{ resize: { width: PHOTO_MAX_SIDE } }], { compress: 0.8, format: SaveFormat.JPEG });
  const res = await fetch(out.uri);
  return res.arrayBuffer();
}

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const { user, content, ready: accountReady } = useAccount();
  const role = user?.role ?? null;
  const [overlay, setOverlay] = useState<ContentOverlay>(EMPTY_OVERLAY);
  const [editing, setEditing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!content) return;
    try {
      const o = await content.load();
      setOverlay(o);
      setLoadError(null);
      await writeCachedOverlay(deviceStorage, o);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
    }
  }, [content]);

  // Cached content first (offline), then the server. Reload when the role changes:
  // the server returns more to reviewers.
  useEffect(() => {
    readCachedOverlay(deviceStorage).then(setOverlay);
  }, []);
  useEffect(() => {
    if (accountReady) reload();
  }, [accountReady, role, reload]);

  const canEdit = !!content && canSeeDrafts(role);
  useEffect(() => {
    if (!canEdit) setEditing(false);
  }, [canEdit]);

  const datasets = useMemo(
    () =>
      getAvailableDatasets(role, overlay.published).map((k) =>
        applyKeyOverlay(ALL_DATASETS.find((d) => d.id === k.id) ?? k, overlay),
      ),
    [role, overlay],
  );
  const glossary = useMemo(() => applyGlossaryOverlay(GLOSSARY, overlay), [overlay]);

  const findImage = useCallback(
    (imageId: string): ContentImage | undefined => overlay.images.find((i) => remoteImageId(i.id) === imageId),
    [overlay],
  );

  const value = useMemo<ContentContextValue>(
    () => ({
      datasets,
      glossary,
      published: overlay.published,
      canEdit,
      canPublish: !!content && isAdmin(role),
      editing: canEdit && editing,
      setEditing,
      loadError,
      reload,
      async saveText(datasetId, targetKind, targetId, field, v) {
        if (!content) return;
        for (const locale of ['it', 'en'] as const) {
          if (v[locale] === undefined) continue;
          await content.saveText({ datasetId, targetKind, targetId, field, locale, value: v[locale] ?? null });
        }
        await reload();
      },
      async addPhoto(datasetId, targetKind, targetId, localUri, details) {
        if (!content) return;
        const data = await preparePhoto(localUri);
        await content.addPhoto({ datasetId, targetKind, targetId, data, ...details });
        await reload();
      },
      async removePhoto(imageId) {
        const img = findImage(imageId);
        if (!content || !img) return;
        await content.removePhoto(img);
        await reload();
      },
      isOnlinePhoto: (imageId) => !!findImage(imageId),
      async setValidated(datasetId, validated, rights) {
        if (!content) return;
        await content.setValidated(datasetId, validated, rights);
        await reload();
      },
    }),
    [datasets, glossary, overlay, canEdit, content, role, editing, loadError, reload, findImage],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Like useContent, but null outside the provider (components also used in tests). */
export function useContentMaybe(): ContentContextValue | null {
  return useContext(Ctx);
}

export function useContent(): ContentContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useContent must be used inside <ContentProvider>');
  return ctx;
}

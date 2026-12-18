/**
 * Online content written by reviewers: text edits, photos and key publication
 * (tables of supabase/migrations/002_content_edits_photos.sql).
 *
 * The server decides what each user may read: reviewers get everything, the
 * others only what belongs to keys an admin validated. The last overlay is
 * cached on the device so the app keeps working offline.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ContentEdit,
  ContentImage,
  ContentOverlay,
  EditTargetKind,
  ImageTargetKind,
} from '../engine/overlay';
import { EMPTY_OVERLAY } from '../engine/overlay';
import type { LocalizedText } from '../types/key';
import { readJson, type KeyValueStore } from './storage';
import { toAuthError } from './supabase';

export const IMAGE_BUCKET = 'content-images';
const CACHE_KEY = 'mycoforma.content-overlay.v1';

export interface NewPhoto {
  datasetId: string;
  targetKind: ImageTargetKind;
  targetId: string;
  /** Prepared JPEG (see preparePhoto in hooks/ContentProvider). */
  data: ArrayBuffer;
  caption?: LocalizedText;
  author: string;
  licence: string;
}

export interface ContentService {
  load(): Promise<ContentOverlay>;
  saveText(edit: Omit<ContentEdit, 'value'> & { value: string | null }): Promise<void>;
  addPhoto(photo: NewPhoto): Promise<void>;
  removePhoto(image: ContentImage): Promise<void>;
  /** Publishing (validated = true) requires the rights holder's authorisation. */
  setValidated(datasetId: string, validated: boolean, rights?: { confirmed: boolean; note?: string }): Promise<void>;
}

interface EditRow {
  dataset_id: string;
  target_kind: EditTargetKind;
  target_id: string;
  field: string;
  locale: 'it' | 'en';
  value: string;
}

interface ImageRow {
  id: string;
  dataset_id: string;
  target_kind: ImageTargetKind;
  target_id: string;
  path: string;
  caption_it: string | null;
  caption_en: string | null;
  author: string;
  licence: string;
  sort: number;
}

const randomName = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createContentService(client: SupabaseClient): ContentService {
  const publicUrl = (path: string) => client.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;

  return {
    async load() {
      const [edits, images, published] = await Promise.all([
        client.from('content_edits').select('dataset_id, target_kind, target_id, field, locale, value'),
        client.from('content_images').select('*'),
        client.from('published_datasets').select('dataset_id, validated, rights_confirmed'),
      ]);
      for (const r of [edits, images, published]) if (r.error) throw toAuthError(r.error);
      return {
        edits: ((edits.data ?? []) as EditRow[]).map((r) => ({
          datasetId: r.dataset_id,
          targetKind: r.target_kind,
          targetId: r.target_id,
          field: r.field,
          locale: r.locale,
          value: r.value,
        })),
        images: ((images.data ?? []) as ImageRow[]).map((r) => ({
          id: r.id,
          datasetId: r.dataset_id,
          targetKind: r.target_kind,
          targetId: r.target_id,
          uri: publicUrl(r.path),
          caption: r.caption_it || r.caption_en ? { it: r.caption_it ?? r.caption_en ?? '', ...(r.caption_en ? { en: r.caption_en } : {}) } : undefined,
          author: r.author,
          licence: r.licence,
          sort: r.sort,
        })),
        published: ((published.data ?? []) as { dataset_id: string; validated: boolean; rights_confirmed: boolean }[])
          .filter((r) => r.validated && r.rights_confirmed)
          .map((r) => r.dataset_id),
      };
    },

    async saveText({ datasetId, targetKind, targetId, field, locale, value }) {
      const key = { dataset_id: datasetId, target_kind: targetKind, target_id: targetId, field, locale };
      // An empty value goes back to the text bundled with the app.
      const res =
        value == null || value.trim() === ''
          ? await client.from('content_edits').delete().match(key)
          : await client.from('content_edits').upsert({ ...key, value: value.trim(), updated_at: new Date().toISOString() });
      if (res.error) throw toAuthError(res.error);
    },

    async addPhoto(p) {
      const path = `${p.datasetId}/${p.targetKind}/${p.targetId.replace(/[^a-zA-Z0-9_-]/g, '_')}/${randomName()}.jpg`;
      const up = await client.storage.from(IMAGE_BUCKET).upload(path, p.data, { contentType: 'image/jpeg' });
      if (up.error) throw toAuthError(up.error);
      const ins = await client.from('content_images').insert({
        dataset_id: p.datasetId,
        target_kind: p.targetKind,
        target_id: p.targetId,
        path,
        caption_it: p.caption?.it || null,
        caption_en: p.caption?.en || null,
        author: p.author.trim(),
        licence: p.licence.trim(),
        sort: Date.now() % 2147483647,
      });
      if (ins.error) {
        await client.storage.from(IMAGE_BUCKET).remove([path]);
        throw toAuthError(ins.error);
      }
    },

    async removePhoto(image) {
      const { data, error } = await client.from('content_images').select('path').eq('id', image.id).single();
      if (error) throw toAuthError(error);
      const del = await client.from('content_images').delete().eq('id', image.id);
      if (del.error) throw toAuthError(del.error);
      await client.storage.from(IMAGE_BUCKET).remove([(data as { path: string }).path]);
    },

    async setValidated(datasetId, validated, rights) {
      if (validated && !rights?.confirmed) throw new Error('rights holder authorisation not confirmed');
      const { error } = await client.rpc('set_dataset_validated', {
        ds: datasetId,
        value: validated,
        rights: !!rights?.confirmed,
        note: rights?.note ?? null,
      });
      if (error) throw toAuthError(error);
    },
  };
}

export async function readCachedOverlay(store: KeyValueStore): Promise<ContentOverlay> {
  return (await readJson<ContentOverlay>(store, CACHE_KEY)) ?? EMPTY_OVERLAY;
}

export async function writeCachedOverlay(store: KeyValueStore, overlay: ContentOverlay): Promise<void> {
  await store.setItem(CACHE_KEY, JSON.stringify(overlay));
}

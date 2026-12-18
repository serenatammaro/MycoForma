import React from 'react';
import { Image, Text, View } from 'react-native';
import type { ImageMetadata } from '../types/key';
import { IMAGE_ASSETS } from '../services/imageAssets';
import { useI18n } from '../hooks/useI18n';
import { useContentMaybe } from '../hooks/ContentProvider';
import { EditChip } from './EditTools';
import { radius, spacing, usePalette } from '../theme/colors';

export interface ResolvedImage {
  meta: ImageMetadata;
  source: number | { uri: string };
}

/** Resolves image ids to bundled assets or online photos, silently dropping anything missing. */
export function resolveImages(
  ids: string[] | undefined,
  catalogue: ImageMetadata[] | undefined,
  assets: Record<string, number> = IMAGE_ASSETS,
): ResolvedImage[] {
  if (!ids?.length || !catalogue?.length) return [];
  return ids.flatMap((id) => {
    const meta = catalogue.find((m) => m.id === id);
    const source = meta?.uri ? { uri: meta.uri } : meta ? assets[meta.asset] : undefined;
    return meta && source != null ? [{ meta, source }] : [];
  });
}

/**
 * Supplementary images. Renders NOTHING (no container, no placeholder) when no
 * image is available, so screens look normal without images.
 */
export function OptionalImages({
  ids,
  catalogue,
  assets,
}: {
  ids?: string[];
  catalogue?: ImageMetadata[];
  assets?: Record<string, number>;
}) {
  const { t, l } = useI18n();
  const c = usePalette();
  const content = useContentMaybe();
  const images = resolveImages(ids, catalogue, assets);
  if (images.length === 0) return null;
  return (
    <View testID="optional-images" style={{ gap: spacing.sm }}>
      {images.map(({ meta, source }) => (
        <View key={meta.id}>
          <Image
            source={source}
            accessibilityLabel={l(meta.alt)}
            style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md }}
            resizeMode="cover"
          />
          {meta.caption || meta.author || meta.licence ? (
            <Text style={{ color: c.textMuted, fontSize: 13, marginTop: 4 }}>
              {[l(meta.caption), meta.author && `© ${meta.copyrightOwner ?? meta.author}`, meta.licence].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
          {content?.editing && content.isOnlinePhoto(meta.id) ? (
            <EditChip label={t.removePhoto} onPress={() => content.removePhoto(meta.id)} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

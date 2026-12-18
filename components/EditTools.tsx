/**
 * Editing tools for reviewers (mycologists and admins), shown only in edit mode:
 * edit the texts of an element in Italian and English, add and remove photos.
 */
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { LocalizedText } from '../types/key';
import type { EditTargetKind, ImageTargetKind } from '../engine/overlay';
import { useContent } from '../hooks/ContentProvider';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { AppButton, Body, Card, Heading } from './ui';
import { radius, spacing, TOUCH, usePalette } from '../theme/colors';

export interface EditableField {
  field: string;
  label: string;
  /** Current text; a plain string for fields without translations (group names). */
  value: LocalizedText | string | undefined;
  multiline?: boolean;
}

function Input(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const c = usePalette();
  return (
    <View style={{ gap: 4 }}>
      <Body muted style={{ fontSize: 15 }}>{props.label}</Body>
      <TextInput
        accessibilityLabel={props.label}
        placeholderTextColor={c.textMuted}
        {...props}
        style={{
          minHeight: props.multiline ? TOUCH * 1.6 : TOUCH,
          fontSize: 17,
          color: c.text,
          backgroundColor: c.surface,
          borderColor: c.border,
          borderWidth: 1,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          textAlignVertical: 'top',
        }}
      />
    </View>
  );
}

function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose(): void; children: React.ReactNode }) {
  const c = usePalette();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <View style={{ maxHeight: '92%', backgroundColor: c.background, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}>
          <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }} keyboardShouldPersistTaps="handled">
            <Heading>{title}</Heading>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Small button that only shows in edit mode. */
export function EditChip({ label, onPress }: { label: string; onPress(): void }) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        alignSelf: 'flex-start',
        justifyContent: 'center',
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: c.primary,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ color: c.primary, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** "Edit texts" button + editor for all the editable texts of one element. */
export function EditTexts({
  datasetId,
  targetKind,
  targetId,
  title,
  fields,
}: {
  datasetId: string;
  targetKind: EditTargetKind;
  targetId: string;
  title: string;
  fields: EditableField[];
}) {
  const { t } = useI18n();
  const content = useContent();
  const c = usePalette();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, { it: string; en: string }>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!content.editing) return null;

  const start = () => {
    const d: Record<string, { it: string; en: string }> = {};
    for (const f of fields) {
      const v = f.value;
      d[f.field] = typeof v === 'string' ? { it: v, en: '' } : { it: v?.it ?? '', en: v?.en ?? '' };
    }
    setDraft(d);
    setError(null);
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      for (const f of fields) {
        const before = f.value;
        const now = draft[f.field];
        const plain = typeof before === 'string';
        const changed = plain
          ? { it: now.it !== before ? now.it : undefined }
          : { it: now.it !== (before?.it ?? '') ? now.it : undefined, en: now.en !== (before?.en ?? '') ? now.en : undefined };
        if (changed.it !== undefined || ('en' in changed && changed.en !== undefined)) {
          await content.saveText(datasetId, targetKind, targetId, f.field, changed);
        }
      }
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <EditChip label={t.editTexts} onPress={start} />
      <Sheet visible={open} title={title} onClose={() => setOpen(false)}>
        <Body muted style={{ fontSize: 15 }}>{t.editTextsHint}</Body>
        {fields.map((f) => (
          <Card key={f.field} style={{ gap: spacing.sm }}>
            <Body style={{ fontWeight: '700' }}>{f.label}</Body>
            <Input
              label={t.editItalian}
              value={draft[f.field]?.it ?? ''}
              multiline={f.multiline}
              onChangeText={(it) => setDraft({ ...draft, [f.field]: { ...draft[f.field], it } })}
            />
            {typeof f.value === 'string' ? null : (
              <Input
                label={t.editEnglish}
                value={draft[f.field]?.en ?? ''}
                multiline={f.multiline}
                onChangeText={(en) => setDraft({ ...draft, [f.field]: { ...draft[f.field], en } })}
              />
            )}
          </Card>
        ))}
        {error ? <Body style={{ color: c.draftText }}>{error}</Body> : null}
        <AppButton label={busy ? t.saving : t.save} disabled={busy} onPress={save} />
        <AppButton variant="ghost" label={t.cancel} onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

/** "Add photo" button + form: picks a photo, asks caption, author and licence, uploads it. */
export function AddPhoto({ datasetId, targetKind, targetId }: { datasetId: string; targetKind: ImageTargetKind; targetId: string }) {
  const { t } = useI18n();
  const content = useContent();
  const { user } = useAccount();
  const c = usePalette();
  const [uri, setUri] = useState<string | null>(null);
  const [captionIt, setCaptionIt] = useState('');
  const [captionEn, setCaptionEn] = useState('');
  const [author, setAuthor] = useState('');
  const [licence, setLicence] = useState<string>(t.licenceOptions[0]);
  const [owned, setOwned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!content.editing) return null;

  const pick = async (camera: boolean) => {
    setError(null);
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(t.photoPermissionDenied);
      return;
    }
    const res = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    setUri(res.assets[0].uri);
    setCaptionIt('');
    setCaptionEn('');
    setAuthor(user?.displayName ?? '');
    setLicence(t.licenceOptions[0]);
    setOwned(false);
  };

  const upload = async () => {
    if (!uri) return;
    if (!author.trim() || !licence.trim() || !owned) {
      setError(t.photoMissingRights);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await content.addPhoto(datasetId, targetKind, targetId, uri, {
        caption: captionIt.trim() || captionEn.trim() ? { it: captionIt.trim() || captionEn.trim(), ...(captionEn.trim() ? { en: captionEn.trim() } : {}) } : undefined,
        author,
        licence,
      });
      setUri(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <EditChip label={t.addPhotoGallery} onPress={() => pick(false)} />
        <EditChip label={t.addPhotoCamera} onPress={() => pick(true)} />
      </View>
      {error && !uri ? <Body style={{ color: c.draftText }}>{error}</Body> : null}
      <Sheet visible={!!uri} title={t.addPhotoTitle} onClose={() => setUri(null)}>
        <Input label={t.photoCaptionIt} value={captionIt} onChangeText={setCaptionIt} />
        <Input label={t.photoCaptionEn} value={captionEn} onChangeText={setCaptionEn} />
        <Input label={t.photoAuthor} value={author} onChangeText={setAuthor} />
        <Body muted style={{ fontSize: 15 }}>{t.photoLicence}</Body>
        <View style={{ gap: spacing.xs }}>
          {t.licenceOptions.map((opt) => (
            <Pressable
              key={opt}
              accessibilityRole="radio"
              accessibilityState={{ checked: licence === opt }}
              onPress={() => setLicence(opt)}
              style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
            >
              <Text style={{ color: c.primary, fontSize: 20 }}>{licence === opt ? '◉' : '○'}</Text>
              <Text style={{ color: c.text, fontSize: 16, flex: 1 }}>{opt}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: owned }}
          onPress={() => setOwned(!owned)}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
        >
          <Text style={{ color: c.primary, fontSize: 22 }}>{owned ? '☑' : '☐'}</Text>
          <Text style={{ color: c.text, fontSize: 16, flex: 1 }}>{t.photoRightsConfirm}</Text>
        </Pressable>
        {error ? <Body style={{ color: c.draftText }}>{error}</Body> : null}
        <AppButton label={busy ? t.uploading : t.uploadPhoto} disabled={busy} onPress={upload} />
        <AppButton variant="ghost" label={t.cancel} onPress={() => setUri(null)} />
      </Sheet>
    </>
  );
}

/** Edit-mode switch for reviewers, shown on the home screen. */
export function EditModeCard() {
  const { t } = useI18n();
  const content = useContent();
  if (!content.canEdit) return null;
  return (
    <Card tone="alt" style={{ gap: spacing.sm }}>
      <Body style={{ fontWeight: '700' }}>{content.editing ? t.editModeOn : t.editModeOff}</Body>
      <Body muted style={{ fontSize: 15 }}>{t.editModeHint}</Body>
      <AppButton variant={content.editing ? 'secondary' : 'primary'} label={content.editing ? t.editModeStop : t.editModeStart} onPress={() => content.setEditing(!content.editing)} />
      {content.loadError ? <Body muted style={{ fontSize: 14 }}>{t.contentOffline}</Body> : null}
    </Card>
  );
}

import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useContent } from '../hooks/ContentProvider';
import { useI18n } from '../hooks/useI18n';
import { ALL_DATASETS } from '../services/datasets';
import { GLOSSARY_DATASET_ID } from '../engine/overlay';
import { AppButton, Body, Card, Heading } from './ui';
import { radius, spacing, TOUCH, usePalette } from '../theme/colors';

/**
 * Admins publish a key (and the glossary) to everyone. The server refuses
 * unless the admin confirms the rights holder's authorisation.
 */
function PublishRow({ id, title }: { id: string; title: string }) {
  const { t } = useI18n();
  const c = usePalette();
  const content = useContent();
  const [rights, setRights] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const published = content.published.includes(id);

  const run = async (validated: boolean) => {
    if (validated && (!rights || !note.trim())) {
      setError(t.publishNeedsRights);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await content.setValidated(id, validated, validated ? { confirmed: true, note: note.trim() } : undefined);
      setRights(false);
      setNote('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: spacing.sm }}>
      <Body style={{ fontWeight: '700' }}>{title}</Body>
      <Body muted>{published ? t.publishedLabel : t.notPublishedLabel}</Body>
      {published ? (
        <AppButton variant="secondary" disabled={busy} label={t.unpublishButton} onPress={() => run(false)} />
      ) : (
        <>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: rights }}
            onPress={() => setRights(!rights)}
            style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
          >
            <Text style={{ color: c.primary, fontSize: 22 }}>{rights ? '☑' : '☐'}</Text>
            <Text style={{ color: c.text, fontSize: 16, flex: 1 }}>{t.publishRightsConfirm}</Text>
          </Pressable>
          <TextInput
            accessibilityLabel={t.publishRightsNote}
            placeholder={t.publishRightsNote}
            placeholderTextColor={c.textMuted}
            value={note}
            onChangeText={setNote}
            style={{ minHeight: TOUCH, fontSize: 16, color: c.text, backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md }}
          />
          <AppButton disabled={busy} label={t.publishButton} onPress={() => run(true)} />
        </>
      )}
      {error ? <Body style={{ color: c.draftText }}>{error}</Body> : null}
    </Card>
  );
}

export function PublishPanel() {
  const { t, l } = useI18n();
  const content = useContent();
  if (!content.canPublish) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      <Heading>{t.publishTitle}</Heading>
      <Body muted>{t.publishHint}</Body>
      {ALL_DATASETS.filter((d) => d.status !== 'synthetic').map((d) => (
        <PublishRow key={d.id} id={d.id} title={l(d.title)} />
      ))}
      <PublishRow id={GLOSSARY_DATASET_ID} title={t.glossary} />
    </View>
  );
}

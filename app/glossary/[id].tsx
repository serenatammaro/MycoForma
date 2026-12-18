import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Body, Heading, Screen, StatusBadge, Title } from '../../components/ui';
import { useContent } from '../../hooks/ContentProvider';
import { OptionalImages } from '../../components/OptionalImages';
import { AddPhoto, EditTexts } from '../../components/EditTools';
import { GLOSSARY_DATASET_ID } from '../../engine';
import { useI18n } from '../../hooks/useI18n';
import { spacing, usePalette } from '../../theme/colors';

export default function GlossaryEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, l } = useI18n();
  const { glossary } = useContent();
  const c = usePalette();
  const entry = glossary.entries.find((e) => e.id === id);
  if (!entry) {
    return (
      <Screen>
        <Body>{t.noResults}</Body>
      </Screen>
    );
  }
  const related = (entry.related ?? []).map((r) => glossary.entries.find((e) => e.id === r)).filter((e) => !!e);
  return (
    <Screen>
      <Stack.Screen options={{ title: l(entry.term) }} />
      <Title>{l(entry.term)}</Title>
      <StatusBadge status={entry.status} />
      <Body style={{ fontSize: 20, lineHeight: 30 }}>{l(entry.definition)}</Body>
      <OptionalImages ids={entry.images} catalogue={glossary.images} />
      <EditTexts
        datasetId={GLOSSARY_DATASET_ID}
        targetKind="glossary"
        targetId={entry.id}
        title={l(entry.term)}
        fields={[
          { field: 'term', label: t.fieldTerm, value: entry.term },
          { field: 'definition', label: t.fieldDefinition, value: entry.definition, multiline: true },
        ]}
      />
      <AddPhoto datasetId={GLOSSARY_DATASET_ID} targetKind="glossary" targetId={entry.id} />
      {related.length ? (
        <>
          <Heading>{t.related}</Heading>
          <View style={{ gap: spacing.xs }}>
            {related.map((r) => (
              <Pressable key={r!.id} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => router.replace({ pathname: '/glossary/[id]', params: { id: r!.id } })}>
                <Text style={{ color: c.primary, fontSize: 18, textDecorationLine: 'underline' }}>{l(r!.term)}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

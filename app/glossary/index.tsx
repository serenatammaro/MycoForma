import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Card, Screen } from '../../components/ui';
import { useContent } from '../../hooks/ContentProvider';
import { searchGlossary } from '../../services/glossarySearch';
import { useI18n } from '../../hooks/useI18n';
import { radius, spacing, TOUCH, usePalette } from '../../theme/colors';

export default function GlossaryScreen() {
  const { t, l, locale } = useI18n();
  const { glossary } = useContent();
  const c = usePalette();
  const [query, setQuery] = useState('');
  const entries = useMemo(() => searchGlossary(glossary.entries, query, locale), [glossary, query, locale]);

  return (
    <Screen>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t.searchGlossary}
        placeholderTextColor={c.textMuted}
        accessibilityLabel={t.searchGlossary}
        autoCorrect={false}
        style={{ minHeight: TOUCH, fontSize: 18, color: c.text, backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md }}
      />
      {glossary.status !== 'validated' ? <Body muted style={{ fontSize: 14 }}>{t.draftContentWarning}</Body> : null}
      {entries.length === 0 ? <Body muted>{t.noResults}</Body> : null}
      {entries.map((e) => (
        <Pressable key={e.id} accessibilityRole="link" onPress={() => router.push({ pathname: '/glossary/[id]', params: { id: e.id } })}>
          <Card style={{ gap: 4 }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{l(e.term)}</Text>
            <View>
              <Body muted numberOfLines={2}>
                {l(e.definition)}
              </Body>
            </View>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

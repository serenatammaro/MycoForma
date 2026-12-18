import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useContent } from '../hooks/ContentProvider';
import { useI18n } from '../hooks/useI18n';
import { radius, spacing, usePalette } from '../theme/colors';

/** Chips linking to glossary entries. Renders nothing if no ids resolve. */
export function GlossaryLinks({ ids }: { ids?: string[] }) {
  const { t, l } = useI18n();
  const { glossary } = useContent();
  const c = usePalette();
  const entries = [...new Set(ids ?? [])]
    .map((id) => glossary.entries.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => !!e);
  if (!entries.length) return null;
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ color: c.textMuted, fontSize: 14 }}>{t.terms}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {entries.map((e) => (
          <Pressable
            key={e.id}
            accessibilityRole="link"
            accessibilityLabel={`${t.glossary}: ${l(e.term)}`}
            onPress={() => router.push({ pathname: '/glossary/[id]', params: { id: e.id } })}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: c.accent, backgroundColor: c.surfaceAlt }}
          >
            <Text style={{ color: c.text, fontSize: 16 }}>📖 {l(e.term)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

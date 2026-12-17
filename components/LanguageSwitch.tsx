import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ENABLED_LOCALES } from '../locales';
import { useI18n } from '../hooks/useI18n';
import { radius, usePalette } from '../theme/colors';

/** Segmented IT / EN control. `onHeader` uses the header colours. */
export function LanguageSwitch({ onHeader = false }: { onHeader?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const c = usePalette();
  const fg = onHeader ? c.onPrimary : c.primary;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t.language} style={{ flexDirection: 'row', borderWidth: 1, borderColor: fg, borderRadius: radius.sm, overflow: 'hidden' }}>
      {ENABLED_LOCALES.map((l) => {
        const active = l === locale;
        return (
          <Pressable
            key={l}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t.languageNames[l]}
            onPress={() => setLocale(l)}
            style={{ minWidth: 44, minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: active ? fg : 'transparent' }}
          >
            <Text style={{ color: active ? (onHeader ? c.primary : c.onPrimary) : fg, fontWeight: '700', fontSize: 15 }}>{l.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

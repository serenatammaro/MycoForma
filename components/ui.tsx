import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { font, radius, spacing, TOUCH, usePalette } from '../theme/colors';
import type { ValidationStatus } from '../types/key';
import { useI18n } from '../hooks/useI18n';

/** Scrollable page with a readable max width on large/web screens. */
export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const c = usePalette();
  const inner = <View style={styles.inner}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['bottom', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        <View style={styles.scroll}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

export function Title(props: TextProps) {
  const c = usePalette();
  return <Text accessibilityRole="header" {...props} style={[{ color: c.text, fontSize: font.title, fontWeight: '700' }, props.style]} />;
}

export function Heading(props: TextProps) {
  const c = usePalette();
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[{ color: c.text, fontSize: 21, fontWeight: '700', marginTop: spacing.md, marginBottom: spacing.sm }, props.style]}
    />
  );
}

export function Body(props: TextProps & { muted?: boolean }) {
  const c = usePalette();
  return <Text {...props} style={[{ color: props.muted ? c.textMuted : c.text, fontSize: font.body, lineHeight: 26 }, props.style]} />;
}

export function Card({ children, style, tone = 'surface' }: { children: React.ReactNode; style?: ViewStyle; tone?: 'surface' | 'alt' | 'warning' }) {
  const c = usePalette();
  const bg = tone === 'warning' ? c.warningBg : tone === 'alt' ? c.surfaceAlt : c.surface;
  return <View style={[{ backgroundColor: bg, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: c.border }, style]}>{children}</View>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export function AppButton({
  label,
  variant = 'primary',
  hint,
  style,
  ...rest
}: PressableProps & { label: string; variant?: ButtonVariant; hint?: string; style?: ViewStyle }) {
  const c = usePalette();
  const bg = variant === 'primary' ? c.primary : variant === 'secondary' ? c.surfaceAlt : 'transparent';
  const fg = variant === 'primary' ? c.onPrimary : variant === 'secondary' ? c.text : c.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: variant === 'ghost' ? 'transparent' : c.border, opacity: pressed ? 0.75 : rest.disabled ? 0.5 : 1 },
        style,
      ]}
    >
      <Text style={{ color: fg, fontSize: font.button, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
      {hint ? <Text style={{ color: fg, fontSize: font.small, textAlign: 'center', opacity: 0.85, marginTop: 2 }}>{hint}</Text> : null}
    </Pressable>
  );
}

export function StatusBadge({ status }: { status: ValidationStatus }) {
  const c = usePalette();
  const { t } = useI18n();
  if (status === 'validated') return null;
  const label = status === 'synthetic' ? t.syntheticBadge : t.draftBadge;
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: c.draftBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm }}>
      <Text style={{ color: c.draftText, fontWeight: '700', fontSize: 13, letterSpacing: 0.5 }}>{label}</Text>
    </View>
  );
}

export function DisclaimerCard() {
  const { t } = useI18n();
  const c = usePalette();
  return (
    <Card tone="warning" style={{ marginVertical: spacing.md }}>
      <Text accessibilityRole="text" style={{ color: c.warningText, fontSize: font.small + 1, lineHeight: 23 }}>
        ⚠︎ {t.disclaimer}
      </Text>
    </Card>
  );
}

export const Gap = ({ size = spacing.md }: { size?: number }) => <View style={{ height: size }} />;

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: spacing.md, alignItems: 'center' },
  inner: { width: '100%', maxWidth: 720, gap: spacing.sm },
  button: {
    minHeight: TOUCH,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    justifyContent: 'center',
    borderWidth: 1,
  },
});

import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { AnsweredCharacteristic } from '../engine';
import { useI18n } from '../hooks/useI18n';
import { spacing, usePalette } from '../theme/colors';
import { AppButton } from './ui';

/** List of answers given so far. Collapsible; optionally offers "Modifica" per step. */
export function AnswerSummary({
  items,
  collapsible = true,
  onEdit,
}: {
  items: AnsweredCharacteristic[];
  collapsible?: boolean;
  onEdit?: (stepIndex: number) => void;
}) {
  const { t, l } = useI18n();
  const c = usePalette();
  const [open, setOpen] = useState(!collapsible);
  if (!items.length) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      {collapsible ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: c.primary, fontSize: 17, fontWeight: '600' }}>
            {open ? '▾ ' + t.hideSummary : '▸ ' + t.showSummary} ({items.length})
          </Text>
        </Pressable>
      ) : null}
      {open
        ? items.map((it) => (
            <View key={it.stepIndex} style={{ borderLeftWidth: 3, borderLeftColor: it.unknown ? c.warningText : c.accent, paddingLeft: spacing.sm, gap: 2 }}>
              <Text style={{ color: c.textMuted, fontSize: 15 }}>
                {it.stepIndex + 1}. {l(it.question)}
              </Text>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '600' }}>
                {it.unknown ? t.dontKnow : l(it.option?.characteristic ?? it.option?.label)}
              </Text>
              {onEdit ? <AppButton variant="ghost" label={t.edit} onPress={() => onEdit(it.stepIndex)} style={{ alignSelf: 'flex-start', minHeight: 44 }} /> : null}
            </View>
          ))
        : null}
    </View>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { AppButton, Body, Card, Screen, StatusBadge } from '../components/ui';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import type { HistoryEntry } from '../services/historyStore';
import { radius, spacing, usePalette } from '../theme/colors';

function Entry({ entry, userId, onChange }: { entry: HistoryEntry; userId: string; onChange: (e: HistoryEntry[]) => void }) {
  const { t, l, locale } = useI18n();
  const c = usePalette();
  const { historyStore } = useAccount();
  const [note, setNote] = useState(entry.note ?? '');
  const date = new Date(entry.finishedAt).toLocaleString(locale === 'en' ? 'en-GB' : 'it-IT', { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <Card style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.textMuted, fontSize: 15 }}>{date}</Text>
        <StatusBadge status={entry.datasetStatus} />
      </View>
      <Text style={{ color: c.text, fontSize: 19, fontWeight: '700' }}>
        {entry.outcome === 'result' ? `${t.historyCompatible}: ${entry.compatibleGroups.join(', ')}` : t.inconclusiveTitle}
      </Text>
      {entry.characteristics.map((ch, i) => (
        <Body key={i} muted style={{ fontSize: 16 }}>
          • {typeof ch === 'string' ? ch : l(ch)}
        </Body>
      ))}
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t.historyNote}
        placeholderTextColor={c.textMuted}
        accessibilityLabel={t.historyNote}
        multiline
        style={{ minHeight: 48, fontSize: 16, color: c.text, borderColor: c.border, borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm }}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <AppButton variant="secondary" style={{ flex: 1 }} label={t.saveNote} onPress={async () => onChange(await historyStore.updateNote(userId, entry.id, note))} />
        <AppButton variant="ghost" style={{ flex: 1 }} label={t.deleteEntry} onPress={async () => onChange(await historyStore.remove(userId, entry.id))} />
      </View>
    </Card>
  );
}

export default function HistoryScreen() {
  const { t } = useI18n();
  const a = useAccount();
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const userId = a.user?.id;

  const { historyStore } = a;
  const load = useCallback(async () => {
    // Online history needs a connection: show an empty list rather than an error.
    if (userId) setEntries(await historyStore.list(userId).catch(() => []));
  }, [userId, historyStore]);
  useEffect(() => {
    load();
  }, [load]);

  if (!a.ready) return null;
  if (!a.user) return <Redirect href="/account" />;
  if (!a.entitlements.has('history')) {
    return (
      <Screen>
        <Body>{t.historyLocked}</Body>
      </Screen>
    );
  }
  return (
    <Screen>
      <Body muted style={{ fontSize: 15 }}>{t.limitationsBody}</Body>
      {entries && entries.length === 0 ? <Body>{t.historyEmpty}</Body> : null}
      {entries?.map((e) => <Entry key={e.id} entry={e} userId={a.user!.id} onChange={setEntries} />)}
    </Screen>
  );
}

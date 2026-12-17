import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { AppButton, Body, Card, Gap, Screen, StatusBadge } from '../components/ui';
import { GlossaryLinks } from '../components/GlossaryLinks';
import { OptionalImages } from '../components/OptionalImages';
import { AnswerSummary } from '../components/AnswerSummary';
import { useIdentification } from '../hooks/IdentificationProvider';
import { useI18n } from '../hooks/useI18n';
import { summarize } from '../engine';
import { font, spacing, usePalette } from '../theme/colors';

export default function Identify() {
  const { t, l } = useI18n();
  const c = usePalette();
  const id = useIdentification();
  const [askingUnknown, setAskingUnknown] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const pos = id.position;

  useEffect(() => setAskingUnknown(false), [pos?.kind === 'question' ? pos.node.id : null]);

  useEffect(() => {
    if (pos && pos.kind !== 'question') router.replace('/result');
  }, [pos]);

  const summary = useMemo(() => (id.dataset && id.session ? summarize(id.dataset, id.session) : []), [id.dataset, id.session]);

  if (!id.ready) return null;
  if (!id.dataset || !id.session || !pos) return <Redirect href="/" />;
  if (pos.kind !== 'question') return null;

  const q = pos.node;
  const optionGlossary = q.options.flatMap((o) => o.glossary ?? []);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.textMuted, fontSize: 16, fontWeight: '600' }}>{t.questionNumber(pos.number)}</Text>
        <StatusBadge status={q.status} />
      </View>

      <Text accessibilityRole="header" style={{ color: c.text, fontSize: font.question, fontWeight: '700', lineHeight: 34 }}>
        {l(q.question)}
      </Text>
      {q.help ? <Body muted>{l(q.help)}</Body> : null}

      <OptionalImages ids={q.images} catalogue={id.dataset.images} />

      <Gap size={spacing.sm} />
      {askingUnknown ? (
        <Card tone="alt" style={{ gap: spacing.sm }}>
          <Body style={{ fontWeight: '700' }}>{t.unknownTitle}</Body>
          {q.howToObserve ? (
            <>
              <Body muted>{t.howToObserve}:</Body>
              <Body>{l(q.howToObserve)}</Body>
            </>
          ) : null}
          <Body muted>{t.unknownBody}</Body>
          <AppButton label={t.tryAgain} onPress={() => setAskingUnknown(false)} />
          <AppButton variant="secondary" label={t.stopInconclusive} onPress={id.answerUnknown} />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {q.options.map((o) => (
            <View key={o.id} style={{ gap: spacing.xs }}>
              <AppButton label={l(o.label)} hint={o.description ? l(o.description) : undefined} onPress={() => id.answer(o.id)} />
              <OptionalImages ids={o.images} catalogue={id.dataset!.images} />
            </View>
          ))}
          <AppButton variant="secondary" label={t.dontKnow} onPress={() => setAskingUnknown(true)} />
        </View>
      )}

      <Gap size={spacing.sm} />
      <GlossaryLinks ids={[...(q.glossary ?? []), ...optionGlossary]} />

      <Gap size={spacing.sm} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <AppButton variant="secondary" style={{ flex: 1 }} label={t.back} disabled={id.session.steps.length === 0} onPress={id.goBack} />
        <AppButton variant="ghost" style={{ flex: 1 }} label={t.restart} onPress={() => setConfirmRestart(true)} />
      </View>
      {confirmRestart ? (
        <Card tone="warning" style={{ gap: spacing.sm }}>
          <Body>{t.restartConfirm}</Body>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <AppButton variant="secondary" style={{ flex: 1 }} label={t.cancel} onPress={() => setConfirmRestart(false)} />
            <AppButton
              style={{ flex: 1 }}
              label={t.confirm}
              onPress={() => {
                setConfirmRestart(false);
                id.restart();
              }}
            />
          </View>
        </Card>
      ) : null}

      <AnswerSummary items={summary} />
    </Screen>
  );
}

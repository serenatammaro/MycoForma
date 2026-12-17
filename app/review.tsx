import React, { useMemo } from 'react';
import { Redirect, router } from 'expo-router';
import { Body, Screen } from '../components/ui';
import { AnswerSummary } from '../components/AnswerSummary';
import { useIdentification } from '../hooks/IdentificationProvider';
import { useI18n } from '../hooks/useI18n';
import { summarize } from '../engine';

/** Review all answers; "Modifica" re-opens that question and invalidates later answers. */
export default function Review() {
  const { t } = useI18n();
  const id = useIdentification();
  const items = useMemo(() => (id.dataset && id.session ? summarize(id.dataset, id.session) : []), [id.dataset, id.session]);
  if (!id.dataset || !id.session) return <Redirect href="/" />;
  return (
    <Screen>
      <Body muted>{t.reviewHint}</Body>
      <AnswerSummary
        items={items}
        collapsible={false}
        onEdit={(i) => {
          id.rewindTo(i);
          router.dismissTo('/identify');
        }}
      />
    </Screen>
  );
}

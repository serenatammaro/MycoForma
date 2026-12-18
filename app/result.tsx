import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { AppButton, Body, Card, DisclaimerCard, Heading, Screen, StatusBadge, Title } from '../components/ui';
import { AnswerSummary } from '../components/AnswerSummary';
import { OptionalImages } from '../components/OptionalImages';
import { AddPhoto, EditTexts } from '../components/EditTools';
import { useIdentification } from '../hooks/IdentificationProvider';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { formatGroupName, getGroup, summarize } from '../engine';
import type { GroupAnnotation, ResultNode, TaxonGroup } from '../types/key';
import { spacing, usePalette } from '../theme/colors';

function GroupCard({ group, annotation }: { group: TaxonGroup; annotation?: GroupAnnotation }) {
  const { t, l } = useI18n();
  const id = useIdentification();
  const c = usePalette();
  const dsId = id.dataset?.id ?? '';
  return (
    <Card style={{ gap: spacing.xs }}>
      <Text style={{ color: c.text, fontSize: 22, fontWeight: '700', fontStyle: group.rank === 'genus' || group.rank === 'species' ? 'italic' : 'normal' }}>
        {formatGroupName(group, annotation)}
      </Text>
      {group.description ? <Body muted>{l(group.description)}</Body> : null}
      <OptionalImages ids={group.images} catalogue={id.dataset?.images} />
      <StatusBadge status={group.status} />
      <EditTexts
        datasetId={dsId}
        targetKind="group"
        targetId={group.id}
        title={group.name}
        fields={[
          { field: 'name', label: t.fieldName, value: group.name },
          { field: 'description', label: t.fieldDescription, value: group.description, multiline: true },
        ]}
      />
      <AddPhoto datasetId={dsId} targetKind="group" targetId={group.id} />
    </Card>
  );
}

function groupsOf(results: ResultNode[], lookup: (id: string) => TaxonGroup | undefined) {
  const ids = [...new Set(results.flatMap((r) => r.groups))];
  return ids.map(lookup).filter((g): g is TaxonGroup => !!g);
}

export default function Result() {
  const { t, l } = useI18n();
  const c = usePalette();
  const id = useIdentification();
  const account = useAccount();
  const pos = id.position;
  const summary = useMemo(() => (id.dataset && id.session ? summarize(id.dataset, id.session) : []), [id.dataset, id.session]);

  if (!id.ready) return null;
  if (!id.dataset || !pos) return <Redirect href="/" />;
  if (pos.kind === 'question') return <Redirect href="/identify" />;

  const ds = id.dataset;
  const lookup = (g: string) => getGroup(ds, g);
  const observed = summary.filter((s) => !s.unknown);
  const unresolved = summary.filter((s) => s.unknown);
  const pending = pos.kind === 'result' && pos.node.pendingTranscription;
  const inconclusive = pos.kind === 'inconclusive' || pending;
  const groups = pos.kind === 'result' ? groupsOf([pos.node], lookup) : [];
  const notExcluded = pos.kind === 'inconclusive' ? groupsOf(pos.stillCompatible, lookup) : [];

  return (
    <Screen>
      <StatusBadge status={ds.status} />
      <Title>{inconclusive ? t.inconclusiveTitle : t.resultsTitle}</Title>

      {inconclusive ? (
        <Card tone="alt" style={{ gap: spacing.sm }}>
          <Body>{pending ? t.pendingTranscription : t.inconclusiveBody}</Body>
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {groups.map((g) => (
            <GroupCard key={g.id} group={g} annotation={pos.kind === 'result' ? pos.node.annotations?.[g.id] : undefined} />
          ))}
          {pos.kind === 'result' && pos.node.note ? <Body muted>{l(pos.node.note)}</Body> : null}
          {pos.kind === 'result' ? (
            <EditTexts
              datasetId={ds.id}
              targetKind="result"
              targetId={pos.node.id}
              title={t.fieldNote}
              fields={[{ field: 'note', label: t.fieldNote, value: pos.node.note, multiline: true }]}
            />
          ) : null}
        </View>
      )}

      {notExcluded.length ? (
        <>
          <Heading>{t.stillCompatible}</Heading>
          <Body muted>{notExcluded.map((g) => formatGroupName(g)).join(', ')}</Body>
        </>
      ) : null}

      <Heading>{t.observed}</Heading>
      {observed.length ? (
        observed.map((s) => (
          <Body key={s.stepIndex}>• {l(s.option?.characteristic ?? s.option?.label)}</Body>
        ))
      ) : (
        <Body muted>—</Body>
      )}

      {unresolved.length ? (
        <>
          <Heading>{t.unresolved}</Heading>
          {unresolved.map((s) => (
            <Body key={s.stepIndex}>• {l(s.question)}</Body>
          ))}
        </>
      ) : null}

      <Heading>{t.limitations}</Heading>
      <Body muted>{t.limitationsBody}</Body>
      <DisclaimerCard />

      {id.savedToHistory ? (
        <Text style={{ color: c.primary, fontWeight: '600' }}>✓ {t.historySaved}</Text>
      ) : !account.user && account.canUseAccounts ? (
        <AppButton variant="ghost" label={t.historyLocked} onPress={() => router.push('/account')} />
      ) : null}

      <AppButton label={t.review} variant="secondary" onPress={() => router.push('/review')} />
      <AppButton
        label={t.newSession}
        onPress={() => {
          id.restart();
          router.replace('/identify');
        }}
      />
      <AppButton
        variant="ghost"
        label={t.home}
        onPress={() => {
          id.discard();
          router.dismissTo('/');
        }}
      />
      <AnswerSummary items={summary} />
    </Screen>
  );
}

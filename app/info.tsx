import React from 'react';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { AppButton, Body, DisclaimerCard, Heading, Screen } from '../components/ui';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useI18n } from '../hooks/useI18n';
import { ALL_DATASETS } from '../services/datasets';
import { useContent } from '../hooks/ContentProvider';
import { APP_ENV } from '../services/appEnv';

export default function Info() {
  const { t, l, locale } = useI18n();
  const { glossary } = useContent();
  const status = (s: string) => t.statusLabels[s] ?? s;
  return (
    <Screen>
      <DisclaimerCard />
      <Heading>{t.infoPurposeTitle}</Heading>
      <Body>{t.infoPurpose}</Body>
      <Heading>{t.infoSafetyTitle}</Heading>
      {t.infoSafety.map((line) => (
        <Body key={line}>• {line}</Body>
      ))}
      <Heading>{t.language}</Heading>
      <LanguageSwitch />
      {locale !== 'it' ? <Body muted>{t.infoTranslationNote}</Body> : null}
      <Heading>{t.infoStatusTitle}</Heading>
      {ALL_DATASETS.map((d) => (
        <Body key={d.id} muted>
          • {t.infoDataset(l(d.title), d.version, status(d.status))}
        </Body>
      ))}
      <Body muted>• {t.infoGlossary(glossary.version, status(glossary.status))}</Body>
      <Body muted>{t.infoApp(Constants.expoConfig?.version ?? '', APP_ENV)}</Body>
      <Heading>{t.infoPrivacyTitle}</Heading>
      <Body muted>{t.infoPrivacy}</Body>
      <AppButton variant="secondary" label={t.privacyPolicy} onPress={() => router.push('/privacy')} />
    </Screen>
  );
}

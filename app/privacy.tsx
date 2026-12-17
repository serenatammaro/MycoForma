import React from 'react';
import { Body, Heading, Screen, Title } from '../components/ui';
import { useI18n } from '../hooks/useI18n';
import { PRIVACY_CONTACT, PRIVACY_POLICY } from '../locales/privacy';

/** Privacy policy, also reachable on the web at /privacy for the store listings. */
export default function PrivacyScreen() {
  const { locale } = useI18n();
  const p = PRIVACY_POLICY[locale];
  return (
    <Screen>
      <Title>{p.title}</Title>
      <Body muted>{p.updated}</Body>
      {p.sections.map((s) => (
        <React.Fragment key={s.title}>
          <Heading>{s.title}</Heading>
          {s.body.map((line) => (
            <Body key={line}>{line}</Body>
          ))}
        </React.Fragment>
      ))}
      {PRIVACY_CONTACT ? (
        <>
          <Heading>{locale === 'it' ? 'Contatti' : 'Contact'}</Heading>
          <Body>{PRIVACY_CONTACT}</Body>
        </>
      ) : null}
    </Screen>
  );
}

import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, Body, Card, DisclaimerCard, Gap, Heading, StatusBadge, Screen, Title } from '../components/ui';
import { useIdentification } from '../hooks/IdentificationProvider';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { radius, spacing, usePalette } from '../theme/colors';

function LogoPlaceholder() {
  const c = usePalette();
  return (
    <View
      accessibilityLabel="Logo MycoForma"
      style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}
    >
      <Text style={{ fontSize: 44, color: c.onPrimary }} accessibilityElementsHidden>
        M
      </Text>
    </View>
  );
}

export default function Home() {
  const { t, l } = useI18n();
  const c = usePalette();
  const id = useIdentification();
  const account = useAccount();

  return (
    <Screen>
      <Gap />
      <LogoPlaceholder />
      <Title style={{ textAlign: 'center' }}>{t.appName}</Title>
      <Text style={{ textAlign: 'center', color: c.primary, fontSize: 18, fontStyle: 'italic' }}>{t.tagline}</Text>
      <Gap size={spacing.sm} />
      <Body>{t.homeIntro}</Body>

      {id.hasResumable ? <AppButton label={t.resume} hint={id.dataset ? l(id.dataset.title) : undefined} onPress={() => router.push('/identify')} /> : null}

      {id.datasets.length === 0 ? (
        <Card tone="alt">
          <Body>{t.noKeyAvailable}</Body>
        </Card>
      ) : (
        <>
          {id.datasets.length > 1 ? <Heading>{t.chooseKey}</Heading> : null}
          {id.datasets.map((ds) => (
            <View key={ds.id} style={{ gap: spacing.xs }}>
              <AppButton
                variant={id.hasResumable ? 'secondary' : 'primary'}
                label={id.datasets.length > 1 ? `${t.start}: ${l(ds.title)}` : t.start}
                onPress={() => {
                  id.start(ds.id);
                  router.push('/identify');
                }}
              />
              <StatusBadge status={ds.status} />
            </View>
          ))}
        </>
      )}

      <AppButton variant="secondary" label={t.glossary} onPress={() => router.push('/glossary')} />
      <AppButton variant="secondary" label={account.user ? t.history : t.account} onPress={() => router.push(account.user ? '/history' : '/account')} />
      <AppButton variant="ghost" label={t.info} onPress={() => router.push('/info')} />

      {account.user ? (
        <Text style={{ color: c.textMuted, textAlign: 'center' }} onPress={() => router.push('/account')}>
          {t.signedInAs(account.user.displayName)}
        </Text>
      ) : null}

      <View style={{ borderRadius: radius.md }}>
        <DisclaimerCard />
      </View>
    </Screen>
  );
}

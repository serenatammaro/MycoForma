import React, { useEffect, useState } from 'react';
import { Modal, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccountProvider } from '../hooks/AccountProvider';
import { ContentProvider } from '../hooks/ContentProvider';
import { IdentificationProvider } from '../hooks/IdentificationProvider';
import { LocaleProvider, useI18n } from '../hooks/useI18n';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { deviceStorage } from '../services/storage';
import { registerServiceWorker } from '../services/offline';
import { usePalette, spacing } from '../theme/colors';
import { AppButton, Body, Card, Title } from '../components/ui';

const DISCLAIMER_KEY = 'mycoforma.disclaimer-accepted.v1';

function DisclaimerGate() {
  const { t } = useI18n();
  const c = usePalette();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    deviceStorage.getItem(DISCLAIMER_KEY).then((v) => setVisible(v !== 'yes'));
  }, []);
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: spacing.md }}>
        <Card style={{ maxWidth: 560, width: '100%', alignSelf: 'center', gap: spacing.md, backgroundColor: c.surface }}>
          <Title>{t.disclaimerTitle}</Title>
          <Body>{t.disclaimer}</Body>
          <AppButton
            label={t.disclaimerAccept}
            onPress={async () => {
              await deviceStorage.setItem(DISCLAIMER_KEY, 'yes');
              setVisible(false);
            }}
          />
        </Card>
      </View>
    </Modal>
  );
}

export default function RootLayout() {
  return (
    <LocaleProvider>
      <AppShell />
    </LocaleProvider>
  );
}

function AppShell() {
  const c = usePalette();
  const { t } = useI18n();
  useEffect(() => {
    if (Platform.OS === 'web') registerServiceWorker();
  }, []);
  return (
    <SafeAreaProvider>
      <AccountProvider>
        <ContentProvider>
        <IdentificationProvider>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: c.primary },
              headerTintColor: c.onPrimary,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: c.background },
              headerRight: () => <LanguageSwitch onHeader />,
            }}
          >
            <Stack.Screen name="index" options={{ title: t.appName }} />
            <Stack.Screen name="keys" options={{ title: t.chooseKey }} />
            <Stack.Screen name="identify" options={{ title: t.start }} />
            <Stack.Screen name="result" options={{ title: t.resultsTitle }} />
            <Stack.Screen name="review" options={{ title: t.reviewTitle }} />
            <Stack.Screen name="glossary/index" options={{ title: t.glossary }} />
            <Stack.Screen name="glossary/[id]" options={{ title: t.glossary }} />
            <Stack.Screen name="info" options={{ title: t.info }} />
            <Stack.Screen name="account" options={{ title: t.account }} />
            <Stack.Screen name="history" options={{ title: t.history }} />
            <Stack.Screen name="plans" options={{ title: t.plans }} />
            <Stack.Screen name="admin" options={{ title: t.adminTitle }} />
            <Stack.Screen name="privacy" options={{ title: t.privacyPolicy }} />
          </Stack>
          <DisclaimerGate />
        </IdentificationProvider>
        </ContentProvider>
      </AccountProvider>
    </SafeAreaProvider>
  );
}

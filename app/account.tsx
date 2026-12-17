import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, Body, Card, Heading, Screen, Title } from '../components/ui';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { getPlan } from '../services/plans';
import { radius, spacing, TOUCH, usePalette } from '../theme/colors';

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const c = usePalette();
  return (
    <View style={{ gap: 4 }}>
      <Body muted style={{ fontSize: 15 }}>
        {props.label}
      </Body>
      <TextInput
        accessibilityLabel={props.label}
        placeholderTextColor={c.textMuted}
        autoCapitalize="none"
        {...props}
        style={{ minHeight: TOUCH, fontSize: 18, color: c.text, backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md }}
      />
    </View>
  );
}

export default function AccountScreen() {
  const { t, l } = useI18n();
  const c = usePalette();
  const a = useAccount();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!a.ready) return null;

  if (!a.canUseAccounts) {
    return (
      <Screen>
        <Body>{t.accountsUnavailable}</Body>
        <Body muted>{t.accountOptional}</Body>
      </Screen>
    );
  }

  if (a.user) {
    return (
      <Screen>
        <Title>{a.user.displayName}</Title>
        <Body muted>{a.user.email}</Body>
        <Card tone="alt">
          <Body muted>{t.currentPlan}</Body>
          <Body style={{ fontWeight: '700' }}>{l(getPlan(a.planId).name)}</Body>
        </Card>
        <AppButton label={t.history} onPress={() => router.push('/history')} />
        <AppButton variant="secondary" label={t.plans} onPress={() => router.push('/plans')} />
        <AppButton variant="ghost" label={t.signOut} onPress={a.signOut} />
        {confirmDelete ? (
          <Card tone="alt" style={{ gap: 8 }}>
            <Body>{t.deleteAccountConfirm}</Body>
            <AppButton label={t.deleteAccountYes} onPress={() => a.deleteAccount().then(() => setConfirmDelete(false))} />
            <AppButton variant="ghost" label={t.cancel} onPress={() => setConfirmDelete(false)} />
          </Card>
        ) : (
          <AppButton variant="ghost" label={t.deleteAccount} onPress={() => setConfirmDelete(true)} />
        )}
        {a.isDevProvider ? <Body muted style={{ fontSize: 14 }}>{t.devAuthNotice}</Body> : null}
      </Screen>
    );
  }

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signIn') await a.signIn(email, password);
      else await a.signUp(email, password, name);
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError((code && t.authErrors[code]) || (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title>{mode === 'signIn' ? t.signIn : t.signUp}</Title>
      <Body muted>{t.accountOptional}</Body>
      <Body muted>{t.historyLocked}</Body>
      {mode === 'signUp' ? <Field label={t.displayName} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" /> : null}
      <Field label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      <Field
        label={t.password}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
        textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
      />
      {error ? (
        <Body accessibilityLiveRegion="polite" style={{ color: c.draftText }}>
          {error}
        </Body>
      ) : null}
      <AppButton label={mode === 'signIn' ? t.signIn : t.signUp} disabled={busy} onPress={submit} />
      <AppButton variant="ghost" label={mode === 'signIn' ? t.noAccount : t.haveAccount} onPress={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')} />
      {a.isDevProvider ? <Body muted style={{ fontSize: 14 }}>{t.devAuthNotice}</Body> : null}
      <Heading> </Heading>
    </Screen>
  );
}

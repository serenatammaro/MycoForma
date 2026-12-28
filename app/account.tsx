import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, Body, Card, Heading, Screen, Title } from '../components/ui';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { getPlan } from '../services/plans';
import { canSeeDrafts, isAdmin } from '../services/roles';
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

function CodeField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (v: string) => void }) {
  return (
    <Field
      label={label}
      value={value}
      onChangeText={(v) => onChangeText(v.replace(/\D/g, ''))}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={10}
    />
  );
}

/** Shared state for a form: busy flag, error and notice, and a wrapper that maps errors to text. */
function useForm() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>, onError?: (code: string | undefined) => boolean) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (onError?.(code)) return;
      setError((code && t.authErrors[code]) || (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, notice, setNotice, run };
}

function Messages({ error, notice }: { error: string | null; notice: string | null }) {
  const c = usePalette();
  return (
    <>
      {notice ? (
        <Card tone="alt">
          <Body accessibilityLiveRegion="polite">{notice}</Body>
        </Card>
      ) : null}
      {error ? (
        <Body accessibilityLiveRegion="polite" style={{ color: c.draftText }}>
          {error}
        </Body>
      ) : null}
    </>
  );
}

/** Change email (codes to the new and the current address) and change password. */
function SecuritySettings() {
  const { t } = useI18n();
  const a = useAccount();
  const f = useForm();
  const [open, setOpen] = useState<'none' | 'email' | 'password'>('none');
  const [newEmail, setNewEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [currentCode, setCurrentCode] = useState('');
  const [password, setPassword] = useState('');

  const close = (notice: string | null) => {
    setOpen('none');
    setSent(false);
    setNewEmail('');
    setNewCode('');
    setCurrentCode('');
    setPassword('');
    f.setNotice(notice);
  };

  return (
    <>
      <Messages error={f.error} notice={f.notice} />
      {open === 'email' ? (
        <Card tone="alt" style={{ gap: 8 }}>
          <Heading>{t.changeEmail}</Heading>
          <Field label={t.newEmail} value={newEmail} onChangeText={setNewEmail} keyboardType="email-address" autoComplete="email" editable={!sent} />
          {sent ? (
            <>
              <Body>{t.emailChangeSent}</Body>
              <CodeField label={t.codeNewEmail} value={newCode} onChangeText={setNewCode} />
              <CodeField label={t.codeCurrentEmail} value={currentCode} onChangeText={setCurrentCode} />
              <AppButton
                label={t.confirmCode}
                disabled={f.busy || newCode.length < 6}
                onPress={() =>
                  f.run(async () => {
                    await a.confirmEmailChange(newEmail, newCode, currentCode);
                    close(t.emailChanged);
                  })
                }
              />
            </>
          ) : (
            <AppButton
              label={t.sendCode}
              disabled={f.busy}
              onPress={() =>
                f.run(async () => {
                  await a.requestEmailChange(newEmail);
                  setSent(true);
                })
              }
            />
          )}
          <AppButton variant="ghost" label={t.cancel} onPress={() => close(null)} />
        </Card>
      ) : open === 'password' ? (
        <Card tone="alt" style={{ gap: 8 }}>
          <Heading>{t.changePassword}</Heading>
          <Field label={t.newPassword} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          <AppButton
            label={t.setNewPassword}
            disabled={f.busy}
            onPress={() =>
              f.run(async () => {
                await a.changePassword(password);
                close(t.passwordChanged);
              })
            }
          />
          <AppButton variant="ghost" label={t.cancel} onPress={() => close(null)} />
        </Card>
      ) : (
        <>
          <AppButton variant="secondary" label={t.changeEmail} onPress={() => setOpen('email')} />
          <AppButton variant="secondary" label={t.changePassword} onPress={() => setOpen('password')} />
        </>
      )}
    </>
  );
}

type Mode = 'signIn' | 'signUp' | 'verify' | 'forgot' | 'reset';

export default function AccountScreen() {
  const { t, l } = useI18n();
  const a = useAccount();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const f = useForm();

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
          <Body muted>{t.yourRole}</Body>
          <Body style={{ fontWeight: '700' }}>{t.roleNames[a.user.role] ?? a.user.role}</Body>
        </Card>
        {canSeeDrafts(a.user.role) ? <Body muted>{t.reviewerNotice}</Body> : null}
        {isAdmin(a.user.role) && a.admin ? <AppButton label={t.adminTitle} onPress={() => router.push('/admin')} /> : null}
        <AppButton label={t.history} onPress={() => router.push('/history')} />
        <AppButton variant="secondary" label={t.plans} onPress={() => router.push('/plans')} />
        {a.hasEmailCodes ? <SecuritySettings /> : null}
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

  const go = (m: Mode) => {
    setMode(m);
    setCode('');
    f.setNotice(null);
  };

  const emailField = (
    <Field label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
  );

  if (mode === 'verify') {
    return (
      <Screen>
        <Title>{t.signUp}</Title>
        <Body>{t.confirmEmailSent}</Body>
        <Body muted>{email}</Body>
        <CodeField label={t.codeLabel} value={code} onChangeText={setCode} />
        <Messages error={f.error} notice={f.notice} />
        <AppButton label={t.confirmCode} disabled={f.busy || code.length < 6} onPress={() => f.run(() => a.verifySignUp(email, code))} />
        <AppButton
          variant="secondary"
          label={t.resendCode}
          disabled={f.busy}
          onPress={() =>
            f.run(async () => {
              await a.resendSignUp(email);
              f.setNotice(t.codeResent);
            })
          }
        />
        <AppButton variant="ghost" label={t.backToSignIn} onPress={() => go('signIn')} />
      </Screen>
    );
  }

  if (mode === 'forgot' || mode === 'reset') {
    const sendCode = (then: () => void) =>
      f.run(async () => {
        await a.requestPasswordReset(email);
        then();
      });
    return (
      <Screen>
        <Title>{t.resetTitle}</Title>
        <Body muted>{t.resetIntro}</Body>
        {emailField}
        {mode === 'reset' ? (
          <>
            <CodeField label={t.codeLabel} value={code} onChangeText={setCode} />
            <Field label={t.newPassword} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          </>
        ) : null}
        <Messages error={f.error} notice={f.notice} />
        {mode === 'forgot' ? (
          <AppButton
            label={t.sendCode}
            disabled={f.busy}
            onPress={() =>
              sendCode(() => {
                setMode('reset');
                setPassword('');
                f.setNotice(t.resetCodeSent);
              })
            }
          />
        ) : (
          <>
            <AppButton label={t.setNewPassword} disabled={f.busy || code.length < 6} onPress={() => f.run(() => a.resetPassword(email, code, password))} />
            <AppButton variant="secondary" label={t.resendCode} disabled={f.busy} onPress={() => sendCode(() => f.setNotice(t.codeResent))} />
          </>
        )}
        <AppButton variant="ghost" label={t.backToSignIn} onPress={() => go('signIn')} />
      </Screen>
    );
  }

  const submit = () =>
    f.run(
      () => (mode === 'signIn' ? a.signIn(email, password) : a.signUp(email, password, name)),
      (errCode) => {
        // Online accounts: confirm the address with the emailed code.
        if (errCode === 'CONFIRM_EMAIL' || (errCode === 'EMAIL_NOT_CONFIRMED' && a.hasEmailCodes)) {
          if (errCode === 'EMAIL_NOT_CONFIRMED') a.resendSignUp(email).catch(() => {});
          go('verify');
          return true;
        }
        return false;
      },
    );

  return (
    <Screen>
      <Title>{mode === 'signIn' ? t.signIn : t.signUp}</Title>
      <Body muted>{t.accountOptional}</Body>
      <Body muted>{t.historyLocked}</Body>
      {mode === 'signUp' ? <Field label={t.displayName} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" /> : null}
      {emailField}
      <Field
        label={t.password}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
        textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
      />
      <Messages error={f.error} notice={f.notice} />
      <AppButton label={mode === 'signIn' ? t.signIn : t.signUp} disabled={f.busy} onPress={submit} />
      {mode === 'signIn' && a.hasEmailCodes ? <AppButton variant="ghost" label={t.forgotPassword} onPress={() => go('forgot')} /> : null}
      <AppButton variant="ghost" label={mode === 'signIn' ? t.noAccount : t.haveAccount} onPress={() => go(mode === 'signIn' ? 'signUp' : 'signIn')} />
      {a.isDevProvider ? <Body muted style={{ fontSize: 14 }}>{t.devAuthNotice}</Body> : null}
      <Heading> </Heading>
    </Screen>
  );
}

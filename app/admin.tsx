import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Body, Card, Heading, Screen } from '../components/ui';
import { PublishPanel } from '../components/PublishPanel';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { ROLES, isAdmin } from '../services/roles';
import type { UserAccount, UserRole } from '../types/account';
import { radius, spacing, TOUCH, usePalette } from '../theme/colors';

/** Admins assign roles: mycologists see the draft keys. The server checks the admin role again. */
export default function AdminScreen() {
  const { t } = useI18n();
  const c = usePalette();
  const a = useAccount();
  const [users, setUsers] = useState<UserAccount[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!a.admin) return;
    try {
      setUsers(await a.admin.listUsers());
      setError(null);
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError((code && t.authErrors[code]) || String(e));
    }
  }, [a.admin, t]);

  useEffect(() => {
    load();
  }, [load]);

  if (!a.ready) return null;
  if (!a.user || !isAdmin(a.user.role) || !a.admin) return <Redirect href="/account" />;

  const setRole = async (u: UserAccount, role: UserRole) => {
    if (role === u.role || !a.admin) return;
    try {
      await a.admin.setRole(u.id, role);
      await load();
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError((code && t.authErrors[code]) || String(e));
    }
  };

  const q = query.trim().toLowerCase();
  const shown = (users ?? []).filter((u) => !q || u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q));

  return (
    <Screen>
      <PublishPanel />
      <Heading>{t.adminTitle}</Heading>
      <Body muted>{t.adminIntro}</Body>
      <TextInput
        accessibilityLabel={t.adminSearch}
        placeholder={t.adminSearch}
        placeholderTextColor={c.textMuted}
        autoCapitalize="none"
        value={query}
        onChangeText={setQuery}
        style={{ minHeight: TOUCH, fontSize: 18, color: c.text, backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md }}
      />
      {error ? <Body style={{ color: c.draftText }}>{error}</Body> : null}
      {users && shown.length === 0 ? <Body muted>{t.adminEmpty}</Body> : null}
      {shown.map((u) => (
        <Card key={u.id} style={{ gap: spacing.xs }}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>{u.displayName}</Text>
          <Body muted style={{ fontSize: 15 }}>{u.email}</Body>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
            {ROLES.map((r) => {
              const on = r === u.role;
              const self = u.id === a.user!.id && r !== 'admin';
              return (
                <Pressable
                  key={r}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: self }}
                  disabled={self}
                  onPress={() => setRole(u, r)}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: spacing.md,
                    justifyContent: 'center',
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: on ? c.primary : c.border,
                    backgroundColor: on ? c.primary : 'transparent',
                    opacity: self ? 0.4 : 1,
                  }}
                >
                  <Text style={{ color: on ? c.onPrimary : c.text, fontSize: 16, fontWeight: on ? '700' : '400' }}>{t.roleNames[r]}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ))}
    </Screen>
  );
}

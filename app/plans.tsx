import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, Body, Card, Screen } from '../components/ui';
import { useAccount } from '../hooks/AccountProvider';
import { useI18n } from '../hooks/useI18n';
import { PLANS } from '../services/plans';
import { spacing, usePalette } from '../theme/colors';

export default function PlansScreen() {
  const { t, l } = useI18n();
  const c = usePalette();
  const a = useAccount();

  return (
    <Screen>
      <Body muted>{t.safetyFree}</Body>
      {PLANS.map((p) => {
        const current = p.id === a.planId;
        return (
          <Card key={p.id} tone={current ? 'alt' : 'surface'} style={{ gap: spacing.sm, borderColor: current ? c.primary : c.border }}>
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '700' }}>
              {l(p.name)}
              {current ? `  ·  ${t.currentPlan}` : ''}
            </Text>
            <Body muted>{l(p.description)}</Body>
            {p.id === 'free' && !a.user && a.canUseAccounts ? <AppButton variant="secondary" label={t.signUp} onPress={() => router.push('/account')} /> : null}
            {p.productIds.length > 0 && !current ? (
              a.user && a.canPurchase ? (
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <AppButton style={{ flex: 1 }} label={t.monthly} onPress={() => a.purchase('plus', 'monthly')} />
                  <AppButton style={{ flex: 1 }} label={t.yearly} onPress={() => a.purchase('plus', 'yearly')} />
                </View>
              ) : (
                <Body muted style={{ fontSize: 15 }}>{a.user ? t.purchasesUnavailable : t.historyLocked}</Body>
              )
            ) : null}
            {current && p.productIds.length > 0 && a.canPurchase ? <AppButton variant="ghost" label={t.cancelSubscription} onPress={a.cancelSubscription} /> : null}
          </Card>
        );
      })}
      {a.user && a.canPurchase ? (
        <>
          <AppButton variant="ghost" label={t.restorePurchases} onPress={a.restorePurchases} />
          <Body muted style={{ fontSize: 14 }}>{t.simulatedPurchase}</Body>
        </>
      ) : null}
    </Screen>
  );
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as Crypto from 'expo-crypto';
import type { Entitlement, PlanId, SubscriptionState, UserAccount } from '../types/account';
import { APP_ENV, STORE_BUILD } from '../services/appEnv';
import { accountsEnabled, createLocalAuthProvider, type AuthProvider } from '../services/auth';
import {
  createSimulatedSubscriptionProvider,
  purchasesEnabled,
  type SubscriptionProvider,
} from '../services/subscriptions';
import { currentPlanId, entitlementsFor } from '../services/plans';
import { deviceStorage } from '../services/storage';
import { createHistoryStore } from '../services/historyStore';

/**
 * Wire real providers here once chosen (see docs/ACCOUNTS_AND_SUBSCRIPTIONS.md).
 * The local providers are automatically disabled in production builds.
 */
const authProvider: AuthProvider = createLocalAuthProvider(deviceStorage, (s) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s),
);
const subscriptionProvider: SubscriptionProvider = createSimulatedSubscriptionProvider(deviceStorage);

interface AccountContextValue {
  ready: boolean;
  user: UserAccount | null;
  subscription: SubscriptionState | null;
  planId: PlanId;
  entitlements: Set<Entitlement>;
  canUseAccounts: boolean;
  canPurchase: boolean;
  isDevProvider: boolean;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, displayName: string): Promise<void>;
  signOut(): Promise<void>;
  /** Deletes the account, its history and its (simulated) subscription from this device. */
  deleteAccount(): Promise<void>;
  purchase(plan: 'plus', period: 'monthly' | 'yearly'): Promise<void>;
  restorePurchases(): Promise<void>;
  cancelSubscription(): Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const canUseAccounts = accountsEnabled(APP_ENV, authProvider);
  const canPurchase = canUseAccounts && purchasesEnabled(APP_ENV, subscriptionProvider, STORE_BUILD);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionState | null>(null);

  const loadSubscription = useCallback(
    async (u: UserAccount | null) => setSubscription(u && canPurchase ? await subscriptionProvider.getState(u.id) : null),
    [canPurchase],
  );

  useEffect(() => {
    (async () => {
      const u = canUseAccounts ? await authProvider.getCurrentUser() : null;
      setUser(u);
      await loadSubscription(u);
      setReady(true);
    })();
  }, [canUseAccounts, loadSubscription]);

  const value = useMemo<AccountContextValue>(
    () => ({
      ready,
      user,
      subscription,
      planId: currentPlanId(user, subscription),
      entitlements: entitlementsFor(user, subscription),
      canUseAccounts,
      canPurchase,
      isDevProvider: authProvider.name === 'local-dev',
      async signIn(email, password) {
        const u = await authProvider.signIn({ email, password });
        setUser(u);
        await loadSubscription(u);
      },
      async signUp(email, password, displayName) {
        const u = await authProvider.signUp({ email, password, displayName });
        setUser(u);
        await loadSubscription(u);
      },
      async signOut() {
        await authProvider.signOut();
        setUser(null);
        setSubscription(null);
      },
      async deleteAccount() {
        if (!user) return;
        await createHistoryStore(deviceStorage).clear(user.id);
        await subscriptionProvider.cancel(user.id).catch(() => {});
        await authProvider.deleteAccount();
        setUser(null);
        setSubscription(null);
      },
      async purchase(plan, period) {
        if (!user || !canPurchase) return;
        setSubscription(await subscriptionProvider.purchase(user.id, plan, period));
      },
      async restorePurchases() {
        if (!user || !canPurchase) return;
        setSubscription(await subscriptionProvider.restore(user.id));
      },
      async cancelSubscription() {
        if (!user || !canPurchase) return;
        await subscriptionProvider.cancel(user.id);
        setSubscription(null);
      },
    }),
    [ready, user, subscription, canUseAccounts, canPurchase, loadSubscription],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside <AccountProvider>');
  return ctx;
}

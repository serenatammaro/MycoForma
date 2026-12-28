import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import type { Entitlement, PlanId, SubscriptionState, UserAccount } from '../types/account';
import { APP_ENV, STORE_BUILD } from '../services/appEnv';
import { AuthError, accountsEnabled, createLocalAuthProvider, type AuthProvider } from '../services/auth';
import {
  createSimulatedSubscriptionProvider,
  purchasesEnabled,
  type SubscriptionProvider,
} from '../services/subscriptions';
import { currentPlanId, entitlementsFor } from '../services/plans';
import { deviceStorage } from '../services/storage';
import { createHistoryStore, type HistoryStore } from '../services/historyStore';
import { createContentService, type ContentService } from '../services/contentService';
import {
  createRemoteHistoryStore,
  createSupabase,
  createSupabaseAdminService,
  createSupabaseAuthProvider,
  isSupabaseConfigured,
  readSupabaseConfig,
  type AdminService,
} from '../services/supabase';

/**
 * Online accounts (Supabase) when the project is configured, otherwise the
 * local development accounts, which are switched off in production builds.
 * See docs/ACCOUNTS_AND_SUBSCRIPTIONS.md.
 */
const supabaseConfig = readSupabaseConfig();
const supabase = isSupabaseConfigured(supabaseConfig) ? createSupabase(supabaseConfig, deviceStorage) : null;

const authProvider: AuthProvider = supabase
  ? createSupabaseAuthProvider(supabase)
  : createLocalAuthProvider(deviceStorage, (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s));
const historyStore: HistoryStore = supabase ? createRemoteHistoryStore(supabase) : createHistoryStore(deviceStorage);
const adminService: AdminService | null = supabase ? createSupabaseAdminService(supabase) : null;
const contentService: ContentService | null = supabase ? createContentService(supabase) : null;
const subscriptionProvider: SubscriptionProvider = createSimulatedSubscriptionProvider(deviceStorage);

// Supabase advises refreshing the session only while the app is in the foreground.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

interface AccountContextValue {
  ready: boolean;
  user: UserAccount | null;
  subscription: SubscriptionState | null;
  planId: PlanId;
  entitlements: Set<Entitlement>;
  canUseAccounts: boolean;
  canPurchase: boolean;
  isDevProvider: boolean;
  /** History of the signed-in user (online or on this device, depending on the account type). */
  historyStore: HistoryStore;
  /** Role management, for admins of online accounts. */
  admin: AdminService | null;
  /** Online texts and photos written by reviewers (null without online accounts). */
  content: ContentService | null;
  /** Reloads the account, e.g. to pick up a role assigned by an admin. */
  refresh(): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, displayName: string): Promise<void>;
  signOut(): Promise<void>;
  /** Deletes the account, its history and its (simulated) subscription. */
  deleteAccount(): Promise<void>;
  /** True with online accounts: confirmation, recovery and email change by email code. */
  hasEmailCodes: boolean;
  verifySignUp(email: string, code: string): Promise<void>;
  resendSignUp(email: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(email: string, code: string, newPassword: string): Promise<void>;
  changePassword(newPassword: string): Promise<void>;
  requestEmailChange(newEmail: string): Promise<void>;
  confirmEmailChange(newEmail: string, newCode: string, currentCode?: string): Promise<void>;
  purchase(plan: 'plus', period: 'monthly' | 'yearly'): Promise<void>;
  restorePurchases(): Promise<void>;
  cancelSubscription(): Promise<void>;
}

function codes() {
  if (!authProvider.emailCodes) throw new AuthError('NOT_ALLOWED', 'Not available with local accounts');
  return authProvider.emailCodes;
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

  const refresh = useCallback(async () => {
    const u = canUseAccounts ? await authProvider.getCurrentUser().catch(() => null) : null;
    setUser(u);
    await loadSubscription(u);
  }, [canUseAccounts, loadSubscription]);

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, [refresh]);

  // Pick up a role change when the app comes back to the foreground.
  useEffect(() => {
    if (!supabase) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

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
      historyStore,
      admin: adminService,
      content: contentService,
      refresh,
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
        // Online accounts: the server deletes the history together with the account.
        if (!supabase) await historyStore.clear(user.id);
        await subscriptionProvider.cancel(user.id).catch(() => {});
        await authProvider.deleteAccount();
        setUser(null);
        setSubscription(null);
      },
      hasEmailCodes: !!authProvider.emailCodes,
      async verifySignUp(email, code) {
        const u = await codes().verifySignUp(email, code);
        setUser(u);
        await loadSubscription(u);
      },
      resendSignUp: (email) => codes().resendSignUp(email),
      requestPasswordReset: (email) => codes().requestPasswordReset(email),
      async resetPassword(email, code, newPassword) {
        const u = await codes().resetPassword(email, code, newPassword);
        setUser(u);
        await loadSubscription(u);
      },
      changePassword: (pw) => codes().changePassword(pw),
      requestEmailChange: (email) => codes().requestEmailChange(email),
      async confirmEmailChange(newEmail, newCode, currentCode) {
        if (!user) return;
        setUser(await codes().confirmEmailChange({ currentEmail: user.email, newEmail, newCode, currentCode }));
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
    [ready, user, subscription, canUseAccounts, canPurchase, loadSubscription, refresh],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside <AccountProvider>');
  return ctx;
}

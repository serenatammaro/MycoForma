/**
 * Subscriptions.
 *
 * `SubscriptionProvider` is the seam for a real billing provider (App Store /
 * Google Play in-app purchases, e.g. via RevenueCat, and a web checkout).
 * Prices are never hardcoded: they come from the store.
 *
 * `createSimulatedSubscriptionProvider` NEVER charges anything: it only flips a
 * local flag so the UI and entitlements can be developed. Not available in
 * production builds.
 */
import type { PlanId, SubscriptionState } from '../types/account';
import type { AppEnv } from './appEnv';
import { readJson, type KeyValueStore } from './storage';

export interface SubscriptionProvider {
  readonly name: string;
  getState(userId: string): Promise<SubscriptionState | null>;
  /** Starts the store purchase flow for a paid plan. */
  purchase(userId: string, plan: Exclude<PlanId, 'guest' | 'free'>, period: 'monthly' | 'yearly'): Promise<SubscriptionState>;
  restore(userId: string): Promise<SubscriptionState | null>;
  cancel(userId: string): Promise<void>;
}

export function purchasesEnabled(env: AppEnv, provider: SubscriptionProvider | null, storeBuild = false): boolean {
  if (!provider) return false;
  if ((env === 'production' || storeBuild) && provider.name === 'local-simulated') return false;
  return true;
}

const key = (userId: string) => `mycoforma.dev-subscription.${userId}.v1`;

export function createSimulatedSubscriptionProvider(store: KeyValueStore): SubscriptionProvider {
  return {
    name: 'local-simulated',
    async getState(userId) {
      return readJson<SubscriptionState>(store, key(userId));
    },
    async purchase(userId, plan, period) {
      const expires = new Date();
      if (period === 'monthly') expires.setMonth(expires.getMonth() + 1);
      else expires.setFullYear(expires.getFullYear() + 1);
      const state: SubscriptionState = { activePlan: plan, expiresAt: expires.toISOString(), source: 'local-simulated' };
      await store.setItem(key(userId), JSON.stringify(state));
      return state;
    },
    async restore(userId) {
      return readJson<SubscriptionState>(store, key(userId));
    },
    async cancel(userId) {
      await store.removeItem(key(userId));
    },
  };
}

/**
 * Plans and entitlements. Pure functions, no React Native.
 *
 * Policy: the identification key, the glossary and the safety information are
 * ALWAYS available to everyone, without an account. Safety content is never
 * placed behind a paywall.
 */
import type { Entitlement, Plan, PlanId, SubscriptionState, UserAccount } from '../types/account';

export const PLANS: Plan[] = [
  {
    id: 'guest',
    name: { it: 'Ospite', en: 'Guest' },
    description: {
      it: 'Chiave di riconoscimento, glossario e informazioni di sicurezza, senza registrazione.',
      en: 'Identification key, glossary and safety information, without signing up.',
    },
    requiresAccount: false,
    productIds: [],
    entitlements: ['identification'],
  },
  {
    id: 'free',
    name: { it: 'Account gratuito', en: 'Free account' },
    description: {
      it: 'Tutto ciò che è disponibile come ospite, più lo storico delle tue osservazioni.',
      en: 'Everything available as a guest, plus the history of your observations.',
    },
    requiresAccount: true,
    productIds: [],
    entitlements: ['identification', 'history'],
  },
  {
    id: 'plus',
    name: { it: 'Plus (in preparazione)', en: 'Plus (coming soon)' },
    description: {
      it: 'Piano in abbonamento predisposto per funzioni future (es. esportazione dello storico, chiavi aggiuntive validate). Contenuti da definire.',
      en: 'Subscription plan prepared for future features (e.g. history export, additional validated keys). Contents to be defined.',
    },
    requiresAccount: true,
    // Placeholder product ids: must match the ones created in App Store Connect / Google Play / web billing.
    productIds: ['mycoforma.plus.monthly', 'mycoforma.plus.yearly'],
    entitlements: ['identification', 'history', 'history.export', 'keys.extended'],
  },
];

export function getPlan(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id)!;
}

export function currentPlanId(user: UserAccount | null, sub: SubscriptionState | null): PlanId {
  if (!user) return 'guest';
  if (sub?.activePlan && (!sub.expiresAt || new Date(sub.expiresAt) > new Date())) return sub.activePlan;
  return 'free';
}

export function entitlementsFor(user: UserAccount | null, sub: SubscriptionState | null): Set<Entitlement> {
  return new Set(getPlan(currentPlanId(user, sub)).entitlements);
}

export function hasEntitlement(user: UserAccount | null, sub: SubscriptionState | null, e: Entitlement): boolean {
  return entitlementsFor(user, sub).has(e);
}

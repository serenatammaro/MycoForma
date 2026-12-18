/**
 * What a user may see. Draft keys (BOZZA) are for reviewers only.
 * Roles are assigned by an admin on the server, never by the user.
 */
export type UserRole = 'user' | 'mycologist' | 'admin';

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  role: UserRole;
}

/** Feature flags unlocked by a plan. */
export type Entitlement =
  /** Identification key, glossary, safety info: always free, also without an account. */
  | 'identification'
  /** Personal history of finished identification sessions. */
  | 'history'
  /** Placeholders for future paid features (not implemented in the MVP). */
  | 'history.export'
  | 'keys.extended';

export type PlanId = 'guest' | 'free' | 'plus';

export interface Plan {
  id: PlanId;
  name: { it: string; en?: string };
  description: { it: string; en?: string };
  requiresAccount: boolean;
  /** Store product ids (App Store / Play / web). Empty for free plans. */
  productIds: string[];
  entitlements: Entitlement[];
}

export interface SubscriptionState {
  /** Active paid plan, or null. */
  activePlan: Exclude<PlanId, 'guest' | 'free'> | null;
  expiresAt?: string;
  /** Provider that granted it ("local-simulated" in development). */
  source: string;
}

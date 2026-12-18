# Accounts and subscriptions

## Current state

| Piece | Implementation | Production |
|---|---|---|
| Auth | `createSupabaseAuthProvider` (`services/supabase.ts`) when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set; otherwise `createLocalAuthProvider` (`services/auth.ts`, device only, development) | Supabase: **enabled**; local: disabled |
| Roles | `profiles.role` on the server: `user`, `mycologist`, `admin`; assigned by admins (Account → Manage users, RPC `set_user_role`) | enabled |
| Billing | `createSimulatedSubscriptionProvider` (`services/subscriptions.ts`): flips a local flag, **never charges** | **disabled** |
| Plans | `services/plans.ts`: `guest`, `free`, `plus` | ready |
| History | table `history_entries` (Supabase, row-level security: own rows only); on the device for local accounts | ready |

Wiring happens in one place: `hooks/AccountProvider.tsx`.

## Plans

| Plan | Account | Entitlements |
|---|---|---|
| Ospite (guest) | no | `identification` (key, glossary, safety info) |
| Account gratuito | yes | + `history` |
| Plus (placeholder) | yes + subscription | + `history.export`, `keys.extended` (not implemented) |

Rule: identification, glossary and safety information are in **every** plan.
Prices are not hardcoded; they come from the store at runtime.

## Roles and draft content

`services/datasets.ts` → `availableDatasets(datasets, env, role)`: in production
only validated keys are offered, except to `mycologist` and `admin`, who also see
draft keys (labelled BOZZA). Development and preview builds show everything.
The schema, access rules, account deletion (`delete_my_account`) and the
first-admin step are in `supabase/migrations/001_accounts_roles_history.sql`.

## Plugging in another auth backend

Implement `AuthProvider` (`getCurrentUser`, `signUp`, `signIn`, `signOut`) with
the chosen service (e.g. Supabase Auth, Firebase Auth, Clerk) and replace
`authProvider` in `hooks/AccountProvider.tsx`. Use any `name` other than
`local-dev` so it is enabled in production. Also needed for a public release:
email verification, password reset, account deletion (required by both app
stores), a privacy policy and GDPR information.

History should then be synced to the backend (same `HistoryEntry` shape), with
the local store as offline cache.

## Plugging in real subscriptions

Implement `SubscriptionProvider` (`getState`, `purchase`, `restore`, `cancel`):

* iOS/Android: in-app purchases are mandatory for digital features (e.g. via
  RevenueCat `react-native-purchases`, which needs a development build, not
  Expo Go). Create products matching `productIds` in `services/plans.ts`.
* Web: a hosted checkout (e.g. Stripe) with server-side webhooks updating the
  user's entitlement.
* Entitlements must be checked server-side for anything stored server-side.

Use any `name` other than `local-simulated` so it is enabled in production.

/**
 * Optional user accounts.
 *
 * The app works fully without an account. `AuthProvider` is the seam where a
 * real backend (e.g. Supabase, Firebase, Clerk...) will be plugged in.
 *
 * `createLocalAuthProvider` is a DEVELOPMENT PLACEHOLDER: accounts live only on
 * this device (salted SHA-256 hash, no server, no recovery). It is disabled in
 * production builds — see `accountsEnabled`.
 */
import type { UserAccount } from '../types/account';
import type { AppEnv } from './appEnv';
import { readJson, type KeyValueStore } from './storage';

export class AuthError extends Error {
  constructor(
    public code:
      | 'INVALID_EMAIL'
      | 'WEAK_PASSWORD'
      | 'EMAIL_IN_USE'
      | 'INVALID_CREDENTIALS'
      | 'DISABLED'
      | 'CONFIRM_EMAIL'
      | 'EMAIL_NOT_CONFIRMED'
      | 'NETWORK'
      | 'RATE_LIMIT'
      | 'NOT_ALLOWED'
      | 'UNKNOWN',
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface AuthProvider {
  readonly name: string;
  getCurrentUser(): Promise<UserAccount | null>;
  signUp(input: { email: string; password: string; displayName: string }): Promise<UserAccount>;
  signIn(input: { email: string; password: string }): Promise<UserAccount>;
  signOut(): Promise<void>;
  /** Deletes the signed-in account and signs out. */
  deleteAccount(): Promise<void>;
}

/** Accounts are offered only where a provider is allowed for the environment. */
export function accountsEnabled(env: AppEnv, provider: AuthProvider | null): boolean {
  if (!provider) return false;
  if (env === 'production' && provider.name === 'local-dev') return false;
  return true;
}

export const MIN_PASSWORD_LENGTH = 8;
const USERS_KEY = 'mycoforma.dev-auth.users.v1';
const CURRENT_KEY = 'mycoforma.dev-auth.current.v1';

interface StoredUser extends UserAccount {
  salt: string;
  passwordHash: string;
}

export type Hasher = (input: string) => Promise<string>;

function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function randomId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function createLocalAuthProvider(store: KeyValueStore, hash: Hasher): AuthProvider {
  const users = async () => (await readJson<StoredUser[]>(store, USERS_KEY)) ?? [];
  const publicUser = ({ salt: _s, passwordHash: _h, ...u }: StoredUser): UserAccount => ({ ...u, role: u.role ?? 'user' });

  return {
    name: 'local-dev',
    async getCurrentUser() {
      const id = await store.getItem(CURRENT_KEY);
      if (!id) return null;
      const u = (await users()).find((x) => x.id === id);
      return u ? publicUser(u) : null;
    },
    async signUp({ email, password, displayName }) {
      if (!isValidEmail(email)) throw new AuthError('INVALID_EMAIL', 'Indirizzo email non valido');
      if (password.length < MIN_PASSWORD_LENGTH) {
        throw new AuthError('WEAK_PASSWORD', `La password deve avere almeno ${MIN_PASSWORD_LENGTH} caratteri`);
      }
      const list = await users();
      const e = normaliseEmail(email);
      if (list.some((u) => u.email === e)) throw new AuthError('EMAIL_IN_USE', 'Esiste già un account con questa email');
      const salt = randomId();
      const user: StoredUser = {
        id: randomId(),
        email: e,
        displayName: displayName.trim() || e.split('@')[0],
        createdAt: new Date().toISOString(),
        role: 'user',
        salt,
        passwordHash: await hash(salt + password),
      };
      await store.setItem(USERS_KEY, JSON.stringify([...list, user]));
      await store.setItem(CURRENT_KEY, user.id);
      return publicUser(user);
    },
    async signIn({ email, password }) {
      const u = (await users()).find((x) => x.email === normaliseEmail(email));
      if (!u || (await hash(u.salt + password)) !== u.passwordHash) {
        throw new AuthError('INVALID_CREDENTIALS', 'Email o password non corretti');
      }
      await store.setItem(CURRENT_KEY, u.id);
      return publicUser(u);
    },
    async signOut() {
      await store.removeItem(CURRENT_KEY);
    },
    async deleteAccount() {
      const id = await store.getItem(CURRENT_KEY);
      if (!id) return;
      await store.setItem(USERS_KEY, JSON.stringify((await users()).filter((u) => u.id !== id)));
      await store.removeItem(CURRENT_KEY);
    },
  };
}

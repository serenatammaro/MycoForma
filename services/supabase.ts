/**
 * Online accounts, roles and history on Supabase.
 *
 * Configured with EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 * (public values, safe in the app). The database schema and its access rules are
 * in supabase/migrations/. Without those variables the app falls back to the
 * local development accounts.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { UserAccount, UserRole } from '../types/account';
import { AuthError, MIN_PASSWORD_LENGTH, isValidEmail, type AuthProvider } from './auth';
import type { HistoryEntry, HistoryStore } from './historyStore';
import type { KeyValueStore } from './storage';
import { ROLES } from './roles';

export interface SupabaseConfig {
  url?: string;
  key?: string;
}

export function readSupabaseConfig(): SupabaseConfig {
  return {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL,
    key: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

export function isSupabaseConfigured(c: SupabaseConfig): c is Required<SupabaseConfig> {
  return !!c.url && !!c.key;
}

export function createSupabase(config: Required<SupabaseConfig>, storage: KeyValueStore): SupabaseClient {
  return createClient(config.url, config.key, {
    auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
}

/** Maps Supabase error messages to the app's error codes (shown translated). */
export function toAuthError(error: unknown): AuthError {
  const msg = (error as { message?: string })?.message ?? String(error);
  const code = ((): AuthError['code'] => {
    if (/Invalid login credentials/i.test(msg)) return 'INVALID_CREDENTIALS';
    if (/expired or is invalid|invalid otp|otp.*expired/i.test(msg)) return 'INVALID_CODE';
    if (/should be different from the old/i.test(msg)) return 'SAME_PASSWORD';
    if (/Email not confirmed/i.test(msg)) return 'EMAIL_NOT_CONFIRMED';
    if (/already registered|already exists/i.test(msg)) return 'EMAIL_IN_USE';
    if (/Password should be/i.test(msg)) return 'WEAK_PASSWORD';
    if (/invalid.*email|email.*invalid/i.test(msg)) return 'INVALID_EMAIL';
    if (/rate limit|too many/i.test(msg)) return 'RATE_LIMIT';
    if (/Network request failed|Failed to fetch|fetch failed/i.test(msg)) return 'NETWORK';
    if (/not allowed|row-level security|permission denied/i.test(msg)) return 'NOT_ALLOWED';
    return 'UNKNOWN';
  })();
  return new AuthError(code, msg);
}

interface ProfileRow {
  id: string;
  email: string;
  display_name: string;
  role: string;
  created_at: string;
}

export function profileToAccount(p: ProfileRow): UserAccount {
  return {
    id: p.id,
    email: p.email,
    displayName: p.display_name || p.email.split('@')[0],
    createdAt: p.created_at,
    role: (ROLES as string[]).includes(p.role) ? (p.role as UserRole) : 'user',
  };
}

export function createSupabaseAuthProvider(client: SupabaseClient): AuthProvider {
  const loadProfile = async (userId: string): Promise<UserAccount> => {
    const { data, error } = await client.from('profiles').select('*').eq('id', userId).single();
    if (error) throw toAuthError(error);
    return profileToAccount(data as ProfileRow);
  };

  return {
    name: 'supabase',
    async getCurrentUser() {
      const { data } = await client.auth.getSession();
      const id = data.session?.user.id;
      if (!id) return null;
      try {
        return await loadProfile(id);
      } catch {
        return null;
      }
    },
    async signUp({ email, password, displayName }) {
      if (!isValidEmail(email)) throw new AuthError('INVALID_EMAIL', 'Invalid email');
      if (password.length < MIN_PASSWORD_LENGTH) throw new AuthError('WEAK_PASSWORD', 'Weak password');
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: displayName.trim() } },
      });
      if (error) throw toAuthError(error);
      // Email confirmation switched on in Supabase: no session until the link is opened.
      if (!data.session || !data.user) throw new AuthError('CONFIRM_EMAIL', 'Confirm your email');
      return loadProfile(data.user.id);
    },
    async signIn({ email, password }) {
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw toAuthError(error);
      return loadProfile(data.user.id);
    },
    async signOut() {
      await client.auth.signOut();
    },
    async deleteAccount() {
      const { error } = await client.rpc('delete_my_account');
      if (error) throw toAuthError(error);
      await client.auth.signOut();
    },
    emailCodes: {
      async verifySignUp(email, code) {
        const { data, error } = await client.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
        if (error) throw toAuthError(error);
        if (!data.user) throw new AuthError('INVALID_CODE', 'Invalid code');
        return loadProfile(data.user.id);
      },
      async resendSignUp(email) {
        const { error } = await client.auth.resend({ type: 'signup', email: email.trim() });
        if (error) throw toAuthError(error);
      },
      async requestPasswordReset(email) {
        if (!isValidEmail(email)) throw new AuthError('INVALID_EMAIL', 'Invalid email');
        const { error } = await client.auth.resetPasswordForEmail(email.trim());
        if (error) throw toAuthError(error);
      },
      async resetPassword(email, code, newPassword) {
        if (newPassword.length < MIN_PASSWORD_LENGTH) throw new AuthError('WEAK_PASSWORD', 'Weak password');
        const { data, error } = await client.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
        if (error) throw toAuthError(error);
        if (!data.user) throw new AuthError('INVALID_CODE', 'Invalid code');
        const { error: e2 } = await client.auth.updateUser({ password: newPassword });
        if (e2) throw toAuthError(e2);
        return loadProfile(data.user.id);
      },
      async changePassword(newPassword) {
        if (newPassword.length < MIN_PASSWORD_LENGTH) throw new AuthError('WEAK_PASSWORD', 'Weak password');
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) throw toAuthError(error);
      },
      async requestEmailChange(newEmail) {
        if (!isValidEmail(newEmail)) throw new AuthError('INVALID_EMAIL', 'Invalid email');
        const { error } = await client.auth.updateUser({ email: newEmail.trim() });
        if (error) throw toAuthError(error);
      },
      async confirmEmailChange({ currentEmail, newEmail, newCode, currentCode }) {
        // With "secure email change" the server wants the codes sent to both addresses.
        if (currentCode?.trim()) {
          const { error } = await client.auth.verifyOtp({ email: currentEmail, token: currentCode.trim(), type: 'email_change' });
          if (error) throw toAuthError(error);
        }
        const { error } = await client.auth.verifyOtp({ email: newEmail.trim(), token: newCode.trim(), type: 'email_change' });
        if (error) throw toAuthError(error);
        const { data } = await client.auth.getUser();
        if (!data.user) throw new AuthError('UNKNOWN', 'Not signed in');
        return loadProfile(data.user.id);
      },
    },
  };
}

/** History kept in the history_entries table; each user reads and writes only their own rows. */
export function createRemoteHistoryStore(client: SupabaseClient): HistoryStore {
  const list = async (userId: string): Promise<HistoryEntry[]> => {
    const { data, error } = await client
      .from('history_entries')
      .select('id, entry, note')
      .eq('user_id', userId)
      .order('finished_at', { ascending: false });
    if (error) throw toAuthError(error);
    return (data ?? []).map((r) => ({ ...(r.entry as HistoryEntry), id: r.id as string, note: (r.note as string | null) ?? undefined }));
  };
  return {
    list,
    async add(userId, entry) {
      const { note, ...rest } = entry;
      const { error } = await client
        .from('history_entries')
        .upsert({ id: entry.id, user_id: userId, finished_at: entry.finishedAt, entry: rest, note: note ?? null }, { onConflict: 'user_id,id', ignoreDuplicates: true });
      if (error) throw toAuthError(error);
      return list(userId);
    },
    async updateNote(userId, entryId, note) {
      const { error } = await client.from('history_entries').update({ note }).eq('user_id', userId).eq('id', entryId);
      if (error) throw toAuthError(error);
      return list(userId);
    },
    async remove(userId, entryId) {
      const { error } = await client.from('history_entries').delete().eq('user_id', userId).eq('id', entryId);
      if (error) throw toAuthError(error);
      return list(userId);
    },
    async clear(userId) {
      const { error } = await client.from('history_entries').delete().eq('user_id', userId);
      if (error) throw toAuthError(error);
    },
  };
}

/** Admin tools: list accounts and assign roles (allowed by the server to admins only). */
export interface AdminService {
  listUsers(): Promise<UserAccount[]>;
  setRole(userId: string, role: UserRole): Promise<void>;
}

export function createSupabaseAdminService(client: SupabaseClient): AdminService {
  return {
    async listUsers() {
      const { data, error } = await client.from('profiles').select('*').order('created_at', { ascending: false });
      if (error) throw toAuthError(error);
      return (data as ProfileRow[]).map(profileToAccount);
    },
    async setRole(userId, role) {
      const { error } = await client.rpc('set_user_role', { target: userId, new_role: role });
      if (error) throw toAuthError(error);
    },
  };
}

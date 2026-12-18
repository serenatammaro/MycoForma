import { createSupabaseAuthProvider, isSupabaseConfigured, profileToAccount, toAuthError } from '../services/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';

describe('online accounts (Supabase) mapping', () => {
  it('is configured only with both URL and key', () => {
    expect(isSupabaseConfigured({ url: 'https://x.supabase.co', key: 'k' })).toBe(true);
    expect(isSupabaseConfigured({ url: 'https://x.supabase.co' })).toBe(false);
    expect(isSupabaseConfigured({})).toBe(false);
  });

  it('maps server errors to translated codes', () => {
    expect(toAuthError({ message: 'Invalid login credentials' }).code).toBe('INVALID_CREDENTIALS');
    expect(toAuthError({ message: 'Email not confirmed' }).code).toBe('EMAIL_NOT_CONFIRMED');
    expect(toAuthError({ message: 'User already registered' }).code).toBe('EMAIL_IN_USE');
    expect(toAuthError({ message: 'TypeError: Network request failed' }).code).toBe('NETWORK');
    expect(toAuthError({ message: 'new row violates row-level security policy' }).code).toBe('NOT_ALLOWED');
    expect(toAuthError({ message: 'weird' }).code).toBe('UNKNOWN');
  });

  it('never trusts an unknown role from the server', () => {
    const base = { id: 'u', email: 'a@b.it', display_name: '', created_at: '2026-01-01' };
    expect(profileToAccount({ ...base, role: 'mycologist' }).role).toBe('mycologist');
    expect(profileToAccount({ ...base, role: 'superuser' }).role).toBe('user');
    expect(profileToAccount({ ...base, role: 'admin' }).displayName).toBe('a');
  });

  it('asks to confirm the email when sign-up returns no session', async () => {
    const client = {
      auth: { signUp: async () => ({ data: { user: { id: 'u' }, session: null }, error: null }) },
    } as unknown as SupabaseClient;
    const auth = createSupabaseAuthProvider(client);
    await expect(auth.signUp({ email: 'a@b.it', password: 'password1', displayName: 'A' })).rejects.toMatchObject({ code: 'CONFIRM_EMAIL' });
  });

  it('reads the role from the profile after sign-in', async () => {
    const client = {
      auth: { signInWithPassword: async () => ({ data: { user: { id: 'u' } }, error: null }) },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: { id: 'u', email: 'm@b.it', display_name: 'Micologa', role: 'mycologist', created_at: '2026-01-01' },
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;
    const u = await createSupabaseAuthProvider(client).signIn({ email: 'm@b.it', password: 'password1' });
    expect(u).toMatchObject({ id: 'u', role: 'mycologist', displayName: 'Micologa' });
  });
});

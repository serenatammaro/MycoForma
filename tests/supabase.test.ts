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
    expect(toAuthError({ message: 'Token has expired or is invalid' }).code).toBe('INVALID_CODE');
    expect(toAuthError({ message: 'New password should be different from the old password.' }).code).toBe('SAME_PASSWORD');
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

  describe('email codes', () => {
    const profile = { id: 'u', email: 'new@b.it', display_name: 'A', role: 'user', created_at: '2026-01-01' };
    const from = () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: profile, error: null }) }) }) });

    it('confirms sign-up with the type "email" code', async () => {
      const verifyOtp = jest.fn(async () => ({ data: { user: { id: 'u' } }, error: null }));
      const client = { auth: { verifyOtp }, from } as unknown as SupabaseClient;
      const u = await createSupabaseAuthProvider(client).emailCodes!.verifySignUp(' a@b.it ', ' 123456 ');
      expect(verifyOtp).toHaveBeenCalledWith({ email: 'a@b.it', token: '123456', type: 'email' });
      expect(u.id).toBe('u');
    });

    it('resets the password only after the recovery code is accepted', async () => {
      const updateUser = jest.fn(async () => ({ error: null }));
      const bad = { auth: { verifyOtp: async () => ({ data: {}, error: { message: 'Token has expired or is invalid' } }), updateUser }, from } as unknown as SupabaseClient;
      await expect(createSupabaseAuthProvider(bad).emailCodes!.resetPassword('a@b.it', '000000', 'password1')).rejects.toMatchObject({ code: 'INVALID_CODE' });
      expect(updateUser).not.toHaveBeenCalled();

      const good = { auth: { verifyOtp: async () => ({ data: { user: { id: 'u' } }, error: null }), updateUser }, from } as unknown as SupabaseClient;
      await createSupabaseAuthProvider(good).emailCodes!.resetPassword('a@b.it', '123456', 'password1');
      expect(updateUser).toHaveBeenCalledWith({ password: 'password1' });
    });

    it('rejects a short new password before calling the server', async () => {
      const client = { auth: {} } as unknown as SupabaseClient;
      await expect(createSupabaseAuthProvider(client).emailCodes!.changePassword('short')).rejects.toMatchObject({ code: 'WEAK_PASSWORD' });
    });

    it('verifies both codes of a secure email change, current address first', async () => {
      const verifyOtp = jest.fn(async () => ({ data: {}, error: null }));
      const client = { auth: { verifyOtp, getUser: async () => ({ data: { user: { id: 'u' } } }) }, from } as unknown as SupabaseClient;
      const u = await createSupabaseAuthProvider(client).emailCodes!.confirmEmailChange({ currentEmail: 'old@b.it', newEmail: 'new@b.it', newCode: '222222', currentCode: '111111' });
      expect(verifyOtp.mock.calls).toEqual([
        [{ email: 'old@b.it', token: '111111', type: 'email_change' }],
        [{ email: 'new@b.it', token: '222222', type: 'email_change' }],
      ]);
      expect(u.email).toBe('new@b.it');
    });
  });
});

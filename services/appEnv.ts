/**
 * Build environment. Set EXPO_PUBLIC_APP_ENV to "development", "preview" or
 * "production". When unset, development builds (__DEV__) are "development"
 * and every release/export build is treated as "production" (safe default).
 */
export type AppEnv = 'development' | 'preview' | 'production';

export function resolveAppEnv(raw: string | undefined, isDev: boolean): AppEnv {
  if (raw === 'development' || raw === 'preview' || raw === 'production') return raw;
  return isDev ? 'development' : 'production';
}

declare const __DEV__: boolean | undefined;

/**
 * True in builds meant for the app stores (TestFlight, Play testing tracks and
 * public releases). There the simulated purchase flow is switched off, because
 * the stores accept only their own payment systems.
 */
export const STORE_BUILD: boolean = process.env.EXPO_PUBLIC_STORE_BUILD === '1';

export const APP_ENV: AppEnv = resolveAppEnv(
  process.env.EXPO_PUBLIC_APP_ENV,
  typeof __DEV__ !== 'undefined' ? !!__DEV__ : false,
);

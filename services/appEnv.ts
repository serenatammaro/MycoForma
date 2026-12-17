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

export const APP_ENV: AppEnv = resolveAppEnv(
  process.env.EXPO_PUBLIC_APP_ENV,
  typeof __DEV__ !== 'undefined' ? !!__DEV__ : false,
);

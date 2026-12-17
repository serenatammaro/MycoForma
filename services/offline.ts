/**
 * Offline support.
 *
 * - Native (Android/iOS): all key data, glossary and UI are bundled in the app;
 *   nothing is fetched from the network.
 * - Web: public/sw.js caches the app shell and bundles on first visit, so the
 *   exported site keeps working offline afterwards.
 */
export const SERVICE_WORKER_PATH = '/sw.js';

export function registerServiceWorker(nav: { serviceWorker?: { register(p: string): Promise<unknown> } } | undefined = globalThis.navigator as never) {
  try {
    if (!nav?.serviceWorker) return false;
  } catch {
    return false;
  }
  // In development the Metro server changes bundles constantly: skip.
  if (typeof __DEV__ !== 'undefined' && __DEV__) return false;
  try {
    // Sandboxed frames refuse service workers, sometimes by throwing synchronously.
    nav.serviceWorker.register(SERVICE_WORKER_PATH).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

declare const __DEV__: boolean | undefined;

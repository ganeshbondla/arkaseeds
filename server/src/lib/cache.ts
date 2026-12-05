/**
 * Tiny in-memory cache. Public API responses are cached here and the whole cache
 * is cleared whenever an admin saves something, so changes show immediately.
 */
const store = new Map<string, { value: unknown; expires: number }>();
let version = Date.now();

export const cache = {
  async wrap<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
    const hit = store.get(key);
    const now = Date.now();
    if (hit && hit.expires > now) return hit.value as T;
    const value = await fn();
    store.set(key, { value, expires: now + ttlMs });
    if (store.size > 2000) {
      for (const [k, v] of store) if (v.expires <= now) store.delete(k);
    }
    return value;
  },
  clear() {
    store.clear();
    version = Date.now();
  },
  /** changes every time content changes; used in ETags */
  get version() {
    return version;
  },
};

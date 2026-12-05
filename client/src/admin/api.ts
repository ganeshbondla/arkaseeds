import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch, clearApiCache } from '../lib/api';
import type { CreditDTO } from '@arka/shared';

export { ApiError };

const BASE = '/api/v1/admin';

/** Session-expired handler, set by AdminApp so any 401 sends the admin back to login. */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

async function call<T>(method: string, path: string, json?: unknown, init: RequestInit = {}): Promise<T> {
  try {
    const out = await apiFetch<T>(BASE + path, { ...init, method, json });
    // Admin changes affect public pages: drop the public response cache.
    if (method !== 'GET') clearApiCache();
    return out;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.();
    throw e;
  }
}

export const adminApi = {
  get: <T>(path: string) => call<T>('GET', path),
  post: <T>(path: string, json?: unknown) => call<T>('POST', path, json ?? {}),
  put: <T>(path: string, json?: unknown) => call<T>('PUT', path, json ?? {}),
  patch: <T>(path: string, json?: unknown) => call<T>('PATCH', path, json ?? {}),
  del: <T>(path: string) => call<T>('DELETE', path),
  upload: <T>(path: string, form: FormData) => call<T>('POST', path, undefined, { body: form }),
};

/** Loads admin data; `reload()` fetches again. `path` null = skip. */
export function useAdminData<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>();
  const [error, setError] = useState<ApiError | undefined>();
  const [loading, setLoading] = useState(!!path);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    adminApi
      .get<T>(path)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError(undefined);
      })
      .catch((e: ApiError) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [path, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { data, setData, error, loading, reload };
}

export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    const details = e.details as { path?: string | (string | number)[]; message?: string }[] | undefined;
    if (Array.isArray(details) && details.length) {
      return details
        .slice(0, 5)
        .map((d) => {
          const where = Array.isArray(d.path) ? d.path.join('.') : d.path;
          return where ? `${where}: ${d.message}` : d.message;
        })
        .join('\n');
    }
    return e.message;
  }
  return (e as Error)?.message || 'Something went wrong';
}

// Developer credit (from the server .env), fetched once per page load
let creditPromise: Promise<CreditDTO | null> | null = null;
export function useCredit(): CreditDTO | null {
  const [credit, setCredit] = useState<CreditDTO | null>(null);
  useEffect(() => {
    creditPromise ??= adminApi.get<{ credit: CreditDTO | null }>('/auth/credit').then((r) => r.credit).catch(() => null);
    let alive = true;
    void creditPromise.then((c) => {
      if (alive) setCredit(c);
    });
    return () => {
      alive = false;
    };
  }, []);
  return credit;
}

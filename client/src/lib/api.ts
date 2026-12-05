import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    __INITIAL__?: Record<string, unknown>;
  }
}

/** Response cache, pre-filled with data the server embedded in the page (no loading flash on first view). */
const cache = new Map<string, unknown>(Object.entries(window.__INITIAL__ ?? {}));
const inflight = new Map<string, Promise<unknown>>();

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

function csrfToken(): string {
  return document.cookie.match(/(?:^|;\s*)arka_csrf=([^;]+)/)?.[1] ?? '';
}

export async function apiFetch<T>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(init.json);
  }
  const method = (init.method || 'GET').toUpperCase();
  if (method !== 'GET') headers.set('X-CSRF-Token', decodeURIComponent(csrfToken()));
  const res = await fetch(url, { ...init, headers, body, credentials: 'same-origin' });
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    throw new ApiError(res.status, (data as { error?: string })?.error || res.statusText, (data as { details?: unknown })?.details);
  }
  return data as T;
}

export function getCached<T>(url: string): T | undefined {
  return cache.get(url) as T | undefined;
}

export async function loadCached<T>(url: string): Promise<T> {
  if (cache.has(url)) return cache.get(url) as T;
  if (!inflight.has(url)) {
    inflight.set(
      url,
      apiFetch<T>(url)
        .then((d) => {
          cache.set(url, d);
          return d;
        })
        .finally(() => inflight.delete(url)),
    );
  }
  return inflight.get(url) as Promise<T>;
}

export function clearApiCache() {
  cache.clear();
}

/** Fetches public API data with caching. `url` null = don't fetch. */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<{ data?: T; error?: ApiError; loading: boolean }>(() => {
    const hit = url ? getCached<T>(url) : undefined;
    return { data: hit, loading: !!url && hit === undefined };
  });
  const current = useRef(url);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    current.current = url;
    if (!url) {
      setState({ loading: false });
      return;
    }
    const hit = getCached<T>(url);
    if (hit !== undefined) {
      setState({ data: hit, loading: false });
      return;
    }
    setState((s) => ({ data: s.data, loading: true }));
    loadCached<T>(url)
      .then((data) => current.current === url && setState({ data, loading: false }))
      .catch((error: ApiError) => current.current === url && setState({ error, loading: false }));
  }, [url, nonce]);

  const retry = useCallback(() => {
    if (url) cache.delete(url);
    setNonce((n) => n + 1);
  }, [url]);

  return { ...state, retry };
}

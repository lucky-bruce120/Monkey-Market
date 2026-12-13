import type { ApiErrorShape, ApiResponse } from '@/types';

// Browser requests always use the same-origin /api path. Vite proxies it in
// development and nginx proxies it in the Docker image, so cookies stay
// first-party and no duplicated localhost origin is baked into the bundle.
const API_BASE = '';
const ACCESS_KEY = 'mm_access_token';
const GUEST_KEY = 'mm_guest_id';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class ApiError extends Error {
  constructor(message: string, public status: number, public code = 'ERROR', public details?: unknown) {
    super(message);
  }
}

let tokenGetter: () => string | null = () => localStorage.getItem(ACCESS_KEY);
let tokenSetter: (token: string | null) => void = (token) => {
  if (token) localStorage.setItem(ACCESS_KEY, token);
  else localStorage.removeItem(ACCESS_KEY);
};

export function configureAuth(getToken: typeof tokenGetter, setToken: typeof tokenSetter) {
  tokenGetter = getToken;
  tokenSetter = setToken;
}

export function getAccessToken() { return tokenGetter(); }
export function setAccessToken(token: string | null) { tokenSetter(token); }

let csrfToken: string | null = null;
let csrfPromise: Promise<string | null> | null = null;

async function fetchCsrfToken(): Promise<string | null> {
  try {
    const response = await fetch(`${API_BASE}/api/auth/csrf`, {
      credentials: 'include',
      headers: { accept: 'application/json' },
    });
    if (!response.ok) return null;
    const json = (await response.json()) as ApiResponse<{ csrfToken: string }>;
    csrfToken = json.data?.csrfToken ?? null;
    return csrfToken;
  } catch {
    return null;
  }
}

/** Bootstrap (or lazily recover) the double-submit CSRF token. The token is
 * kept only in memory; the matching cookie is managed by the browser. */
export function initCsrf(): Promise<string | null> {
  if (csrfToken) return Promise.resolve(csrfToken);
  if (!csrfPromise) {
    csrfPromise = fetchCsrfToken().finally(() => { csrfPromise = null; });
  }
  return csrfPromise;
}

export function clearCsrfToken() { csrfToken = null; }

export function getGuestId() {
  let id = localStorage.getItem(GUEST_KEY);
  if (!id) {
    id = crypto.randomUUID().replace(/-/g, '');
    localStorage.setItem(GUEST_KEY, id);
  }
  return id;
}

let refreshing: Promise<string | null> | null = null;
async function refresh(): Promise<string | null> {
  if (!refreshing) {
    refreshing = initCsrf()
      .then((token) => fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'content-type': 'application/json',
          ...(token ? { 'x-csrf-token': token } : {}),
        },
        body: '{}',
      }))
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as ApiResponse<{ accessToken: string }>;
        const next = json.data?.accessToken ?? null;
        setAccessToken(next);
        return next;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown; rawBody?: BodyInit; skipAuth?: boolean };

async function request<T>(path: string, options: RequestOptions = {}, isRetry = false, isCsrfRetry = false): Promise<ApiResponse<T>> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set('content-type', 'application/json');
  if (MUTATING_METHODS.has(method)) {
    const token = await initCsrf();
    if (token) headers.set('x-csrf-token', token);
  }
  const accessToken = options.skipAuth ? null : tokenGetter();
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
  headers.set('x-guest-id', getGuestId());

  const response = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    credentials: 'include',
    headers,
    body: options.rawBody ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
  });
  const json = (await response.json().catch(() => ({}))) as ApiResponse<T>;

  // A rotated/stale CSRF cookie is recoverable by asking the API for a fresh
  // token and repeating the mutation once. Bearer requests remain exempt on
  // the server, but sending the header is harmless and keeps one code path.
  if (response.status === 403 && json.error?.code === 'CSRF_FAILED' && MUTATING_METHODS.has(method) && !isCsrfRetry) {
    clearCsrfToken();
    await initCsrf();
    return request<T>(path, options, isRetry, true);
  }

  if (response.status === 401 && !isRetry && !options.skipAuth && !path.startsWith('/auth/login')) {
    const next = await refresh();
    if (next) return request<T>(path, options, true, isCsrfRetry);
    setAccessToken(null);
  }
  if (!response.ok || json.success === false) {
    const error = json.error as ApiErrorShape | undefined;
    throw new ApiError(error?.message ?? `Request failed (${response.status})`, response.status, error?.code, error?.details);
  }
  return json;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<T>('/uploads', { method: 'POST', rawBody: form });
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (Array.isArray(error.details) && error.details.length) {
      return error.details.map((d: any) => `${d.field ? `${d.field}: ` : ''}${d.message}`).join(' · ');
    }
    return error.message;
  }
  return 'Could not complete the request. Please try again.';
}

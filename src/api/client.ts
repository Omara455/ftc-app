// fetch wrapper for /api/mobile/v1: base URL, Bearer token, JSON, Laravel errors,
// global logout on 401. In mock mode requests go to src/api/mock.ts instead.
import { API_BASE_URL, MOCK_MODE } from '@/config/env';

import { ApiError, errorFromResponse } from './errors';
import { mockFetch } from './mock';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type Options = {
  body?: unknown;
  /** Login / forgot don't send a token, and a 401 there means "wrong credentials", not "log out". */
  auth?: boolean;
  signal?: AbortSignal;
  /** Mock mode only: the plain input behind a FormData body, so the mock needn't parse multipart. */
  mockBody?: unknown;
};

let token: string | null = null;
/** Called with no message on a 401 (silent sign-out), or with the portal's refusal on a ban. */
let onUnauthorized: ((message?: string) => void) | null = null;

/**
 * The portal's refusal for a banned member (EnsureNotBanned::REFUSAL). A ban is a 403 like any
 * policy denial, so it's told apart by this text (API.md, change 29; M8 asks for a marker).
 */
const BANNED_PREFIX = 'هذا الحساب موقوف';
export const isBannedMessage = (message: string) => message.startsWith(BANNED_PREFIX);

/** Called by the auth provider whenever the token changes. */
export function setToken(next: string | null) {
  token = next;
}

/**
 * The Authorization header for the portal's protected files and photos (FileRef.url,
 * photoUrl). They are never public links (API.md, change 25).
 */
export const authHeaders = (): Record<string, string> =>
  token ? { Authorization: `Bearer ${token}` } : {};

/** Registers the global logout used when an authenticated request gets a 401 or a ban 403. */
export function setUnauthorizedHandler(handler: ((message?: string) => void) | null) {
  onUnauthorized = handler;
}

export async function request<T>(method: Method, path: string, opts: Options = {}): Promise<T> {
  const { body, auth = true, signal, mockBody } = opts;

  let status: number;
  let json: unknown = null;

  if (MOCK_MODE) {
    ({ status, json } = await mockFetch(method, path, mockBody ?? body, auth ? token : null));
  } else {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined && !(body instanceof FormData))
      headers['Content-Type'] = 'application/json';
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body:
          body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
        signal,
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      throw new ApiError('network', (e as Error).message);
    }
    status = res.status;
    if (status !== 204) json = await res.json().catch(() => null);
  }

  if (status >= 200 && status < 300) return json as T;

  const error = errorFromResponse(status, json);
  // 401: missing, expired, revoked or replaced token → sign out silently.
  // 403 with the ban refusal → sign out and show it (other 403s are policy denials).
  if (error.kind === 'unauthorized' && auth) onUnauthorized?.();
  else if (error.kind === 'forbidden' && auth && isBannedMessage(error.message))
    onUnauthorized?.(error.message);
  throw error;
}

export const api = {
  get: <T>(path: string, opts?: Omit<Options, 'body'>) => request<T>('GET', path, opts),
  post: <T>(path: string, body?: unknown, opts?: Omit<Options, 'body'>) =>
    request<T>('POST', path, { ...opts, body }),
  patch: <T>(path: string, body?: unknown, opts?: Omit<Options, 'body'>) =>
    request<T>('PATCH', path, { ...opts, body }),
  del: <T>(path: string, opts?: Omit<Options, 'body'>) => request<T>('DELETE', path, opts),
};

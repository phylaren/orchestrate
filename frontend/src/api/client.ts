import { ApiError } from './errors';
import { tokenStore, type StoredTokens } from './tokens';
import type { AuthResponse, ProblemDetail } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const REFRESH_MARGIN_MS = 20_000;

type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  auth?: boolean;
  signal?: AbortSignal;
}

let refreshing: Promise<StoredTokens | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

export function toStoredTokens(response: AuthResponse): StoredTokens {
  const now = Date.now();
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    accessExpiresAt: now + response.expiresIn * 1000,
    refreshExpiresAt: now + response.refreshExpiresIn * 1000
  };
}

function buildUrl(path: string, query?: Query): string {
  const url = `${BASE_URL}/api/v1${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.append(key, String(value));
  });
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

async function parseProblem(response: Response): Promise<ProblemDetail | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as ProblemDetail;
  } catch {
    return { detail: text };
  }
}

async function refreshTokens(): Promise<StoredTokens | null> {
  const tokens = tokenStore.get();
  if (!tokens) return null;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const response = await fetch(buildUrl('/auth/refresh'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: tokens.refreshToken })
        });
        if (!response.ok) {
          tokenStore.set(null);
          onSessionExpired?.();
          return null;
        }
        const next = toStoredTokens((await response.json()) as AuthResponse);
        tokenStore.set(next);
        return next;
      } catch {
        return null;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

async function validAccessToken(): Promise<string | null> {
  const tokens = tokenStore.get();
  if (!tokens) return null;
  if (tokens.accessExpiresAt - REFRESH_MARGIN_MS > Date.now()) return tokens.accessToken;
  const refreshed = await refreshTokens();
  return refreshed?.accessToken ?? null;
}

async function send(path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json, application/problem+json' };
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: options.signal
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, null);
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const useAuth = options.auth !== false;
  let token = useAuth ? await validAccessToken() : null;
  let response = await send(path, options, token);

  if (response.status === 401 && useAuth && tokenStore.get()) {
    const refreshed = await refreshTokens();
    if (refreshed) {
      token = refreshed.accessToken;
      response = await send(path, options, token);
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseProblem(response));
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown, auth = true) => request<T>(path, { method: 'POST', body, auth }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T = void>(path: string, query?: Query) => request<T>(path, { method: 'DELETE', query })
};

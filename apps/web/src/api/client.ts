import { ErrorCode, type LanguageType, type Problem, type UserRoleType } from '@geo-assets/shared';

const API_PREFIX = '/api/v1';

/** The `Me` schema of the contract. */
export interface Me {
  id: string;
  name: string;
  username: string;
  role: UserRoleType;
  lang: LanguageType;
  csrfToken: string;
}

/** The API answered with an error. `code` is stable; the UI never shows server text. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;
  readonly retryAfterSeconds: number | undefined;

  constructor(status: number, problem: Partial<Problem>) {
    const code = problem.code ?? ErrorCode.INTERNAL_ERROR;
    super(`${status} ${code}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = problem.fields ?? {};
    this.retryAfterSeconds = problem.retryAfterSeconds;
  }
}

/** The request never got an answer: offline, server down or connection dropped. */
export class NetworkError extends Error {
  constructor(cause?: unknown) {
    super('Network request failed', { cause });
    this.name = 'NetworkError';
  }
}

export const isUnauthenticated = (error: unknown): boolean =>
  error instanceof ApiError && error.code === ErrorCode.UNAUTHENTICATED;

/** Worth repeating a read: the server or the connection failed, not the request itself. */
export const isTransient = (error: unknown): boolean =>
  error instanceof NetworkError || (error instanceof ApiError && error.status >= 500);

let csrfToken: string | undefined;

/** Kept in memory only; `/auth/me` and `/auth/login` supply it (ADR-005). */
export function setCsrfToken(token: string | undefined): void {
  csrfToken = token;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  signal?: AbortSignal;
}

async function readProblem(response: Response): Promise<Partial<Problem>> {
  try {
    return (await response.json()) as Partial<Problem>;
  } catch {
    // A proxy in front of the API answers with HTML or nothing.
    return {};
  }
}

export async function request<T>(
  method: Method,
  path: string,
  { body, signal }: RequestOptions = {}
): Promise<T> {
  // Fail writes at once while offline, so the form stays as it is and can be sent again.
  if (method !== 'GET' && !navigator.onLine) throw new NetworkError();

  const headers = new Headers({ accept: 'application/json' });
  if (method !== 'GET' && csrfToken) headers.set('x-csrf-token', csrfToken);
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers.set('content-type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      ...(body !== undefined && { body: isForm ? body : JSON.stringify(body) }),
      ...(signal && { signal }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new NetworkError(error);
  }

  if (!response.ok) throw new ApiError(response.status, await readProblem(response));
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const authApi = {
  me: (signal?: AbortSignal) => request<Me>('GET', '/auth/me', signal ? { signal } : {}),
  login: (credentials: { username: string; password: string }) =>
    request<Me>('POST', '/auth/login', { body: credentials }),
  logout: () => request<void>('POST', '/auth/logout'),
  setLanguage: (lang: LanguageType) =>
    request<{ lang: LanguageType }>('PUT', '/auth/language', { body: { lang } }),
};

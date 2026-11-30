export type Item = {
  id: number;
  name: string;
  description: string | null;
  quantity: number;
};

export type ItemCreate = {
  name: string;
  description: string | null;
  quantity: number;
};

export type ItemPatch = {
  name?: string;
  description?: string | null;
  quantity?: number;
};

type SignupRequest = {
  name: string;
  email: string;
  password: string;
};

type LoginRequest = {
  email: string;
  password: string;
};

type UserResponse = {
  id: number;
  name: string;
  email: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(
    status: number,
    message: string,
  ) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: string;
  token?: string | null;
  body?: unknown;
  signal?: AbortSignal;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function send(
  path: string,
  options: RequestOptions = {},
): Promise<Response> {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured.');
  }

  const headers = new Headers();

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }

  const request: RequestInit = {
    method: options.method ?? 'GET',
    headers,
    signal: options.signal,
  };

   if (options.body !== undefined) {
    request.body = JSON.stringify(options.body);
  }

  const response = await fetch(
    `${API_BASE_URL.replace(/\/$/, '')}${path}`,
    request,
  );

  if (!response.ok) {
    const rawBody = await response.text();
    let message = `Request failed (${response.status})`;

    if (rawBody) {
      try {
        const payload: unknown = JSON.parse(rawBody);

        if (
          typeof payload === 'object' &&
          payload !== null &&
          'detail' in payload
        ) {
          const detail = payload.detail;
          message =
            typeof detail === 'string'
              ? detail
              : JSON.stringify(detail) ?? message;
        } else {
          message = rawBody;
        }
      } catch {
        message = rawBody;
      }
    }

    throw new ApiError(response.status, message);
  }

  return response;
}

async function sendJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await send(path, options);
  return (await response.json()) as T;
}

export function registerAccount(data: SignupRequest): Promise<UserResponse> {
  return sendJson<UserResponse>('/api/users', {
    method: 'POST',
    body: data,
  });
}

export function login(data: LoginRequest): Promise<TokenResponse> {
  return sendJson<TokenResponse>('/api/auth/token', {
    method: 'POST',
    body: data,
  });
}

export function getAllItems(signal?: AbortSignal): Promise<Item[]> {
  return sendJson<Item[]>('/api/items', { signal });
}

export function getMyItems(
  token: string,
  signal?: AbortSignal,
): Promise<Item[]> {
  return sendJson<Item[]>('/api/users/me/items', { token, signal });
}

export function createItem(
  token: string,
  data: ItemCreate,
): Promise<Item> {
  return sendJson<Item>('/api/items', {
    method: 'POST',
    token,
    body: data,
  });
}

export function patchItem(
  token: string,
  itemId: number,
  data: ItemPatch,
): Promise<Item> {
  return sendJson<Item>(`/api/items/${itemId}`, {
    method: 'PATCH',
    token,
    body: data,
  });
}

export async function deleteItem(
  token: string,
  itemId: number,
): Promise<void> {
  await send(`/api/items/${itemId}`, {
    method: 'DELETE',
    token,
  });
}
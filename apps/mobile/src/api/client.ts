import Constants from 'expo-constants';

const API_BASE_URL = (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ?? '';

/** The error envelope the API returns (mirrors AllExceptionsFilter on the server). */
interface ErrorEnvelope {
  statusCode: number;
  error: string;
  message: string | string[];
}

/** An API error carrying the server's status and message, for the UI to show. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Access token to send as a bearer credential, where the endpoint requires one. */
  token?: string;
}

/**
 * The one place the mobile app talks to the API. Unwraps the `{ data }` success envelope and
 * turns an error envelope into an ApiError, so screens deal in plain values and a single error
 * type. The base URL comes from EXPO_PUBLIC_API_BASE_URL via app config.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError(0, 'EXPO_PUBLIC_API_BASE_URL is not set.');
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'The server could not be reached.');
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const envelope = payload as ErrorEnvelope | null;
    const message = envelope
      ? Array.isArray(envelope.message)
        ? envelope.message.join(', ')
        : envelope.message
      : `Request failed (${response.status}).`;
    throw new ApiError(response.status, message);
  }

  return (payload as { data: T }).data;
}

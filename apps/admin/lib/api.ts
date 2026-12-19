const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/** The error envelope the API returns (mirrors AllExceptionsFilter on the server). */
interface ErrorEnvelope {
  statusCode: number;
  error: string;
  message: string | string[];
}

/** An API error carrying the server's status and message. */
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
  token?: string;
}

/**
 * The single client-side entry to the API (the admin panel is a static export, so every call
 * runs in the browser). Unwraps the `{ data }` success envelope and raises an ApiError from an
 * error envelope. Base URL comes from NEXT_PUBLIC_API_BASE_URL, inlined at build time.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!API_BASE_URL) throw new ApiError(0, 'NEXT_PUBLIC_API_BASE_URL is not set.');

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

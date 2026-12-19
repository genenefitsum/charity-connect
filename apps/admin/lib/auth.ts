import { apiRequest, ApiError } from './api';

const STORAGE_KEY = 'charity-connect.admin.session';

interface SafeUser {
  id: string;
  displayName: string;
  phoneNumber: string;
  email: string | null;
  role: string;
  locale: string;
  status: string;
  phoneVerified: boolean;
}

interface Session {
  accessToken: string;
  refreshToken: string;
  user: SafeUser;
}

/**
 * Admin-side authentication over the shared sign-in endpoint. Only an administrator may hold a
 * session here (the first authorisation level of §4.2.1.2); a donor or organization account is
 * refused even with correct credentials. The session is kept in localStorage because the panel
 * is a static export with no server to hold it.
 */
export async function signIn(phoneNumber: string, password: string): Promise<SafeUser> {
  const session = await apiRequest<Session>('/auth/login', {
    method: 'POST',
    body: { phoneNumber, password, deviceLabel: 'Admin panel' },
  });
  if (session.user.role !== 'ADMINISTRATOR') {
    throw new ApiError(403, 'This panel is for administrators only.');
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session.user;
}

/** The stored session, or null if not signed in or storage is unavailable (SSR/build). */
export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

/** Clear the stored session, revoking the refresh token server-side on a best-effort basis. */
export async function signOut(): Promise<void> {
  const session = getSession();
  if (session) {
    await apiRequest<{ loggedOut: true }>('/auth/logout', {
      method: 'POST',
      body: { refreshToken: session.refreshToken },
    }).catch(() => undefined);
  }
  localStorage.removeItem(STORAGE_KEY);
}

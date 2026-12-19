import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { apiRequest } from '../api/client';

/** The account as the API returns it (mirrors the server SafeUser). */
export interface SessionUser {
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
  user: SessionUser;
}

interface SessionContextValue {
  user: SessionUser | null;
  accessToken: string | null;
  login: (phoneNumber: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Holds the signed-in session for the whole app. Kept in memory for now; persistence across
 * restarts (secure storage) is a later addition. Screens read `user` to decide what to show
 * and call `login` / `logout`.
 */
export function SessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [session, setSession] = useState<Session | null>(null);

  const login = useCallback(async (phoneNumber: string, password: string) => {
    const result = await apiRequest<Session>('/auth/login', {
      method: 'POST',
      body: { phoneNumber, password, deviceLabel: 'Android app' },
    });
    setSession(result);
  }, []);

  const logout = useCallback(async () => {
    if (session) {
      await apiRequest<{ loggedOut: true }>('/auth/logout', {
        method: 'POST',
        body: { refreshToken: session.refreshToken },
      }).catch(() => undefined);
    }
    setSession(null);
  }, [session]);

  const refreshProfile = useCallback(async () => {
    if (!session) return;
    const user = await apiRequest<SessionUser>('/me', { token: session.accessToken });
    setSession((current) => (current ? { ...current, user } : current));
  }, [session]);

  const value = useMemo<SessionContextValue>(
    () => ({
      user: session?.user ?? null,
      accessToken: session?.accessToken ?? null,
      login,
      logout,
      refreshProfile,
    }),
    [session, login, logout, refreshProfile],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Access the session from any screen. Throws if used outside the provider. */
export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within a SessionProvider.');
  return ctx;
}

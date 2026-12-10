import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setSessionExpiredHandler, toStoredTokens } from '../api/client';
import { authApi } from '../api/endpoints';
import { tokenStore } from '../api/tokens';
import type { CurrentUser } from '../api/types';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  status: AuthStatus;
  user: CurrentUser | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(tokenStore.get() ? 'loading' : 'anonymous');

  const reload = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setStatus('anonymous');
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
      setStatus('authenticated');
    } catch {
      tokenStore.set(null);
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus('anonymous');
    });
    return () => setSessionExpiredHandler(null);
  }, []);

  useEffect(
    () =>
      tokenStore.subscribe((tokens) => {
        if (!tokens) {
          setUser(null);
          setStatus('anonymous');
        }
      }),
    []
  );

  const login = useCallback(async (email: string, password: string) => {
    const response = await authApi.login(email.trim().toLowerCase(), password);
    tokenStore.set(toStoredTokens(response));
    const me = await authApi.me();
    setUser(me);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    const tokens = tokenStore.get();
    if (tokens) {
      try {
        await authApi.logout(tokens.refreshToken);
      } catch {
        void 0;
      }
    }
    tokenStore.set(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAdmin: Boolean(user?.roles.includes('ROLE_ADMIN')),
      login,
      logout,
      reload
    }),
    [status, user, login, logout, reload]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

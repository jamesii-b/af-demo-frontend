import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { ApiClient } from '../api';
import type { LoginInput, RegisterInput, User } from '../api';
import { tokenStore } from './tokenStore';

interface AuthContextValue {
  api: ApiClient;
  token: string | null;
  isAuthenticated: boolean;
  login: (input: LoginInput, options?: { remember?: boolean }) => Promise<void>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children, api: injected }: { children: ReactNode; api?: ApiClient }) {
  const [token, setToken] = useState<string | null>(() => tokenStore.get());
  const api = useMemo(() => injected ?? new ApiClient(() => tokenStore.get()), [injected]);

  const login = useCallback(
    async (input: LoginInput, options: { remember?: boolean } = {}) => {
      const res = await api.login(input);
      tokenStore.set(res.access_token, options.remember);
      setToken(res.access_token);
    },
    [api],
  );

  const register = useCallback((input: RegisterInput) => api.register(input), [api]);

  const logout = useCallback(() => {
    tokenStore.clear();
    setToken(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ api, token, isAuthenticated: token !== null, login, register, logout }),
    [api, token, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

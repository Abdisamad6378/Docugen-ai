import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api('/auth/me');
      setUser(data.user);
      setUsage(data.usage);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUnauthorized = () => setUser(null);
    window.addEventListener('docugen:unauthorized', onUnauthorized);
    return () => window.removeEventListener('docugen:unauthorized', onUnauthorized);
  }, [refresh]);

  const authenticate = useCallback(
    async (path, body) => {
      const data = await api(path, { method: 'POST', body });
      tokenStore.set(data.token);
      setUser(data.user);
      await refresh();
    },
    [refresh],
  );

  const value = useMemo(
    () => ({
      user,
      usage,
      loading,
      refresh,
      /** Replace the signed-in user after a profile change; pass token when the server issued a new one. */
      updateUser: (nextUser, token) => {
        if (token) tokenStore.set(token);
        setUser(nextUser);
      },
      login: (email, password) => authenticate('/auth/login', { email, password }),
      signup: (name, email, password) => authenticate('/auth/signup', { name, email, password }),
      logout: () => {
        tokenStore.clear();
        setUser(null);
        setUsage(null);
      },
    }),
    [user, usage, loading, refresh, authenticate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

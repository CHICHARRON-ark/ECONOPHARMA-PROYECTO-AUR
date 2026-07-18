import { useCallback, useEffect, useState } from 'react';
import { restoreSession, loginUser, logoutUser } from '../services/authService';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const sessionUser = await restoreSession();
        if (!active) return;
        setUser(sessionUser);
      } finally {
        if (active) setReady(true);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthLoading(true);
    try {
      const result = await loginUser(credentials);
      if (result.ok) {
        setUser(result.user);
      }
      return result;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, authLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

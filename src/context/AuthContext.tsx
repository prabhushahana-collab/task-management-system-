import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import type { User } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  register: (payload: { username: string; email: string; password: string }) => Promise<User>;
  login: (payload: { email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setPreference } = useTheme();

  const refreshUser = useCallback(async () => {
    try {
      const current = await authApi.me();
      setUser(current);
      if (current.theme_preference) {
        setPreference(current.theme_preference);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setPreference]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const register = useCallback(
    async (payload: { username: string; email: string; password: string }) => {
      const res = await authApi.register(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const res = await authApi.login(payload);
      setUser(res.user);
      if (res.user.theme_preference) {
        setPreference(res.user.theme_preference);
      }
      return res.user;
    },
    [setPreference]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { apiFetch } from '../utils/api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  backendReachable: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'smartsniffer_token';
const USER_KEY = 'smartsniffer_user';
const LOCAL_USERS_KEY = 'smartsniffer_local_users';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const [backendReachable, setBackendReachable] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      await apiFetch('/api/health');
      setBackendReachable(true);
      if (token && !token.startsWith('local_')) {
        const res = await apiFetch<{ user: User }>('/api/auth/me', {}, token);
        setUser(res.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      }
    } catch {
      setBackendReachable(false);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const persistSession = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setBackendReachable(true);
      persistSession(res.token, res.user);
      return;
    } catch (err) {
      // Fallback to local browser auth only if backend server is offline
      if (err instanceof TypeError) {
        setBackendReachable(false);
        const normalized = email.trim().toLowerCase();
        if (normalized === 'demo@smartsniffer.io' && password === 'SmartSniffer2026!') {
          persistSession('local_demo_token', {
            id: 'usr_demo_01',
            name: 'SmartSniffer Demo User',
            email: 'demo@smartsniffer.io',
            role: 'engineer',
          });
          return;
        }
        const raw = localStorage.getItem(LOCAL_USERS_KEY);
        const localUsers: Array<User & { password: string }> = raw ? JSON.parse(raw) : [];
        const match = localUsers.find((u) => u.email === normalized && u.password === password);
        if (!match) {
          throw new Error('Invalid email or password (offline mode)');
        }
        persistSession(`local_${match.id}`, {
          id: match.id,
          name: match.name,
          email: match.email,
          role: match.role,
        });
        return;
      }
      throw err;
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setBackendReachable(true);
      persistSession(res.token, res.user);
      return;
    } catch (err) {
      if (err instanceof TypeError) {
        setBackendReachable(false);
        const normalized = email.trim().toLowerCase();
        const raw = localStorage.getItem(LOCAL_USERS_KEY);
        const localUsers: Array<User & { password: string }> = raw ? JSON.parse(raw) : [];
        if (localUsers.some((u) => u.email === normalized)) {
          throw new Error('Account already exists locally');
        }
        const newUser: User & { password: string } = {
          id: `usr_${Date.now()}`,
          name: name.trim(),
          email: normalized,
          role: 'engineer',
          password,
        };
        localUsers.push(newUser);
        localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));
        persistSession(`local_${newUser.id}`, {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
        });
        return;
      }
      throw err;
    }
  };

  const loginDemo = async () => {
    await login('demo@smartsniffer.io', 'SmartSniffer2026!');
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        backendReachable,
        login,
        register,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

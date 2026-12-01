import { useState, useEffect, useCallback } from 'react';
import { apiClient, extractApiError } from '../api/axios';
import type { SafeUser } from '../types/chat.types';

export function useAuth() {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [socketToken, setSocketToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiClient
      .get<{ user: SafeUser; socketToken: string }>('/auth/me', { signal: controller.signal })
      .then((res) => {
        setUser(res.data.user);
        setSocketToken(res.data.socketToken);
      })
      .catch(() => {
        setUser(null);
        setSocketToken(null);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const authenticate = useCallback(
    async (mode: 'login' | 'register', payload: { username: string; password: string; avatarColor?: string }) => {
      setError(null);
      try {
        const res = await apiClient.post<{ user: SafeUser; socketToken: string }>(`/auth/${mode}`, payload);
        setUser(res.data.user);
        setSocketToken(res.data.socketToken);
      } catch (err) {
        setError(extractApiError(err));
        throw err;
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    await apiClient.post('/auth/logout');
    setUser(null);
    setSocketToken(null);
  }, []);

  return { user, socketToken, loading, error, authenticate, logout, clearError: () => setError(null) };
}
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Schemas } from '@vivu/api-client';
import { endSession, onSessionChange, publicApi, refreshSession, startSession } from './api';
import { AuthContext } from './auth-context';

const message = (error: unknown) => (error as { detail?: string } | undefined)?.detail ?? 'Không kết nối được máy chủ';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Schemas['UserResponse'] | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const off = onSessionChange(setUser);
    refreshSession().finally(() => setReady(true)); // restore the session saved in secure storage
    return off;
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      login: async (email: string, password: string) => {
        const { data, error } = await publicApi.POST('/api/v1/auth/login', { body: { email, password } });
        if (!data) return message(error);
        await startSession(data);
        return null;
      },
      register: async (fullName: string, email: string, password: string) => {
        const { data, error } = await publicApi.POST('/api/v1/auth/register', { body: { fullName, email, password } });
        if (!data) return message(error);
        await startSession(data);
        return null;
      },
      logout: endSession,
    }),
    [user, ready],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { createVivuClient, type Schemas } from '@vivu/api-client';
import { tokenStore } from './token-store';

/**
 * API base URL: EXPO_PUBLIC_API_URL if set; otherwise, in development, the same machine that serves the JS bundle
 * (so Expo Go on a physical phone reaches the laptop's API), the Android emulator host alias, or localhost on web.
 */
function apiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web') return 'http://localhost:8080';
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && host !== 'localhost') return `http://${host}:8080`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
}

export const API_URL = apiUrl();

type Session = { accessToken: string; expiresAt: number; user: Schemas['UserResponse'] };

let session: Session | null = null;
let refreshing: Promise<Session | null> | null = null;
const listeners = new Set<(user: Schemas['UserResponse'] | null) => void>();

export const publicApi = createVivuClient(API_URL);

export function onSessionChange(fn: (user: Schemas['UserResponse'] | null) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export async function startSession(t: Schemas['TokenResponse']) {
  await tokenStore.set(t.refreshToken!);
  session = { accessToken: t.accessToken!, expiresAt: Date.now() + ((t.expiresIn ?? 900) - 30) * 1000, user: t.user! };
  listeners.forEach((l) => l(session!.user));
}

export async function endSession() {
  const refreshToken = await tokenStore.get();
  if (refreshToken) await publicApi.POST('/api/v1/auth/logout', { body: { refreshToken } }).catch(() => undefined);
  await tokenStore.clear();
  session = null;
  listeners.forEach((l) => l(null));
}

/** Restores the session after an app restart, or rotates an expiring access token. Single-flight. */
export async function refreshSession(): Promise<Session | null> {
  refreshing ??= (async () => {
    const refreshToken = await tokenStore.get();
    if (!refreshToken) return null;
    const { data } = await publicApi.POST('/api/v1/auth/refresh', { body: { refreshToken } });
    if (!data) {
      await tokenStore.clear();
      session = null;
      listeners.forEach((l) => l(null));
      return null;
    }
    await startSession(data);
    return session;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function validToken() {
  if (session && Date.now() < session.expiresAt) return session.accessToken;
  return (await refreshSession())?.accessToken;
}

/** Typed client for signed-in calls; a fresh token is attached to every request. */
export const api = createVivuClient(API_URL, validToken);

export function unwrap<T>(r: { data?: T; error?: unknown }): T {
  if (r.data !== undefined) return r.data;
  throw new Error((r.error as { detail?: string } | undefined)?.detail ?? 'Không kết nối được máy chủ');
}

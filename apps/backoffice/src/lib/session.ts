import { createVivuClient, type Schemas } from '@vivu/api-client'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'
const STORAGE_KEY = 'vivu.backoffice.session'

export type Role = 'PARTNER' | 'ADMIN'
type Session = { accessToken: string; refreshToken: string; expiresAt: number; user: Schemas['UserResponse'] }

/**
 * Back-office session. The access token lives only in memory; the refresh token is kept in sessionStorage so a
 * page reload does not log staff out, and it disappears when the tab closes. (A BFF with httpOnly cookies, as the
 * customer website uses, is the stricter option; see apps/backoffice/README.md.)
 */
let current: Session | null = load()

export const currentUser = () => current?.user ?? null
let refreshing: Promise<Session | null> | null = null

function load(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function save(s: Session | null) {
  current = s
  if (s) sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...s, accessToken: '' }))
  else sessionStorage.removeItem(STORAGE_KEY)
}

export function fromTokens(t: Schemas['TokenResponse']): Session {
  return {
    accessToken: t.accessToken!,
    refreshToken: t.refreshToken!,
    expiresAt: Date.now() + ((t.expiresIn ?? 900) - 30) * 1000,
    user: t.user!,
  }
}

export const publicClient = createVivuClient(API_URL)

/** Returns a valid access token, refreshing (single-flight) when it is missing or about to expire. */
async function validToken(): Promise<string | undefined> {
  if (!current) return undefined
  if (current.accessToken && Date.now() < current.expiresAt) return current.accessToken
  refreshing ??= publicClient
    .POST('/api/v1/auth/refresh', { body: { refreshToken: current.refreshToken } })
    .then(({ data }) => {
      const next = data ? fromTokens(data) : null
      save(next)
      if (!next) window.dispatchEvent(new Event('vivu:logged-out'))
      return next
    })
    .finally(() => {
      refreshing = null
    })
  return (await refreshing)?.accessToken
}

/** Typed API client used by every screen; attaches a fresh token to each request. */
export const api = createVivuClient(API_URL, validToken)


export function currentRefreshToken() {
  return current?.refreshToken
}

export function roleOf(user: Schemas['UserResponse'] | null | undefined): Role | null {
  const roles = user?.roles ?? []
  return roles.includes('ADMIN') ? 'ADMIN' : roles.includes('PARTNER') ? 'PARTNER' : null
}

/** Unwraps an openapi-fetch result, throwing the API's problem detail message on error. */
export function unwrap<T>(r: { data?: T; error?: unknown }): T {
  if (r.data !== undefined) return r.data
  throw new Error((r.error as { detail?: string } | undefined)?.detail ?? 'Đã có lỗi xảy ra')
}

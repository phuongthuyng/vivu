import { createContext, use } from 'react'
import type { Schemas } from '@vivu/api-client'
import type { Role } from './session'

export type AuthValue = {
  user: Schemas['UserResponse'] | null
  role: Role | null
  login: (email: string, password: string) => Promise<string | null>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

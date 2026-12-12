import { useEffect, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../lib/auth-context'
import type { Role } from '../lib/session'

/** Client-side guard for navigation only; the API enforces roles and ownership on every request. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const auth = useAuth()
  useEffect(() => {
    const onLoggedOut = () => void auth.logout()
    window.addEventListener('vivu:logged-out', onLoggedOut)
    return () => window.removeEventListener('vivu:logged-out', onLoggedOut)
  }, [auth])
  if (!auth.role) return <Navigate to="/login" replace />
  if (auth.role !== role) return <Navigate to={auth.role === 'ADMIN' ? '/admin' : '/extranet'} replace />
  return children
}


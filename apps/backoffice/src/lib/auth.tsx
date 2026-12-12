import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { currentRefreshToken, currentUser, fromTokens, publicClient, roleOf, save } from './session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(currentUser())

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await publicClient.POST('/api/v1/auth/login', { body: { email, password } })
    if (!data) return (error as { detail?: string } | undefined)?.detail ?? 'Không kết nối được máy chủ'
    if (!roleOf(data.user)) return 'Tài khoản này không có quyền vào trang quản trị'
    save(fromTokens(data))
    setUser(data.user!)
    return null
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = currentRefreshToken()
    if (refreshToken) await publicClient.POST('/api/v1/auth/logout', { body: { refreshToken } }).catch(() => undefined)
    save(null)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, role: roleOf(user), login, logout }), [user, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}

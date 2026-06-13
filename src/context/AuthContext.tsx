import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { authApi, type AuthResponse } from '../services/api'

interface User {
  username: string
  churchId?: string
  phoneNumber?: string
  permissions?: string[]
  roles?: string[]
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<string | null>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

function parseToken(token: string): User | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return {
      username: payload.sub || payload.username || '',
      churchId: payload.churchId,
      phoneNumber: payload.phoneNumber,
      permissions: payload.permissions || [],
      roles: payload.roles ?? (payload.role ? [payload.role] : []),
    }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const token = localStorage.getItem('accessToken')
    return token ? parseToken(token) : null
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      const u = parseToken(token)
      setUser(u)
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (username: string, password: string): Promise<string | null> => {
    const res = await authApi.login({ username, password })
    if (res.error) return res.error
    const raw = res.data
    const accessToken = typeof raw === 'string' ? raw : (raw as AuthResponse)?.accessToken ?? (raw as Record<string, string>)?.token
    const refreshToken = typeof raw === 'string' ? raw : (raw as AuthResponse)?.refreshToken
    if (!accessToken) return 'Invalid response from server'
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    setUser(parseToken(accessToken))
    return null
  }, [])

  const logout = useCallback(async () => {
    const accessToken = localStorage.getItem('accessToken') || ''
    const refreshToken = localStorage.getItem('refreshToken') || ''
    await authApi.logout({ accessToken, refreshToken })
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

const superAdminRoles = new Set(['CHURCH_SUPER_ADMIN', 'SYSTEM_ADMIN'])

export function hasPermission(user: User | null, permission: string): boolean {
  if (!user) return false
  if (user.permissions?.includes(permission)) return true
  if (user.roles?.some((r) => superAdminRoles.has(r))) return true
  return false
}

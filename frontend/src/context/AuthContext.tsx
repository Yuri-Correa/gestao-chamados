import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, getStoredToken, setStoredToken } from '../api/client'
import {
  canAccessAdminUsers,
  canAccessCategorySettings,
  canAccessLgpd,
  canAccessNotifications,
  canAccessReports,
  canAccessSlaSettings,
  getFeatureFlags,
  type FeatureFlags,
} from '../features/featureGates'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  flags: FeatureFlags
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  canAdminUsers: boolean
  canNotifications: boolean
  canReports: boolean
  canSlaSettings: boolean
  canCategorySettings: boolean
  canLgpd: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadUser = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setIsLoading(false)
      return
    }

    try {
      const me = await api.auth.me()
      setUser(me)
    } catch {
      setStoredToken(null)
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUser()
  }, [loadUser])

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null)
    }
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.auth.login(email, password)
    setStoredToken(response.token)
    setUser(response.user)
  }, [])

  const logout = useCallback(() => {
    setStoredToken(null)
    setUser(null)
  }, [])

  const flags = useMemo(
    () => getFeatureFlags(user?.demoScenario ?? 'Essential'),
    [user?.demoScenario],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      flags,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      refreshUser: loadUser,
      canAdminUsers: user ? canAccessAdminUsers(user.role) : false,
      canCategorySettings: user ? canAccessCategorySettings(user.role) : false,
      canNotifications: canAccessNotifications(flags),
      canReports: canAccessReports(flags),
      canSlaSettings: user ? canAccessSlaSettings(user.role, flags) : false,
      canLgpd: canAccessLgpd(flags),
    }),
    [user, flags, isLoading, login, logout, loadUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider')
  }
  return ctx
}

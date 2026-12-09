import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('fixnear_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('fixnear_token'))
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('fixnear_token')))

  const clearSession = useCallback(() => {
    localStorage.removeItem('fixnear_token')
    localStorage.removeItem('fixnear_user')
    setToken(null)
    setUser(null)
  }, [])

  const saveSession = useCallback((accessToken, userData) => {
    localStorage.setItem('fixnear_token', accessToken)
    localStorage.setItem('fixnear_user', JSON.stringify(userData))
    setToken(accessToken)
    setUser(userData)
  }, [])

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('fixnear_token')) {
      setLoading(false)
      return null
    }
    try {
      const { data } = await api.get('/api/auth/me')
      localStorage.setItem('fixnear_user', JSON.stringify(data))
      setUser(data)
      return data
    } catch {
      clearSession()
      return null
    } finally {
      setLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    refreshUser()
    const handleUnauth = () => clearSession()
    window.addEventListener('fixnear:unauthorized', handleUnauth)
    return () => window.removeEventListener('fixnear:unauthorized', handleUnauth)
  }, [refreshUser, clearSession])

  const login = async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password })
    saveSession(data.access_token, data.user)
    return data.user
  }

  const registerCustomer = async (payload) => {
    const { data } = await api.post('/api/auth/register/customer', payload)
    saveSession(data.access_token, data.user)
    return data.user
  }

  const registerProvider = async (payload) => {
    const { data } = await api.post('/api/auth/register/provider', payload)
    saveSession(data.access_token, data.user)
    return data.user
  }

  const logout = () => {
    clearSession()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        registerCustomer,
        registerProvider,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

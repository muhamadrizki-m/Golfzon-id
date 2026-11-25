import { createContext, useContext, useEffect, useState } from 'react'
import { authApi } from '../services/authApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    authApi.me()
      .then(({ user: currentUser }) => { if (active) setUser(currentUser) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function login(credentials) {
    const result = await authApi.login(credentials)
    if (result.user) setUser(result.user)
    return result
  }

  async function verifyLoginOtp(email, code) {
    const result = await authApi.verifyLoginOtp(email, code)
    setUser(result.user)
    return result
  }

  async function resendLoginOtp(email) {
    return authApi.resendLoginOtp(email)
  }

  async function register(details) {
    return authApi.register(details)
  }

  async function verifyRegistrationOtp(email, code) {
    return authApi.verifyRegistrationOtp(email, code)
  }

  async function resendRegistrationOtp(email) {
    return authApi.resendRegistrationOtp(email)
  }

  async function googleLogin(credential) {
    const result = await authApi.googleLogin(credential)
    setUser(result.user)
    return result
  }

  async function googleRegister(credential, password) {
    return authApi.googleRegister(credential, password)
  }

  async function logout() {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyLoginOtp, resendLoginOtp, register, verifyRegistrationOtp, resendRegistrationOtp, googleLogin, googleRegister, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider.')
  return context
}

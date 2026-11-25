const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.')
  }

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.message || 'Permintaan gagal. Coba lagi.')
  return payload
}

export const authApi = {
  login: (credentials) => request('/app/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  verifyLoginOtp: (email, code) => request('/app/auth/login/verify-otp', { method: 'POST', body: JSON.stringify({ email, code }) }),
  resendLoginOtp: (email) => request('/app/auth/login/resend-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  register: (details) => request('/app/auth/register/request-otp', { method: 'POST', body: JSON.stringify(details) }),
  verifyRegistrationOtp: (email, code) => request('/app/auth/register/verify-otp', { method: 'POST', body: JSON.stringify({ email, code }) }),
  resendRegistrationOtp: (email) => request('/app/auth/register/resend-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  googleLogin: (credential) => request('/app/auth/google', { method: 'POST', body: JSON.stringify({ credential, flow: 'login' }) }),
  googleRegister: (credential, password) => request('/app/auth/google', { method: 'POST', body: JSON.stringify({ credential, password, flow: 'register' }) }),
  me: () => request('/app/auth/me'),
  logout: () => request('/app/auth/logout', { method: 'POST', body: '{}' }),
}

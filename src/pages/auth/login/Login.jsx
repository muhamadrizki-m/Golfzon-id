import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import GoogleSignInButton from '../../../components/auth/GoogleSignInButton'
import '../../../styles/Login.css'

const LOGIN_OTP_SESSION_KEY = 'golfzon-login-otp-session'

function readPendingLoginOtp() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LOGIN_OTP_SESSION_KEY) || 'null')
    return typeof saved?.email === 'string' ? saved.email : ''
  } catch {
    return ''
  }
}

function savePendingLoginOtp(email) {
  try {
    sessionStorage.setItem(LOGIN_OTP_SESSION_KEY, JSON.stringify({ email }))
  } catch {
    // Keep OTP flow usable when browser storage is unavailable.
  }
}

function clearPendingLoginOtp() {
  try {
    sessionStorage.removeItem(LOGIN_OTP_SESSION_KEY)
  } catch {
    // Ignore storage errors and continue closing the dialog.
  }
}

function Login({ onClose, onRegister }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState(location.state?.message || '')
  const [submitting, setSubmitting] = useState(false)
  const [otpEmail, setOtpEmail] = useState(readPendingLoginOtp)
  const [otpStepOpen, setOtpStepOpen] = useState(() => Boolean(readPendingLoginOtp()))
  const loginRequestInFlight = useRef(false)
  const { login, verifyLoginOtp, resendLoginOtp, googleLogin } = useAuth()

  function goToRegister() {
    if (onRegister) {
      onRegister()
      return
    }
    navigate('/register')
  }

  function browseAsGuest() {
    if (onClose) onClose()
    else navigate('/')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (loginRequestInFlight.current) return
    loginRequestInFlight.current = true
    setMessage('')
    setSubmitting(true)
    const formData = new FormData(event.currentTarget)
    try {
      const result = await login({ email: formData.get('email'), password: formData.get('password') })
      if (result.user) {
        navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
      } else {
        const email = result.email || formData.get('email').trim().toLowerCase()
        setOtpEmail(email)
        setOtpStepOpen(true)
        savePendingLoginOtp(email)
        setMessage('')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      loginRequestInFlight.current = false
      setSubmitting(false)
    }
  }

  async function handleVerifyLoginOtp(event) {
    event.preventDefault()
    const code = new FormData(event.currentTarget).get('otp').trim()
    setMessage('')
    setSubmitting(true)
    try {
      await verifyLoginOtp(otpEmail, code)
      clearPendingLoginOtp()
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResendLoginOtp() {
    if (loginRequestInFlight.current) return
    loginRequestInFlight.current = true
    setMessage('')
    setSubmitting(true)
    try {
      const result = await resendLoginOtp(otpEmail)
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    } finally {
      loginRequestInFlight.current = false
      setSubmitting(false)
    }
  }

  function closeOtpDialog() {
    clearPendingLoginOtp()
    setOtpStepOpen(false)
    setOtpEmail('')
    setMessage('')
  }

  async function handleGoogleCredential(credential) {
    setMessage('')
    setSubmitting(true)
    try {
      await googleLogin(credential)
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      aria-labelledby={otpStepOpen ? 'login-otp-title' : 'login-title'}
      aria-modal="true"
      className={`auth-popup ${otpStepOpen ? 'auth-popup--register' : 'auth-popup--login'}`}
      role="dialog"
    >
      <header className={`auth-popup-header ${otpStepOpen ? 'auth-popup-header--register' : 'auth-popup-header--login'}`}>
        {otpStepOpen ? (
          <h1 id="login-otp-title">Masukkan kode OTP</h1>
        ) : (
          <h1 id="login-title">We've Got the Perfect Swing<br />for You!</h1>
        )}
        <img alt="" aria-hidden="true" className={otpStepOpen ? 'register-otp-art' : 'login-popup-art'} src="/login-popup-close.png" />
      </header>

      <div className={`auth-popup-content ${otpStepOpen ? 'auth-popup-content--register' : 'auth-popup-content--login'}`}>
        {otpStepOpen ? (
          <>
            <p className="register-step-intro">Kami mengirim kode 6 digit ke <strong>{otpEmail}</strong>. Kode berlaku selama 5 menit.</p>
            <div className="register-email-correction">
              <span>Bukan email Anda?</span>
              <button className="register-change-email" onClick={closeOtpDialog} type="button">Ubah email</button>
            </div>
            <form onSubmit={handleVerifyLoginOtp}>
              <div className="form-field">
                <label htmlFor="login-otp">Kode OTP</label>
                <input autoComplete="one-time-code" autoFocus id="login-otp" inputMode="numeric" maxLength="6" minLength="6" name="otp" pattern="[0-9]{6}" placeholder="000000" required />
              </div>
              <p aria-live="polite" className="form-message" role="status">{message}</p>
              <button className="login-submit" disabled={submitting} type="submit">{submitting ? 'Memverifikasi…' : 'Verifikasi dan masuk'}</button>
              <button className="register-resend-otp" disabled={submitting} onClick={handleResendLoginOtp} type="button">Kirim ulang kode</button>
            </form>
          </>
        ) : (
          <>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              autoComplete="email"
              id="email"
              name="email"
              placeholder="Masukkan email"
              required
              type="email"
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <div className="password-control">
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                placeholder="Masukkan password"
                required
                type={showPassword ? 'text' : 'password'}
              />
              <button
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  {showPassword ? (
                    <>
                      <path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.5 5.1 9 7-.2.7-.8 1.7-1.7 2.7M6.2 6.2C3.8 7.8 2.2 10.4 2 12c.3 1.2 3.6 7 10 7 1.1 0 2.1-.2 3-.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </>
                  ) : (
                    <>
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          <button className="login-submit" disabled={submitting} type="submit">{submitting ? 'Memproses…' : 'Masuk'}</button>
          <div aria-hidden="true" className="login-divider"><span>atau</span></div>
          <GoogleSignInButton onCredential={handleGoogleCredential} onError={setMessage} />
          <button className="login-guest" onClick={browseAsGuest} type="button">Browse as a guest</button>
          <p aria-live="polite" className="form-message" role="status">{message}</p>
        </form>

        <div className="auth-popup-switch">
          <span>Belum punya akun?</span>
          <button onClick={goToRegister} type="button">Daftar</button>
        </div>
          </>
        )}
      </div>
    </section>
  )
}

export default Login

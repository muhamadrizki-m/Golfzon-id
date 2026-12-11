import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import GoogleSignInButton from '../../../components/auth/GoogleSignInButton'
import './Login.css'

function Login({ onClose, onRegister }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState(location.state?.message || '')
  const [submitting, setSubmitting] = useState(false)
  const [otpStepOpen, setOtpStepOpen] = useState(false)
  const [otpEmail, setOtpEmail] = useState('')
  const { login, verifyLoginOtp, resendLoginOtp, googleLogin } = useAuth()

  function goToRegister() {
    if (onRegister) {
      onRegister()
      return
    }
    navigate('/register')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setSubmitting(true)
    const formData = new FormData(event.currentTarget)
    try {
      const result = await login({ email: formData.get('email'), password: formData.get('password') })
      if (result.user) {
        navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
      } else {
        setOtpEmail(result.email || formData.get('email').trim().toLowerCase())
        setOtpStepOpen(true)
        setMessage('')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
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
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResendLoginOtp() {
    setMessage('')
    setSubmitting(true)
    try {
      const result = await resendLoginOtp(otpEmail)
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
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
      aria-labelledby="login-title"
      aria-modal="true"
      className="auth-popup auth-popup--login"
      role="dialog"
    >
      <header className="auth-popup-header auth-popup-header--login">
        <p className="scene-kicker">GOLFZON ID</p>
        <h1>Belum punya akun?</h1>
        <p>Hubungi administrator untuk mendapatkan akses dan mulai mengatur sesi bermain Anda.</p>
        <button aria-label="Tutup" className="auth-popup-close" onClick={onClose} type="button">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="auth-popup-content auth-popup-content--login">
        <p className="form-eyebrow">SELAMAT DATANG KEMBALI</p>
        <h2 id="login-title">Masuk</h2>
        <p className="form-intro">Masukkan email dan password untuk melanjutkan.</p>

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
          <p aria-live="polite" className="form-message" role="status">{message}</p>
        </form>

        <div className="auth-popup-switch">
          <span>Belum punya akun?</span>
          <button onClick={goToRegister} type="button">Daftar</button>
        </div>
      </div>

      {otpStepOpen && (
        <div className="login-otp-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setOtpStepOpen(false) }}>
          <section aria-labelledby="login-otp-title" aria-modal="true" className="login-otp-dialog" role="dialog">
            <button aria-label="Tutup" className="login-otp-close" onClick={() => setOtpStepOpen(false)} type="button">×</button>
            <p className="form-eyebrow">VERIFIKASI LOGIN</p>
            <h2 id="login-otp-title">Masukkan kode OTP</h2>
            <p className="form-intro">Kami mengirim kode 6 digit ke <strong>{otpEmail}</strong>. Kode berlaku selama 5 menit.</p>
            <form onSubmit={handleVerifyLoginOtp}>
              <div className="form-field">
                <label htmlFor="login-otp">Kode OTP</label>
                <input autoComplete="one-time-code" autoFocus id="login-otp" inputMode="numeric" maxLength="6" minLength="6" name="otp" pattern="[0-9]{6}" placeholder="000000" required />
              </div>
              <button className="login-submit" disabled={submitting} type="submit">{submitting ? 'Memverifikasi…' : 'Verifikasi dan masuk'}</button>
              <button className="login-otp-resend" disabled={submitting} onClick={handleResendLoginOtp} type="button">Kirim ulang kode</button>
              <p aria-live="polite" className="form-message" role="status">{message}</p>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export default Login

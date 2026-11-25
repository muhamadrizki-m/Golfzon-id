import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Login.css'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('Halaman ini belum terhubung ke layanan login.')
  }

  return (
    <main className="login-page">
      <section className="login-scene" aria-label="Golfzon ID">
        <header className="brand-lockup">
        </header>

        <div className="scene-copy">
          <p className="scene-kicker">GOLFZON ID</p>
          <h1>Belum punya akun?</h1>
          <p>Hubungi administrator untuk mendapatkan akses dan mulai mengatur sesi bermain Anda.</p>
        </div>

        <div className="scene-footer"><span>GOLFZON ID</span><span>BOOK YOUR NEXT GAME</span></div>
      </section>

      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-form-wrap">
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
                placeholder="Mashukkan email"
                required
                type="email"
              />
            </div>

            <div className="form-field">
              <div className="password-label-row">
                <label htmlFor="password">Password</label>
              </div>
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
                  {showPassword ? 'SEMBUNYIKAN' : 'TAMPILKAN'}
                </button>
              </div>
            </div>

            <button className="login-submit" type="submit">Masuk</button>
            <p aria-live="polite" className="form-message" role="status">{message}</p>
          </form>

          <p className="login-help">Belum punya akun? <Link to="/register">Daftar</Link></p>
        </div>
        <footer className="panel-footer"><span>© 2026 Golfzon ID</span><span>Booking lebih mudah, permainan lebih dekat.</span></footer>
      </section>
    </main>
  )
}

export default Login

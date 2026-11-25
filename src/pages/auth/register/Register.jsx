import { useState } from "react";
import { Link } from "react-router-dom";
import "../login/Login.css";
import "./Register.css";

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (formData.get("password") !== formData.get("confirm-password")) {
      setMessage("Konfirmasi password belum sama.");
      return;
    }
    setMessage("Form registrasi belum terhubung ke layanan akun.");
  }

  return (
    <main className="login-page register-page">
      <section aria-label="GOLFZON ID" className="login-scene">
        <div className="scene-copy">
          <p className="scene-kicker">GOLFZON ID</p>
          <h1>Mulai bermain bersama.</h1>
          <p>Buat akun untuk mengatur sesi bermain dan booking GOLFZON Anda.</p>
        </div>
        <div className="scene-footer"><span>GOLFZON ID</span><span>BOOK YOUR NEXT GAME</span></div>
      </section>

      <section aria-labelledby="register-title" className="login-panel register-panel">
        <div className="login-form-wrap register-form-wrap">
          <p className="form-eyebrow">AKUN BARU</p>
          <h2 id="register-title">Daftar</h2>
          <p className="form-intro">Lengkapi data untuk membuat akun GOLFZON ID.</p>

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="register-name">Nama lengkap</label>
              <input autoComplete="name" id="register-name" maxLength="100" name="name" placeholder="Masukkan nama lengkap" required />
            </div>

            <div className="form-field">
              <label htmlFor="register-email">Email</label>
              <input autoComplete="email" id="register-email" name="email" placeholder="Masukkan email" required type="email" />
            </div>

            <div className="form-field">
              <label htmlFor="register-password">Password</label>
              <div className="password-control">
                <input autoComplete="new-password" id="register-password" minLength="8" name="password" placeholder="Minimal 8 karakter" required type={showPassword ? "text" : "password"} />
                <button aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
                  {showPassword ? "SEMBUNYIKAN" : "TAMPILKAN"}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="confirm-password">Konfirmasi password</label>
              <input autoComplete="new-password" id="confirm-password" minLength="8" name="confirm-password" placeholder="Ulangi password" required type={showPassword ? "text" : "password"} />
            </div>

            <button className="login-submit" type="submit">Buat akun</button>
            <p aria-live="polite" className="form-message" role="status">{message}</p>
          </form>

          <p className="login-help">Sudah punya akun? <Link to="/">Masuk</Link></p>
        </div>
        <footer className="panel-footer"><span>© 2026 Golfzon ID</span><span>Booking lebih mudah, permainan lebih dekat.</span></footer>
      </section>
    </main>
  );
}

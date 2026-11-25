import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/AuthContext";
import GoogleSignInButton from "../../../components/auth/GoogleSignInButton";
import "../login/Login.css";
import "./Register.css";

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [passwordStepOpen, setPasswordStepOpen] = useState(false);
  const [otpStepOpen, setOtpStepOpen] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [googleCredential, setGoogleCredential] = useState("");
  const { register, verifyRegistrationOtp, resendRegistrationOtp, googleRegister } = useAuth();
  const navigate = useNavigate();

  async function handleGoogleCredential(credential) {
    setMessage("");
    setGoogleCredential(credential);
    setPasswordStepOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (formData.get("password") !== formData.get("confirm-password")) {
      setMessage("Konfirmasi password belum sama.");
      return;
    }
    setMessage("");
    setSubmitting(true);
    try {
      const email = formData.get("email").trim().toLowerCase();
      await register({
        nama: formData.get("name").trim(),
        email,
        password: formData.get("password"),
      });
      setOtpEmail(email);
      setOtpStepOpen(true);
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("otp").trim();
    setMessage("");
    setSubmitting(true);
    try {
      await verifyRegistrationOtp(otpEmail, code);
      navigate("/login", { replace: true, state: { message: "Email terverifikasi dan akun berhasil dibuat. Silakan masuk." } });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendOtp() {
    setMessage("");
    setSubmitting(true);
    try {
      const result = await resendRegistrationOtp(otpEmail);
      setMessage(result.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (formData.get("password") !== formData.get("confirm-password")) {
      setMessage("Konfirmasi password belum sama.");
      return;
    }
    setMessage("");
    setSubmitting(true);
    try {
      const password = formData.get("password");
      await googleRegister(googleCredential, password);
      navigate("/login", { replace: true, state: { message: "Akun berhasil dibuat. Silakan masuk." } });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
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
              <label htmlFor="register-password-manual">Password</label>
              <div className="password-control">
                <input autoComplete="new-password" id="register-password-manual" minLength="8" name="password" placeholder="Minimal 8 karakter" required type={showPassword ? "text" : "password"} />
                <button aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
                  {showPassword ? "SEMBUNYIKAN" : "TAMPILKAN"}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="confirm-password-manual">Konfirmasi password</label>
              <input autoComplete="new-password" id="confirm-password-manual" minLength="8" name="confirm-password" placeholder="Ulangi password" required type={showPassword ? "text" : "password"} />
            </div>

            <button className="login-submit" disabled={submitting} type="submit">{submitting ? "Memproses…" : "Buat akun"}</button>
          </form>

          <div aria-hidden="true" className="login-divider"><span>atau</span></div>
          <GoogleSignInButton onCredential={handleGoogleCredential} onError={setMessage} text="signup_with" />
          <p aria-live="polite" className="form-message" role="status">{message}</p>

          <p className="login-help">Sudah punya akun? <Link to="/login">Masuk</Link></p>
        </div>
        
      </section>

      {passwordStepOpen && (
        <div className="register-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setPasswordStepOpen(false); }}>
          <section aria-labelledby="register-password-title" aria-modal="true" className="register-password-modal" role="dialog">
            <button aria-label="Tutup" className="register-modal-close" onClick={() => setPasswordStepOpen(false)} type="button">×</button>
            <p className="form-eyebrow">LANGKAH TERAKHIR</p>
            <h2 id="register-password-title">Buat password</h2>
            <p className="form-intro">Buat password minimal 8 karakter untuk akun Google Anda.</p>
            <form onSubmit={handlePasswordSubmit}>
              <div className="form-field">
                <label htmlFor="register-password">Password</label>
                <div className="password-control">
                  <input autoComplete="new-password" autoFocus id="register-password" minLength="8" name="password" placeholder="Minimal 8 karakter" required type={showPassword ? "text" : "password"} />
                  <button aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
                    {showPassword ? "SEMBUNYIKAN" : "TAMPILKAN"}
                  </button>
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="confirm-password">Konfirmasi password</label>
                <input autoComplete="new-password" id="confirm-password" minLength="8" name="confirm-password" placeholder="Ulangi password" required type={showPassword ? "text" : "password"} />
              </div>
              <button className="login-submit" disabled={submitting} type="submit">{submitting ? "Memproses…" : "Buat akun"}</button>
              <p aria-live="polite" className="form-message" role="status">{message}</p>
            </form>
          </section>
        </div>
      )}

      {otpStepOpen && (
        <div className="register-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setOtpStepOpen(false); }}>
          <section aria-labelledby="register-otp-title" aria-modal="true" className="register-password-modal" role="dialog">
            <button aria-label="Tutup" className="register-modal-close" onClick={() => setOtpStepOpen(false)} type="button">×</button>
            <p className="form-eyebrow">VERIFIKASI EMAIL</p>
            <h2 id="register-otp-title">Masukkan kode OTP</h2>
            <p className="form-intro">Kami mengirim kode 6 digit ke <strong>{otpEmail}</strong>. Kode berlaku selama 5 menit.</p>
            <form onSubmit={handleVerifyOtp}>
              <div className="form-field">
                <label htmlFor="register-otp">Kode OTP</label>
                <input autoComplete="one-time-code" autoFocus id="register-otp" inputMode="numeric" maxLength="6" minLength="6" name="otp" pattern="[0-9]{6}" placeholder="000000" required />
              </div>
              <button className="login-submit" disabled={submitting} type="submit">{submitting ? "Memverifikasi…" : "Verifikasi email"}</button>
              <button className="register-resend-otp" disabled={submitting} onClick={handleResendOtp} type="button">Kirim ulang kode</button>
              <p aria-live="polite" className="form-message" role="status">{message}</p>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

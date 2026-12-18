import { t, useLanguage } from "../../../i18n/language.js";
import PasswordToggle from "../../../components/auth/PasswordToggle.jsx";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/useAuth.js";
import GoogleSignInButton from "../../../components/auth/GoogleSignInButton";
import "../../../styles/Login.css";
import "../../../styles/Register.css";

export default function Register({ onLogin }) {
  useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [passwordStepOpen, setPasswordStepOpen] = useState(false);
  const [otpStepOpen, setOtpStepOpen] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  function blockResend(seconds) {
    setRetryAt(Date.now() + seconds * 1000);
    setRemaining(seconds);
  }
  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  const [googleCredential, setGoogleCredential] = useState("");
  const [registrationDraft, setRegistrationDraft] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const { register, verifyRegistrationOtp, resendRegistrationOtp, googleRegister } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function finishRegistration() {
    onLogin?.();
    navigate("/login", { replace: true, state: { from: location.state?.from, authNotice: "register" } });
  }

  function goToLogin() {
    if (onLogin) {
      onLogin();
      return;
    }
    navigate("/login");
  }

  async function handleGoogleCredential(credential) {
    setMessage("");
    setGoogleCredential(credential);
    setPasswordStepOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const draft = {
      name: formData.get("name").trim(),
      email: formData.get("email").trim().toLowerCase(),
      password: formData.get("password"),
      confirmPassword: formData.get("confirm-password"),
    };
    setRegistrationDraft(draft);
    if (draft.password !== draft.confirmPassword) {
      setMessage("Konfirmasi kata sandi belum sama.");
      return;
    }
    setMessage("");
    setSubmitting(true);
    try {
      const email = draft.email;
      await register({
        nama: draft.name,
        email,
        password: draft.password,
      });
      blockResend(60);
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
    if (!/^\d{6}$/.test(code)) {
      setMessage("Masukkan kode OTP 6 digit.");
      return;
    }
    setMessage("");
    setSubmitting(true);
    try {
      await verifyRegistrationOtp(otpEmail, code);
      finishRegistration();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (submitting || remaining > 0) return;
    setMessage("");
    setSubmitting(true);
    try {
      const result = await resendRegistrationOtp(otpEmail);
      blockResend(60);
      setMessage(result.message);
    } catch (error) {
      const retry = error.cause?.response?.data?.retry_after_seconds;
      if (Number.isInteger(retry) && retry > 0) blockResend(retry);
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (formData.get("password") !== formData.get("confirm-password")) {
      setMessage("Konfirmasi kata sandi belum sama.");
      return;
    }
    setMessage("");
    setSubmitting(true);
    try {
      const password = formData.get("password");
      await googleRegister(googleCredential, password);
      finishRegistration();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="register-title"
      aria-modal="true"
      className="auth-popup auth-popup--register"
      role="dialog"
    >
      <header className="auth-popup-header auth-popup-header--register">
        <h1 id="register-title">
          {otpStepOpen
            ? t("Masukkan kode OTP")
            : passwordStepOpen
              ? t("Buat kata sandi")
              : t("Buat Akun GOLFZON")}
        </h1>
        <img alt="" aria-hidden="true" className="register-otp-art" src="/login-popup-close.png" />
      </header>

      <div className="auth-popup-content auth-popup-content--register">
        {otpStepOpen ? (
          <>
            <p className="register-step-intro">
              {t("Kami mengirim kode 6 digit ke")} <strong>{otpEmail}</strong>{t(". Gunakan kode terbaru dalam 5 menit. Jika belum masuk, periksa folder Spam.")}
            </p>
            <div className="register-email-correction">
              <span>{t("Bukan email Anda?")}</span>
              <button
                className="register-change-email"
                onClick={() => {
                  setOtpStepOpen(false);
                  setMessage("");
                }}
                type="button"
              >
                {t("Ubah email")}
              </button>
            </div>
            <form onSubmit={handleVerifyOtp}>
              <div className="form-field">
                <label htmlFor="register-otp">{t("Kode OTP")}</label>
                <input
                  autoComplete="one-time-code"
                  autoFocus
                  id="register-otp"
                  inputMode="numeric"
                  maxLength="6"
                  name="otp"
                  placeholder="000000"
                />
              </div>
              <p aria-live="polite" className="form-message" role="status">
                {t(message)}
              </p>
              <button className="login-submit" disabled={submitting} type="submit">
                {submitting ? t("Memverifikasi…") : t("Verifikasi email")}
              </button>
              <button
                className="register-resend-otp"
                disabled={submitting || remaining > 0}
                onClick={handleResendOtp}
                type="button"
              >
                {remaining > 0 ? `Kirim ulang dalam ${remaining} detik` : t("Kirim ulang kode")}
              </button>
            </form>
          </>
        ) : passwordStepOpen ? (
          <>
            <p className="register-step-intro">{t("Buat kata sandi minimal 8 karakter untuk akun Google Anda.")}</p>
            <form onSubmit={handlePasswordSubmit}>
              <div className="form-field">
                <label htmlFor="register-password">{t("Kata sandi")}</label>
                <div className="password-control">
                  <input
                    autoComplete="new-password"
                    autoFocus
                    id="register-password"
                    minLength="8"
                    name="password"
                    placeholder={t("Minimal 8 karakter")}
                    required
                    type={showPassword ? "text" : "password"}
                  />
                  <button
                    aria-label={showPassword ? t("Sembunyikan kata sandi") : t("Tampilkan kata sandi")}
                    className="password-toggle"
                    onClick={() => setShowPassword((visible) => !visible)}
                    type="button"
                  >
                    {showPassword ? t("SEMBUNYIKAN") : t("TAMPILKAN")}
                  </button>
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="confirm-password">{t("Konfirmasi kata sandi")}</label>
                <input
                  autoComplete="new-password"
                  id="confirm-password"
                  minLength="8"
                  name="confirm-password"
                  placeholder={t("Ulangi kata sandi")}
                  required
                  type={showPassword ? "text" : "password"}
                />
              </div>
              <button className="login-submit" disabled={submitting} type="submit">
                {submitting ? t("Memproses…") : t("Buat akun")}
              </button>
              <p aria-live="polite" className="form-message" role="status">
                {t(message)}
              </p>
            </form>
          </>
        ) : (
          <>
            <form onSubmit={handleSubmit}>
              <div className="form-field">
                <label htmlFor="register-name">{t("Nama lengkap")}</label>
                <input
                  autoComplete="name"
                  id="register-name"
                  maxLength="100"
                  name="name"
                  onChange={(event) =>
                    setRegistrationDraft((draft) => ({ ...draft, name: event.target.value }))
                  }
                  placeholder={t("Masukkan nama lengkap")}
                  required
                  value={registrationDraft.name}
                />
              </div>
              <div className="form-field">
                <label htmlFor="register-email">Email</label>
                <input
                  autoComplete="email"
                  id="register-email"
                  name="email"
                  onChange={(event) =>
                    setRegistrationDraft((draft) => ({ ...draft, email: event.target.value }))
                  }
                  placeholder={t("Masukkan email")}
                  required
                  type="email"
                  value={registrationDraft.email}
                />
              </div>
              <div className="form-field">
                <label htmlFor="register-password-manual">{t("Kata sandi")}</label>
                <div className="password-control">
                  <input
                    autoComplete="new-password"
                    id="register-password-manual"
                    minLength="8"
                    name="password"
                    onChange={(event) =>
                      setRegistrationDraft((draft) => ({ ...draft, password: event.target.value }))
                    }
                    placeholder={t("Minimal 8 karakter")}
                    required
                    type={showPassword ? "text" : "password"}
                    value={registrationDraft.password}
                  />
                  <PasswordToggle showPassword={showPassword} setShowPassword={setShowPassword} />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="confirm-password-manual">{t("Konfirmasi kata sandi")}</label>
                <input
                  autoComplete="new-password"
                  id="confirm-password-manual"
                  minLength="8"
                  name="confirm-password"
                  onChange={(event) =>
                    setRegistrationDraft((draft) => ({ ...draft, confirmPassword: event.target.value }))
                  }
                  placeholder={t("Ulangi kata sandi")}
                  required
                  type={showPassword ? "text" : "password"}
                  value={registrationDraft.confirmPassword}
                />
              </div>
              <button className="login-submit" disabled={submitting} type="submit">
                {submitting ? t("Memproses…") : t("Buat akun")}
              </button>
              <p aria-live="polite" className="form-message" role="status">
                {t(message)}
              </p>
            </form>
            <div aria-hidden="true" className="login-divider">
              <span>{t("atau")}</span>
            </div>
            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              onError={setMessage}
              text="signup_with"
            />
            <div className="auth-popup-switch">
              <span>{t("Sudah punya akun?")}</span>
              <button onClick={goToLogin} type="button">
                {t("Masuk")}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

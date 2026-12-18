import { t, useLanguage } from "../../../i18n/language.js";
import { useEffect, useRef, useState } from "react";
import { authApi } from "../../../services/authApi.js";
import "../../../styles/Login.css";
import "../../../styles/Register.css";

export default function ForgotPassword({ onLogin, onSuccess }) {
  useLanguage();
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const pending = useRef(false);
  const resendTimer = useRef();

  useEffect(() => () => window.clearTimeout(resendTimer.current), []);

  async function sendCode(event) {
    event?.preventDefault();
    if (pending.current || (codeSent && resendDisabled)) return;
    pending.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await authApi.requestPasswordReset(email.trim());
      setCodeSent(true);
      setMessage(response.message);
      setResendDisabled(true);
      window.clearTimeout(resendTimer.current);
      resendTimer.current = window.setTimeout(() => setResendDisabled(false), 60_000);
    } catch (error) {
      setMessage(error.message);
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    if (pending.current) return;
    const values = new FormData(event.currentTarget);
    const password = values.get("password");
    if (password !== values.get("confirm-password")) {
      setMessage("Konfirmasi kata sandi belum sama.");
      return;
    }
    pending.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      await authApi.completePasswordReset(email.trim(), values.get("otp"), password);
      onSuccess();
    } catch (error) {
      setMessage(error.message);
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-popup auth-popup--register" role="dialog" aria-modal="true" aria-labelledby="reset-title">
      <header className="auth-popup-header auth-popup-header--register">
        <h1 id="reset-title">{codeSent ? t("Buat kata sandi baru") : t("Lupa kata sandi")}</h1>
        <img alt="" aria-hidden="true" className="register-otp-art" src="/login-popup-close.png" />
      </header>
      <div className="auth-popup-content auth-popup-content--register">
        {codeSent ? (
          <form key="reset" onSubmit={resetPassword}>
            <p className="register-step-intro">{t("Masukkan OTP dari email")} {email}{t(". Kode berlaku selama 5 menit.")}</p>
            <div className="form-field">
              <label htmlFor="reset-otp">{t("Kode OTP")}</label>
              <input id="reset-otp" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
            </div>
            <div className="form-field">
              <label htmlFor="reset-password">{t("Kata sandi baru")}</label>
              <input id="reset-password" name="password" type="password" autoComplete="new-password" minLength={8} required />
            </div>
            <div className="form-field">
              <label htmlFor="reset-confirm-password">{t("Konfirmasi kata sandi baru")}</label>
              <input id="reset-confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={8} required />
            </div>
            <p role="status" className="form-message">{t(message)}</p>
            <button className="login-submit" type="submit" disabled={submitting}>{t("Simpan kata sandi baru")}</button>
            <button className="register-resend-otp" type="button" onClick={sendCode} disabled={submitting || resendDisabled}>{t("Kirim ulang kode")}</button>
          </form>
        ) : (
          <form key="request" onSubmit={sendCode}>
            <p className="register-step-intro">{t("Masukkan email akun GOLFZON ID untuk menerima kode verifikasi.")}</p>
            <div className="form-field">
              <label htmlFor="reset-email">Email</label>
              <input id="reset-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} readOnly={submitting} required />
            </div>
            <p role="status" className="form-message">{t(message)}</p>
            <button className="login-submit" type="submit" disabled={submitting}>{t("Kirim kode verifikasi")}</button>
          </form>
        )}
        <div className="auth-popup-switch">
          <button className="auth-reset-link" type="button" onClick={onLogin} disabled={submitting}>{t("Kembali ke halaman masuk")}</button>
        </div>
      </div>
    </section>
  );
}

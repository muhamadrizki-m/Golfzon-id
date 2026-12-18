import { t, useLanguage } from "../../i18n/language.js";
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const messages = {
  login: { title: "Berhasil masuk", text: "Kamu sudah masuk ke akun GOLFZON ID.", button: "Lanjutkan" },
  register: { title: "Akun berhasil dibuat", text: "Silakan masuk dengan akun GOLFZON ID yang baru.", button: "Masuk" },
  reset: { title: "Kata sandi berhasil diubah", text: "Silakan masuk dengan kata sandi baru.", button: "Masuk" },
};

export default function AuthNotice() {
  useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const notice = location.state?.authNotice;
  const content = Object.hasOwn(messages, notice) ? messages[notice] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!content || !dialog) return undefined;
    dialog.showModal();
    return () => dialog.close();
  }, [content, location.key]);

  function dismiss(event) {
    event.preventDefault();
    const state = { ...location.state };
    delete state.authNotice;
    navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state });
  }

  if (!content) return null;
  return (
    <dialog className="auth-notice" ref={dialogRef} aria-labelledby="auth-notice-title" onCancel={dismiss}>
      <h2 id="auth-notice-title">{t(content.title)}</h2>
      <p>{t(content.text)}</p>
      <button type="button" className="login-submit" onClick={dismiss}>{t(content.button)}</button>
    </dialog>
  );
}

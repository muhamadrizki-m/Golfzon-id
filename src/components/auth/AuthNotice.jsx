import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const messages = {
  login: { title: "Login berhasil", text: "Kamu sudah masuk ke akun GOLFZON ID.", button: "Lanjutkan" },
  register: { title: "Akun berhasil dibuat", text: "Silakan login dengan akun GOLFZON ID yang baru.", button: "Login" },
  reset: { title: "Password berhasil diubah", text: "Silakan login dengan password baru.", button: "Login" },
};

export default function AuthNotice() {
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
      <h2 id="auth-notice-title">{content.title}</h2>
      <p>{content.text}</p>
      <button type="button" className="login-submit" onClick={dismiss}>{content.button}</button>
    </dialog>
  );
}

import { t, useLanguage } from "../../i18n/language.js";
import { useEffect, useRef } from "react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";
let googleScriptPromise;

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return googleScriptPromise;
}

export default function GoogleSignInButton({ onCredential, onError, text = "signin_with" }) {
  useLanguage();
  const callbacksRef = useRef({ onCredential, onError });
  callbacksRef.current = { onCredential, onError };

  useEffect(() => {
    let active = true;
    if (!GOOGLE_CLIENT_ID)
      return () => {
        active = false;
      };

    loadGoogleScript()
      .then(() => {
        if (!active) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: ({ credential }) => {
            if (credential) callbacksRef.current.onCredential(credential);
            else callbacksRef.current.onError("Google tidak mengirim kredensial akun.");
          },
          ux_mode: "popup",
        });
      })
      .catch(() => callbacksRef.current.onError("Masuk dengan Google gagal dimuat. Periksa koneksi internet."));

    return () => {
      active = false;
    };
  }, [text]);

  function handleGoogleSignIn() {
    if (!window.google?.accounts?.id) {
      onError("Masuk dengan Google belum siap. Coba lagi sebentar.");
      return;
    }

    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed()) {
        callbacksRef.current.onError(
          "Masuk dengan Google tidak tersedia di browser ini. Coba lagi atau gunakan email dan kata sandi.",
        );
      }
    });
  }

  const action = text === "signup_with" ? "Daftar" : "Masuk";
  return (
    <button
      aria-label={t(action + " dengan Google")}
      className="google-login-button"
      onClick={() =>
        GOOGLE_CLIENT_ID
          ? handleGoogleSignIn()
          : onError("Masuk dengan Google belum tersedia. Gunakan email dan kata sandi.")
      }
      type="button"
    >
      <span aria-hidden="true" className="google-login-icon">
        <svg viewBox="0 0 48 48" role="presentation">
          <path
            fill="#4285F4"
            d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"
          />
          <path
            fill="#34A853"
            d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20.4 20.4 0 0 0 24 44Z"
          />
          <path fill="#FBBC05" d="M12.6 27.7a12.2 12.2 0 0 1 0-7.4V15H5.8a20.4 20.4 0 0 0 0 18Z" />
          <path
            fill="#EA4335"
            d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20.4 20.4 0 0 0 5.8 15l6.8 5.3C14.2 15.6 18.7 12 24 12Z"
          />
        </svg>
      </span>
      <span className="google-login-label">Google</span>
    </button>
  );
}

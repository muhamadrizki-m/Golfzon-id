import { useEffect, useRef } from 'react'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
let googleScriptPromise

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (googleScriptPromise) return googleScriptPromise

  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_URL
    script.async = true
    script.defer = true
    script.onload = resolve
    script.onerror = reject
    document.head.appendChild(script)
  })
  return googleScriptPromise
}

export default function GoogleSignInButton({ onCredential, onError, text = 'signin_with' }) {
  const buttonRef = useRef(null)
  const callbacksRef = useRef({ onCredential, onError })
  callbacksRef.current = { onCredential, onError }

  useEffect(() => {
    let active = true
    if (!GOOGLE_CLIENT_ID) return () => { active = false }

    loadGoogleScript()
      .then(() => {
        if (!active || !buttonRef.current) return
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: ({ credential }) => {
            if (credential) callbacksRef.current.onCredential(credential)
            else callbacksRef.current.onError('Google tidak mengirim kredensial akun.')
          },
          ux_mode: 'popup',
        })
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          logo_alignment: 'left',
          width: Math.max(220, Math.floor(buttonRef.current.getBoundingClientRect().width)),
          locale: 'id',
        })
      })
      .catch(() => callbacksRef.current.onError('Google Sign-In gagal dimuat. Periksa koneksi internet.'))

    return () => { active = false }
  }, [text])

  if (!GOOGLE_CLIENT_ID) {
    const label = text === 'signup_with' ? 'Daftar dengan Google' : 'Masuk dengan Google'
    return (
      <button
        aria-label={label}
        className="google-login-button"
        onClick={() => onError('Tambahkan VITE_GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_ID untuk mengaktifkan Google Sign-In.')}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 48 48">
          <path fill="#4285F4" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 24 12a11.8 11.8 0 0 1 8.4 3.4l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.3-.4-3.5Z" />
          <path fill="#34A853" d="M6.3 14.7 12.9 19A12 12 0 0 1 24 12a11.8 11.8 0 0 1 8.4 3.4l5.7-5.7A20 20 0 0 0 6.3 14.7Z" />
          <path fill="#FBBC05" d="M24 44a19.9 19.9 0 0 0 13.4-5.2l-6.2-5.2A11.9 11.9 0 0 1 24 36a12 12 0 0 1-11.3-8l-6.5 5A20 20 0 0 0 24 44Z" />
          <path fill="#EA4335" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C41.5 35.2 44 30 44 24c0-1.2-.1-2.3-.4-3.5Z" />
        </svg>
        {label}
      </button>
    )
  }

  return <div aria-label="Lanjutkan dengan Google" className="google-signin-host" ref={buttonRef} />
}

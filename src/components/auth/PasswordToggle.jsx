import { t, useLanguage } from "../../i18n/language.js";
export default function PasswordToggle({ showPassword, setShowPassword }) {
  useLanguage();
  return (
    <button
      aria-label={showPassword ? t("Sembunyikan kata sandi") : t("Tampilkan kata sandi")}
      className="password-toggle"
      onClick={() => setShowPassword((visible) => !visible)}
      type="button"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        {showPassword ? (
          <>
            <path
              d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.5 5.1 9 7-.2.7-.8 1.7-1.7 2.7M6.2 6.2C3.8 7.8 2.2 10.4 2 12c.3 1.2 3.6 7 10 7 1.1 0 2.1-.2 3-.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
          </>
        )}
      </svg>
    </button>
  );
}

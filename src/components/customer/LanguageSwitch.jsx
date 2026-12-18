import { faGlobe } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { setLanguage, t, useLanguage } from "../../i18n/language.js";
import "../../styles/LanguageSwitch.css";

export default function LanguageSwitch({ mobile = false }) {
  const language = useLanguage();
  const next = language === "id" ? "en" : "id";
  const label = language === "id" ? "Ganti ke bahasa Inggris" : "Switch to Indonesian";
  return (
    <button
      aria-label={label}
      className={mobile ? "language-switch customer-nav-mobile-bottom-item" : "language-switch"}
      onClick={() => setLanguage(next)}
      title={label}
      type="button"
    >
      <FontAwesomeIcon icon={faGlobe} aria-hidden="true" />
      <span aria-hidden="true">{next.toUpperCase()}</span>
      {mobile && <span className="language-switch-label" aria-hidden="true">{t("Bahasa")}</span>}
    </button>
  );
}

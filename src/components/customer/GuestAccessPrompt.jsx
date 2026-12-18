import { t, useLanguage } from "../../i18n/language.js";
import { Link } from "react-router-dom";
import "./GuestAccessPrompt.css";

export default function GuestAccessPrompt({ description, title }) {
  useLanguage();
  return (
    <section aria-label={t("Masuk atau daftar")} className="customer-guest-access">
      <img alt="" aria-hidden="true" src="/guest-access-golfzon.png" />
      <h1>{t(title)}</h1>
      <p>{t(description)}</p>
      <div aria-hidden="true" className="customer-guest-access-dots">
        <span className="is-active" />
        <span />
        <span />
        <span />
      </div>
      <div className="customer-guest-access-actions">
        <Link className="customer-guest-login" to="/login">
          {t("Masuk")}
        </Link>
        <Link className="customer-guest-register" to="/register">
          {t("Daftar")}
        </Link>
      </div>
      <p className="customer-guest-about-copy">
        {t("Penasaran dengan GOLFZON?")} <Link to="/">{t("Yuk, kenali kami lebih dekat.")}</Link>
      </p>
    </section>
  );
}

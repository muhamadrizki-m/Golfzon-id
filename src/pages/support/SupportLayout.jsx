import { t, useLanguage } from "../../i18n/language.js";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import NavbarDashboardCustomer from "../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import { useSiteMedia } from "../../services/siteMedia.js";
import "../../styles/SupportPages.css";

export default function SupportLayout({
  eyebrow,
  title,
  description,
  children,
  pageTitle,
  heroContent,
  heroImage: heroImageProp,
  heroImageAlt = "Interior simulator golf GOLFZON",
  heroImageAsBackground = false,
  heroClassName = "",
  pageClassName = "",
}) {
  useLanguage();
  const translatedTitle = t(pageTitle);
  const siteImage = useSiteMedia();
  const heroImage = heroImageProp || siteImage("support.hero");

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("support-page-body");
    document.title = translatedTitle;
    return () => {
      document.body.classList.remove("support-page-body");
      document.title = previousTitle;
    };
  }, [translatedTitle]);

  return (
    <div className={`support-page${pageClassName ? ` ${pageClassName}` : ""}`}>
      <NavbarDashboardCustomer />
      <header className={`support-hero${heroClassName ? ` ${heroClassName}` : ""}`}>
        {!heroImageAsBackground && <img alt={heroImageAlt} className="support-hero-image" src={heroImage} />}
        {heroImageAsBackground && (
          <img
            alt=""
            aria-hidden="true"
            className="support-hero-image support-hero-image--background"
            fetchPriority="high"
            height={724}
            src={heroImage}
            width={2172}
          />
        )}
        {!heroImageAsBackground && <div className="support-hero-shade" />}
        <div className="support-hero-copy">
          {eyebrow && <p className="support-eyebrow">{t(eyebrow)}</p>}
          <h1>{t(title)}</h1>
          {description && <p className="support-hero-description">{t(description)}</p>}
          {heroContent}
        </div>
      </header>
      <main className="support-main">
        <div className="support-content">{children}</div>
      </main>
      <footer className="support-footer">
        <Link aria-label={t("GOLFZON Indonesia, halaman utama")} className="support-footer-brand" to="/">
          <img alt="GOLFZON" src="/golfzon-logo.svg" />
          <span>{t("Bermain Lebih Baik.")}</span>
        </Link>
        <p>{t("Pengalaman simulasi golf untuk bermain dan berlatih di dalam ruang.")}</p>
        <nav aria-label={t("Tautan bantuan")}>
          <Link to="/help-desk">{t("Pusat Bantuan")}</Link>
          <Link to="/contact-us">{t("Hubungi Kami")}</Link>
          <Link to="/our-facility">{t("Fasilitas")}</Link>
        </nav>
        <small>© {new Date().getFullYear()} GOLFZON Indonesia</small>
      </footer>
    </div>
  );
}

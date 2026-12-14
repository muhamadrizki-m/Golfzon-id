import { useEffect } from "react";
import { Link } from "react-router-dom";
import NavbarDashboardCustomer from "../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import "../../styles/SupportPages.css";

export default function SupportLayout({ eyebrow, title, description, children, pageTitle }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("support-page-body");
    document.title = pageTitle;
    return () => {
      document.body.classList.remove("support-page-body");
      document.title = previousTitle;
    };
  }, [pageTitle]);

  return (
    <div className="support-page">
      <NavbarDashboardCustomer />
      <header className="support-hero">
        <img alt="Interior simulator golf GOLFZON" className="support-hero-image" src="/golfzon-lounge.webp" />
        <div className="support-hero-shade" />
        <div className="support-hero-copy">
          <p className="support-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="support-hero-description">{description}</p>
        </div>
      </header>
      <main className="support-main">
        <div className="support-content">{children}</div>
      </main>
      <footer className="support-footer">
        <Link aria-label="GOLFZON Indonesia, halaman utama" className="support-footer-brand" to="/">
          <img alt="GOLFZON" src="/golfzon-logo.svg" />
          <span>Play Better. Live Better.</span>
        </Link>
        <p>Pengalaman simulasi golf untuk bermain dan berlatih di dalam ruang.</p>
        <nav aria-label="Tautan support">
          <Link to="/help-desk">Help Desk</Link>
          <Link to="/contact-us">Contact Us</Link>
          <Link to="/our-facility">Our Facility</Link>
        </nav>
        <small>© {new Date().getFullYear()} GOLFZON Indonesia</small>
      </footer>
    </div>
  );
}

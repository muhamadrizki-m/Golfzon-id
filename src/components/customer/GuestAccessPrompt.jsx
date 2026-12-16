import { Link } from "react-router-dom";
import "./GuestAccessPrompt.css";

export default function GuestAccessPrompt({ description, title }) {
  return (
    <section aria-label="Masuk atau daftar" className="customer-guest-access">
      <img alt="" aria-hidden="true" src="/guest-access-golfzon.png" />
      <h1>{title}</h1>
      <p>{description}</p>
      <div aria-hidden="true" className="customer-guest-access-dots">
        <span className="is-active" />
        <span />
        <span />
        <span />
      </div>
      <div className="customer-guest-access-actions">
        <Link className="customer-guest-login" to="/login">
          Log In
        </Link>
        <Link className="customer-guest-register" to="/register">
          Register
        </Link>
      </div>
      <p className="customer-guest-about-copy">
        Penasaran dengan GOLFZON? <Link to="/">Yuk, kenali kami lebih dekat.</Link>
      </p>
    </section>
  );
}

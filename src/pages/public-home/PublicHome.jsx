import LanguageSwitch from "../../components/customer/LanguageSwitch.jsx";
import { t, useLanguage } from "../../i18n/language.js";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faBullseye,
  faHouse,
  faLocationDot,
  faQuoteRight,
} from "@fortawesome/free-solid-svg-icons";
import NavbarDashboardCustomer from "../../components/customer/navbar/NavbarDashboardCustomer.jsx";

import Login from "../auth/login/Login.jsx";
import ForgotPassword from "../auth/login/ForgotPassword.jsx";
import Register from "../auth/register/Register.jsx";
import { useAuth } from "../../auth/useAuth.js";
import { API_BASE_URL } from "../../config/api.js";
import { assetUrl } from "../../config/assets.js";
import { useSiteMedia } from "../../services/siteMedia.js";
const JakartaLocationMap = lazy(() => import("./JakartaLocationMap.jsx"));
import "../../styles/PublicHome.css";

const jakartaLocations = [
  {
    id: "golfzon-wijaya",
    name: "Golfzon Wijaya",
    sourceOutletId: "GZ-WJ",
    fallbackImage: assetUrl("outlets/golfzon-wijaya.png"),
    address: "Grand Wijaya Center Blok H No. 5, Lantai 3, Jl. Wijaya II No. 122, Jakarta Selatan 12160.",
    coordinates: [-6.25262, 106.79925],
  },
  {
    id: "golfzon-ritz-carlton",
    name: "Golfzon Ritz-Carlton",
    sourceOutletId: "GZ-MK-RC",
    fallbackImage: assetUrl("outlets/golfzon-ritz-carlton.png"),
    address:
      "The Ritz-Carlton Jakarta, Mega Kuningan, Jl. Dr. Ide Anak Agung Gde Agung No. 1, Kav. E.1.1, Jakarta Selatan 12950.",
    coordinates: [-6.22861, 106.827139],
  },
];

const technologies = [
  {
    title: "Sensor presisi tinggi",
    text: "TwoVision Sensor dan GDR Sensor menangkap data pukulan dengan presisi untuk menghadirkan pengalaman bermain yang realistis dan membantu pemain mengembangkan teknik serta kontrol bola.",
  },
  {
    title: "Respons tanpa jeda",
    text: "Penerbangan bola tampil di layar tanpa jeda. Umpan balik langsung menghubungkan ayunan fisik pemain dengan permainan virtual.",
  },
  {
    title: "Pijakan yang bergerak",
    text: "Motion Plate dan Dual Plate menirukan kontur alami berbagai medan. Lima jenis alas merepresentasikan jalur utama, rumput tinggi, dan area pasir.",
  },
  {
    title: "Bola siap otomatis",
    text: "Sistem menyiapkan bola secara otomatis pada pijakan dan mengingat tinggi penyangga bola yang sesuai bagi setiap pemain.",
  },
  {
    title: "Perangkat lunak permainan",
    text: "Unreal Engine 5.x menghadirkan visual lapangan yang realistis. GDR dan myPRACTICE mendukung latihan berbasis data; pilihan permainan mencakup Scramble, Las Vegas, Junior Tee-box, dan mode permainan santai.",
  },
];

const testimonial = {
  author: "Sung Jae-Im",
  excerpts: [
    {
      icon: faHouse,
      text: "GOLFZON membantu saya menjaga keterampilan golf meskipun berlatih di rumah.",
    },
    {
      icon: faBolt,
      text: "Saya bisa terus berlatih tanpa terpengaruh cuaca atau kondisi di luar, dengan umpan balik langsung dari sistem mereka.",
    },
    {
      icon: faBullseye,
      text: "Meski bermain di dalam ruangan, saya dapat mengayun dengan presisi kapan saja.",
    },
  ],
};

function AwardIcon() {
  return (
    <svg viewBox="0 0 40 48" fill="none" aria-hidden="true">
      <path d="m12 23-4 21 7-4 5 7 4-21Zm12 3 4 21 5-7 7 3-7-20Z" fill="currentColor" />
      <circle cx="20" cy="16" r="14" fill="currentColor" />
      <circle cx="20" cy="16" r="10.5" fill="currentColor" stroke="#fff" strokeWidth=".8" />
      <g stroke="#fff" strokeWidth="1.1">
        <path d="M20 2v3.8M27 3.9l-1.9 3.4M32.1 9l-3.3 1.9M34 16h-3.8M32.1 23l-3.3-1.9M27 28.1l-1.9-3.4M20 30v-3.8M13 28.1l1.9-3.4M7.9 23l3.3-1.9M6 16h3.8M7.9 9l3.3 1.9M13 3.9l1.9 3.4" />
        <path d="M14.4 8.1 15.2 11M10.5 11.1l2.8 1.2M10.5 20.9l2.8-1.2M14.4 23.9l.8-2.9M25.6 8.1l-.8 2.9M29.5 11.1l-2.8 1.2M29.5 20.9l-2.8-1.2M25.6 23.9l-.8-2.9" />
      </g>
      <circle cx="20" cy="16" r="7.3" fill="currentColor" stroke="#fff" strokeWidth=".9" />
    </svg>
  );
}

export default function PublicHome({ initialAuthMode = null }) {
  const pageTitle = t("GOLFZON Indonesia | Beranda");
  useLanguage();
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState(() => (location.state?.authDismissed ? null : initialAuthMode));
  const [isAuthClosing, setIsAuthClosing] = useState(false);
  const [outletImages, setOutletImages] = useState(null);
  const siteImage = useSiteMedia();
  const authCloseTimerRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/app/facility/outlets`, { signal: controller.signal })
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error(String(response.status))),
      )
      .then(({ outlets = [] }) => {
        setOutletImages(
          Object.fromEntries(
            outlets
              .filter((outlet) => outlet.image_url)
              .map((outlet) => [outlet.source_outlet_id, outlet.image_url]),
          ),
        );
      })
      .catch((error) => {
        if (error.name !== "AbortError") setOutletImages({});
      });
    return () => controller.abort();
  }, []);

  const closeAuthPopup = useCallback(() => {
    if (isAuthClosing) return;
    setIsAuthClosing(true);
    authCloseTimerRef.current = window.setTimeout(() => {
      setAuthMode(null);
      setIsAuthClosing(false);
      if (location.pathname !== "/") {
        navigate("/", { replace: true, state: { authDismissed: true } });
      }
    }, 220);
  }, [isAuthClosing, location.pathname, navigate]);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("public-home-body");
    document.title = pageTitle;
    return () => {
      document.body.classList.remove("public-home-body");
      document.title = previousTitle;
    };
  }, [pageTitle]);

  useEffect(() => {
    const revealItems = document.querySelectorAll(
      [
        ".public-home-hero-inner > *",
        ".public-home-hero-image",
        ".public-home-profile-photo",
        ".public-home-profile-copy > *",
        ".public-home-heading-row h2",
        ".public-home-location",
        ".public-home-why-heading > *",
        ".public-home-testimonial-copy > *",
      ].join(","),
    );
    if (!revealItems.length) return undefined;

    revealItems.forEach((item) => {
      const siblings = [...item.parentElement.children].filter((sibling) =>
        sibling.matches(
          ".public-home-hero-inner > *, .public-home-profile-photo, .public-home-profile-copy > *, .public-home-location, .public-home-testimonial-copy > *",
        ),
      );
      item.style.setProperty("--reveal-delay", `${Math.max(0, Math.min(siblings.indexOf(item), 4)) * 55}ms`);
      item.classList.add("public-home-reveal-item");
    });

    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      },
      { threshold: 0.08, rootMargin: "-5% 0px -8% 0px" },
    );
    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (location.state?.authDismissed) {
      setAuthMode(null);
      return;
    }

    setAuthMode(initialAuthMode);
  }, [initialAuthMode, location.state?.authDismissed]);

  useEffect(() => {
    if (user) setAuthMode(null);
  }, [user]);

  useEffect(() => {
    if (!authMode || authLoading || user) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function closeOnEscape(event) {
      if (event.key !== "Escape" || document.querySelector(".auth-notice[open]")) return;
      closeAuthPopup();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [authMode, authLoading, user, closeAuthPopup]);

  useEffect(() => () => window.clearTimeout(authCloseTimerRef.current), []);

  return (
    <div className="public-home">
      <NavbarDashboardCustomer />
      <main>
        <section className="public-home-hero" id="home" aria-labelledby="home-title">
          <img
            className="public-home-hero-image"
            src={siteImage("home.hero")}
            alt={t("Pegolf sedang menyelesaikan ayunan di dalam simulator GOLFZON.")}
          />
          <div className="public-home-hero-inner">
            <p className="public-home-eyebrow">{t("Simulasi golf kelas dunia")}</p>
            <h1 id="home-title">
              GOLFZON
              <span>{t("SIMULATOR GOLF")}</span>
              INDONESIA
            </h1>
            <p className="public-home-hero-copy">
              {t("Pengalaman simulasi golf dengan presisi, detail visual, dan teknologi untuk bermain maupun berlatih.")}
            </p>
          </div>
        </section>

        <section className="public-home-about" id="about" aria-labelledby="about-title">
          <div className="public-home-profile-grid">
            <div
              className="public-home-profile-collage"
              aria-label={t("Pengalaman bermain golf bersama GOLFZON")}
              role="group"
            >
              <figure className="public-home-profile-photo public-home-profile-photo--main">
                <img
                  src={siteImage("home.gallery.main")}
                  alt={t("Area simulator dalam ruangan GOLFZON dengan beberapa area bermain.")}
                  loading="lazy"
                />
              </figure>
              <figure className="public-home-profile-photo public-home-profile-photo--course">
                <img
                  src={siteImage("home.gallery.course")}
                  alt={t("Pemain menikmati simulator golf GOLFZON.")}
                  loading="lazy"
                />
              </figure>
              <figure className="public-home-profile-photo public-home-profile-photo--wide">
                <img
                  src={siteImage("home.gallery.wide")}
                  alt={t("Pemain berlatih di beberapa area bermain simulator GOLFZON.")}
                  loading="lazy"
                />
              </figure>
            </div>
            <div className="public-home-profile-copy">
              <h2 id="about-title">{t("Menghadirkan Teknologi Simulator Golf Kelas Dunia Sejak 2000")}</h2>
              <p className="public-home-profile-lead">
                {t("GOLFZON menghadirkan pengalaman golf yang realistis dan menyenangkan melalui inovasi simulator kelas dunia.")}
              </p>
              <p>
                {t("Dari teknologi sensor presisi hingga visual lapangan yang imersif, kami membuat golf lebih mudah dinikmati kapan saja dan oleh siapa saja.")}
              </p>
              <div className="public-home-profile-awards" aria-label={t("Penghargaan GOLFZON")}>
                <div className="public-home-profile-award">
                  <AwardIcon />
                  <p>
                    <strong>Golf Inc. Magazine</strong>
                    <span>{t("Produk paling inovatif, 2022")}</span>
                  </p>
                </div>
                <div className="public-home-profile-award">
                  <AwardIcon />
                  <p>
                    <strong>Golf Digest</strong>
                    <span>{t("Pilihan Redaksi, 2017–2021")}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="public-home-locations" aria-labelledby="locations-title">
          <div className="public-home-heading-row">
            <div>
              <h2 id="locations-title">{t("Temukan GOLFZON di Jakarta")}</h2>
            </div>
          </div>
          <div className="public-home-location-list">
            {jakartaLocations.map((location) => (
              <article
                className={`public-home-location public-home-location--${location.id}`}
                key={location.id}
              >
                <img
                  className="public-home-location-image"
                  src={outletImages?.[location.sourceOutletId] || location.fallbackImage}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                />
                <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
                <div>
                  <h3>{location.name}</h3>
                  <p>{location.address}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="public-home-why" id="why" aria-labelledby="why-title">
          <div className="public-home-why-heading">
            <h2 id="why-title">{t("Teknologi di balik setiap ayunan")}</h2>
          </div>
          <ul className="public-home-technology-list" role="list">
            {technologies.map(({ title, text }) => (
              <li className="public-home-technology" key={title}>
                <div className="public-home-technology-card">
                  <h3>{t(title)}</h3>
                  <p>{t(text)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="public-home-testimonial" aria-labelledby="testimonial-title">
          <div className="public-home-testimonial-copy">
            <h2 id="testimonial-title">{t("Kata Pelanggan Kami")}</h2>
            <p>{t("Pengalaman berlatih golf di rumah dengan simulator GOLFZON.")}</p>
          </div>
          <figure className="public-home-testimonial-figure">
            <blockquote>
              {testimonial.excerpts.map(({ icon, text }) => (
                <div className="public-home-testimonial-card" key={text}>
                  <span className="public-home-testimonial-icon" aria-hidden="true">
                    <FontAwesomeIcon icon={icon} />
                  </span>
                  <p>{t(text)}</p>
                  <FontAwesomeIcon
                    className="public-home-testimonial-quote"
                    icon={faQuoteRight}
                    aria-hidden="true"
                  />
                </div>
              ))}
            </blockquote>
            <figcaption>{testimonial.author}</figcaption>
          </figure>
        </section>
      </main>
      <footer className="public-home-footer">
        <div className="public-home-footer-main">
          <div className="public-home-footer-brand">
            <a href="#home" aria-label={t("GOLFZON Indonesia, kembali ke atas")}>
              <img src="/golfzon-logo.svg" alt="" width="270" height="97" loading="lazy" />
            </a>
            <p>{t("Pengalaman simulasi golf untuk bermain dan berlatih di dalam ruang.")}</p>
          </div>
          <Suspense fallback={<p role="status">{t("Memuat peta…")}</p>}>
            <JakartaLocationMap locations={jakartaLocations} />
          </Suspense>
        </div>
        <div className="public-home-footer-bottom">
          <span>{t("Hak cipta")} {new Date().getFullYear()} GOLFZON Indonesia</span>
        </div>
      </footer>
      {!authLoading && !user && authMode && (
        <div
          className={`auth-popup-backdrop${isAuthClosing ? " is-closing" : ""}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAuthPopup();
          }}
        >
          <div className="auth-popup-language"><LanguageSwitch /></div>
          {authMode === "register" ? (
            <Register onLogin={() => setAuthMode("login")} />
          ) : authMode === "reset" ? (
            <ForgotPassword
              onLogin={() => setAuthMode("login")}
              onSuccess={() => {
                setAuthMode("login");
                navigate("/login", {
                  replace: true,
                  state: { from: location.state?.from, authNotice: "reset" },
                });
              }}
            />
          ) : (
            <Login
              onClose={closeAuthPopup}
              onRegister={() => setAuthMode("register")}
              onForgotPassword={() => setAuthMode("reset")}
            />
          )}
        </div>
      )}
    </div>
  );
}

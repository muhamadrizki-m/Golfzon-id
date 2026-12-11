import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAward,
  faBolt,
  faBullseye,
  faDisplay,
  faGolfBallTee,
  faLocationDot,
  faMountainSun,
} from "@fortawesome/free-solid-svg-icons";
import NavbarDashboardCustomer from "../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import JakartaLocationMap from "./JakartaLocationMap.jsx";
import Login from "../auth/login/Login.jsx";
import Register from "../auth/register/Register.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import "./PublicHome.css";

const jakartaLocations = [
  {
    id: "golfzon-wijaya",
    name: "Golfzon Wijaya",
    address: "Grand Wijaya Center Blok H No. 5, Lantai 3, Jl. Wijaya II No. 122, Jakarta Selatan 12160.",
    coordinates: [-6.25262, 106.79925],
  },
  {
    id: "golfzon-ritz-carlton",
    name: "Golfzon Ritz-Carlton",
    address: "The Ritz-Carlton Jakarta, Mega Kuningan, Jl. Dr. Ide Anak Agung Gde Agung No. 1, Kav. E.1.1, Jakarta Selatan 12950.",
    coordinates: [-6.22861, 106.827139],
  },
];

const technologies = [
  {
    title: "Sensor presisi tinggi",
    text: "TwoVision Sensor dan GDR Sensor menangkap data pukulan dengan presisi untuk menghadirkan pengalaman bermain yang realistis dan membantu pemain mengembangkan teknik serta kontrol bola.",
    icon: faBullseye,
  },
  {
    title: "Respons tanpa jeda",
    text: "Penerbangan bola tampil di layar tanpa jeda. Umpan balik real-time menghubungkan ayunan fisik pemain dengan permainan virtual.",
    icon: faBolt,
  },
  {
    title: "Moving swing plate",
    text: "Motion Plate dan Dual Plate menirukan kontur alami berbagai medan. Lima jenis mat merepresentasikan fairway, rough, dan bunker.",
    icon: faMountainSun,
  },
  {
    title: "Auto tee-up",
    text: "Sistem menyiapkan bola secara otomatis pada swing plate dan mengingat tinggi tee yang sesuai bagi setiap pemain.",
    icon: faGolfBallTee,
  },
  {
    title: "Software permainan",
    text: "Unreal Engine 5.x menghadirkan visual lapangan yang realistis. GDR dan myPRACTICE mendukung latihan berbasis data; pilihan permainan mencakup Scramble, Las Vegas, Junior Tee-box, dan mode arcade.",
    icon: faDisplay,
  },
];

export default function PublicHome({ initialAuthMode = "login" }) {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState(() =>
    location.state?.authDismissed ? null : initialAuthMode,
  );

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("public-home-body");
    document.title = "GOLFZON Indonesia | Home";
    return () => {
      document.body.classList.remove("public-home-body");
      document.title = previousTitle;
    };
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
      if (event.key !== "Escape") return;
      setAuthMode(null);
      if (location.pathname !== "/") {
        navigate("/", { replace: true, state: { authDismissed: true } });
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [authMode, authLoading, user, location.pathname, navigate]);

  function closeAuthPopup() {
    setAuthMode(null);
    if (location.pathname !== "/") {
      navigate("/", { replace: true, state: { authDismissed: true } });
    }
  }

  return (
    <div className="public-home">
      <NavbarDashboardCustomer />
      <main>
        <section className="public-home-hero" id="home" aria-labelledby="home-title">
          <img
            className="public-home-hero-image"
            src="/dashboard-golf-hero.png"
            alt="Pegolf sedang menyelesaikan ayunan di dalam simulator GOLFZON."
          />
          <div className="public-home-hero-inner">
            <p className="public-home-eyebrow">The ultimate standard in golf simulation</p>
            <h1 id="home-title">
              GOLFZON GOLF
              <span>SIMULATOR</span>
              INDONESIA
            </h1>
            <p className="public-home-hero-copy">
              Pengalaman simulasi golf dengan presisi, detail visual, dan
              teknologi untuk bermain maupun berlatih.
            </p>
</div>
        </section>

        <section className="public-home-about" id="about" aria-labelledby="about-title">
          <div className="public-home-profile-header">
            <p className="public-home-section-label">Profil Perusahaan</p>
            <h2 id="about-title">Menghadirkan Teknologi Simulator Golf Kelas Dunia Sejak 2000</h2>
          </div>
          <div className="public-home-profile-grid">
            <figure className="public-home-profile-photo">
              <img
                src="/golfzon-lounge.webp"
                alt="Area simulator indoor GOLFZON dengan beberapa bay permainan."
                loading="lazy"
              />
            </figure>
            <div className="public-home-profile-copy">
              <p className="public-home-profile-lead">
                GOLFZON berdiri pada 2000 untuk menghadirkan hiburan dan
                pelatihan bagi penggemar golf di seluruh dunia.
              </p>
              <p>
                Sebagai pemimpin global dalam simulator golf, GOLFZON terus
                meneliti dan mengembangkan teknologi agar pengalaman bermain
                terasa realistis kapan pun dan di mana pun.
              </p>
              <div className="public-home-profile-achievements">
                <div className="public-home-patent-count">
                  <strong>545+</strong>
                  <span>Inovasi Teknologi Terdaftar</span>
                </div>
                <div className="public-home-awards">
                  <article>
                    <FontAwesomeIcon icon={faAward} aria-hidden="true" />
                    <p><strong>Golf Inc. Magazine</strong><span>Penghargaan Produk paling inovatif, 2022</span></p>
                  </article>
                  <article>
                    <FontAwesomeIcon icon={faAward} aria-hidden="true" />
                    <p><strong>Golf Digest</strong><span>Editors' Choice untuk simulator terbaik, 2017-2021</span></p>
                  </article>
                </div>
              </div>
              <p>
                Dengan rangkaian produk virtual sports, GOLFZON terus mengembangkan teknologi simulasi golf untuk menghadirkan pengalaman bermain yang semakin realistis. TwoVision NX menjadi salah satu generasi terbaru dari inovasi teknologi tersebut.
              </p>
            </div>
          </div>
        </section>

        <section className="public-home-locations" aria-labelledby="locations-title">
          <div className="public-home-heading-row">
            <div>
              <p className="public-home-section-label">Lokasi</p>
              <h2 id="locations-title">Temukan GOLFZON di Jakarta</h2>
            </div>

          </div>
          <div className="public-home-location-list">
            {jakartaLocations.map((location) => (
              <article className="public-home-location" key={location.id}>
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
            <p className="public-home-section-label">Why GOLFZON</p>
            <h2 id="why-title">Teknologi di balik setiap ayunan</h2>
          </div>
          <div className="public-home-technology-list">
            {technologies.map((technology) => (
              <article className="public-home-technology" key={technology.title}>
                <span className="public-home-technology-icon" aria-hidden="true">
                  <FontAwesomeIcon icon={technology.icon} />
                </span>
                <h3>{technology.title}</h3>
                <p>{technology.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-home-testimonial" aria-label="Testimoni Sung Jae-Im">
          <div className="public-home-testimonial-copy">
            <p className="public-home-section-label">Testimoni pemain</p>
            <blockquote>
              GOLFZON membantu saya menjaga feeling golf meskipun berlatih di
              rumah. Saya bisa terus berlatih tanpa terpengaruh cuaca atau kondisi
              di luar, dengan umpan balik real-time dari sistem mereka. Meski
              bermain di dalam ruangan, saya dapat mengayun dengan presisi kapan
              saja.
            </blockquote>
            <p className="public-home-attribution">Sung Jae-Im</p>
          </div>
          <div className="public-home-testimonial-art">
            <img src="/testimonial-golfer.png" alt="Pegolf sedang mengayun stik golf" loading="lazy" />
          </div>
        </section>
      </main>
      <footer className="public-home-footer">
        <div className="public-home-footer-main">
          <div className="public-home-footer-primary">
            <div className="public-home-footer-brand">
              <a href="#home" aria-label="GOLFZON Indonesia, kembali ke atas">GOLFZON <span>INDONESIA</span></a>
              <p>Pengalaman simulasi golf untuk bermain dan berlatih di dalam ruang.</p>
            </div>
            <div className="public-home-footer-navigation">
              <h2>Jelajahi</h2>
              <nav aria-label="Navigasi footer">
                <a href="#home">Beranda</a>
                <a href="#about">Company profile</a>
                <a href="#locations-title">Lokasi Jakarta</a>
                <a href="#why">Teknologi</a>
              </nav>
            </div>
          </div>
          <div className="public-home-footer-locations">
            <h2>Lokasi Jakarta</h2>
            {jakartaLocations.map((location) => (
              <div className="public-home-footer-location" key={location.id}>
                <strong>{location.name}</strong>
                <p>{location.address}</p>
              </div>
            ))}
          </div>
          <JakartaLocationMap locations={jakartaLocations} />
        </div>
        <div className="public-home-footer-bottom">
          <span>Copyright {new Date().getFullYear()} GOLFZON Indonesia</span>
        </div>
      </footer>
      {!authLoading && !user && authMode && (
        <div
          className="auth-popup-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAuthPopup();
          }}
        >
          {authMode === "register" ? (
            <Register
              onClose={closeAuthPopup}
              onLogin={() => setAuthMode("login")}
            />
          ) : (
            <Login
              onClose={closeAuthPopup}
              onRegister={() => setAuthMode("register")}
            />
          )}
        </div>
      )}
    </div>
  );
}

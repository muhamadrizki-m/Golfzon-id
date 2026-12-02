import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/AuthContext";
import "./NavbarDashboardCustomer.css";

const PROFILE_STORAGE_KEY = "golfzon-user-profile";

function readCustomerProfile() {
  try {
    const profile = JSON.parse(
      window.localStorage.getItem(PROFILE_STORAGE_KEY) || "null",
    );
    if (!profile || typeof profile !== "object") return null;
    return {
      name: profile.name || profile.fullName || profile.nama || "",
      email: profile.email || "",
      avatarUrl: profile.avatarUrl || profile.photoUrl || profile.picture || "",
    };
  } catch {
    return null;
  }
}

export default function NavbarDashboardCustomer() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const homePath = user ? "/dashboard" : "/";
  const items = [
    { label: "Main", to: homePath, end: true },
    { label: "Booking", to: "/booking" },
  ];
  const [isScrolled, setIsScrolled] = useState(false);
  const [profile, setProfile] = useState(readCustomerProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportView, setSupportView] = useState("menu");
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ name: "", email: "" });
  const [profileNotice, setProfileNotice] = useState("");
  const profileRef = useRef(null);
  const notificationRef = useRef(null);
  const supportRef = useRef(null);

  useEffect(() => {
    const updateScrolledState = () => setIsScrolled(window.scrollY > 24);
    const refreshProfile = () => setProfile(readCustomerProfile());
    updateScrolledState();
    window.addEventListener("scroll", updateScrolledState, { passive: true });
    window.addEventListener("storage", refreshProfile);
    return () => {
      window.removeEventListener("scroll", updateScrolledState);
      window.removeEventListener("storage", refreshProfile);
    };
  }, []);

  useEffect(() => {
    if (!profileOpen && !notificationOpen && !supportOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
      if (!notificationRef.current?.contains(event.target))
        setNotificationOpen(false);
      if (!supportRef.current?.contains(event.target)) {
        setSupportOpen(false);
        setSupportView("menu");
      }
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      setNotificationOpen(false);
      setSupportOpen(false);
      setSupportView("menu");
      setEditingProfile(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen, notificationOpen, supportOpen]);

  const profileName = user?.nama || profile?.name || "";
  const profileEmail = user?.email || profile?.email || "";

  function saveProfile(event) {
    event.preventDefault();
    const nextProfile = {
      ...profile,
      name: profileDraft.name.trim(),
      email: profileDraft.email.trim(),
    };
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify(nextProfile),
    );
    setProfile(readCustomerProfile());
    setEditingProfile(false);
    setProfileNotice("Profil tersimpan di browser ini.");
  }

  return (
    <header className={`customer-nav${isScrolled ? " is-scrolled" : ""}`}>
      <Link
        aria-label="Golfzon ID halaman utama"
        className="customer-nav-brand"
        to={homePath}
      >
        <img
          alt="GOLFZON"
          className="customer-nav-logo"
          src="/golfzon-logo.svg"
        />
      </Link>

      <nav aria-label="Navigasi pelanggan" className="customer-nav-items">
        {items.map((item) => (
          <NavLink
            aria-label={item.label}
            className={({ isActive }) =>
              `customer-nav-item${isActive ? " is-active" : ""}`
            }
            end={item.end}
            key={item.to}
            title={item.label}
            to={item.to}
          >
            <span className="customer-nav-label">{item.label}</span>
          </NavLink>
        ))}
        <div className="customer-nav-support" ref={supportRef}>
          <button
            aria-expanded={supportOpen}
            aria-haspopup="dialog"
            className="customer-nav-item customer-nav-support-trigger"
            onClick={() => {
              setSupportOpen((open) => !open);
              setSupportView("menu");
              setProfileOpen(false);
              setNotificationOpen(false);
            }}
            type="button"
          >
            <span>Support</span>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
              <path
                d="m4 6 4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {supportOpen && (
            <div
              aria-label="Support"
              className="customer-nav-support-menu"
              role="dialog"
            >
              {supportView === "menu" ? (
                <>
                  <Link
                    className="customer-nav-support-option"
                    to="/booking#bantuan"
                    onClick={() => setSupportOpen(false)}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                      <path
                        d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-.9.8-1.8 1.1-1.8 2.6M12 17h.01"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                    Help Center
                  </Link>
                  <button
                    className="customer-nav-support-option"
                    onClick={() => setSupportView("contact")}
                    type="button"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.6-.8L4 20l1.3-3.6A7.1 7.1 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M8 11h8m-8 3h5"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                    Contact Us
                  </button>
                </>
              ) : (
                <div className="customer-nav-support-detail">
                  <button
                    className="customer-nav-support-back"
                    onClick={() => setSupportView("menu")}
                    type="button"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                      <path
                        d="m14 18-6-6 6-6"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Kembali
                  </button>
                  <strong>Contact Us</strong>
                  <p>Informasi kontak support belum tersedia.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      <div className="customer-nav-actions">
        {!user ? (
          <Link className="customer-nav-booking" to="/login">
            MASUK
          </Link>
        ) : (
          <>
            <Link className="customer-nav-booking" to="/booking">
              BUAT BOOKING
            </Link>

            <div className="customer-nav-notification" ref={notificationRef}>
              <button
                aria-expanded={notificationOpen}
                aria-haspopup="dialog"
                aria-label="Notifikasi"
                className="customer-nav-icon-button"
                onClick={() => {
                  setNotificationOpen((open) => !open);
                  setProfileOpen(false);
                }}
                type="button"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {notificationOpen && (
                <div
                  aria-label="Notifikasi"
                  className="customer-nav-notification-menu"
                  role="dialog"
                >
                  <strong>Notifikasi</strong>
                  <p>Belum ada notifikasi baru.</p>
                </div>
              )}
            </div>

            <div className="customer-nav-profile" ref={profileRef}>
              <button
                aria-expanded={profileOpen}
                aria-haspopup="dialog"
                aria-label={
                  profileName ? `Profil: ${profileName}` : "Profil pengguna"
                }
                className="customer-nav-profile-trigger"
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationOpen(false);
                  setProfileNotice("");
                  setEditingProfile(false);
                }}
                type="button"
              >
                <span aria-hidden="true" className="customer-nav-avatar">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="12"
                      cy="8"
                      r="3.5"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M5 20a7 7 0 0 1 14 0"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                  {profile?.avatarUrl && (
                    <img
                      alt=""
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                      src={profile.avatarUrl}
                    />
                  )}
                </span>
                {profileName && (
                  <span className="customer-nav-profile-name">
                    {profileName}
                  </span>
                )}
                <svg
                  aria-hidden="true"
                  className="customer-nav-profile-chevron"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="m4 6 4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {profileOpen && (
                <div
                  aria-label="Profil"
                  className="customer-nav-profile-menu"
                  role="dialog"
                >
                  {editingProfile ? (
                    <form
                      className="customer-nav-profile-form"
                      onSubmit={saveProfile}
                    >
                      <p className="customer-nav-profile-menu-title">
                        Edit Profile
                      </p>
                      <label>
                        <span>Nama</span>
                        <input
                          autoComplete="name"
                          onChange={(event) =>
                            setProfileDraft({
                              ...profileDraft,
                              name: event.target.value,
                            })
                          }
                          required
                          value={profileDraft.name}
                        />
                      </label>
                      <label>
                        <span>Email</span>
                        <input
                          autoComplete="email"
                          onChange={(event) =>
                            setProfileDraft({
                              ...profileDraft,
                              email: event.target.value,
                            })
                          }
                          required
                          type="email"
                          value={profileDraft.email}
                        />
                      </label>
                      <div className="customer-nav-profile-form-actions">
                        <button
                          onClick={() => setEditingProfile(false)}
                          type="button"
                        >
                          Batal
                        </button>
                        <button type="submit">Simpan</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="customer-nav-profile-menu-title">
                        {profileName || "Profil"}
                      </p>
                      <span className="customer-nav-profile-email">
                        {profileEmail || "Data profil belum tersedia"}
                      </span>
                      <div className="customer-nav-profile-menu-links">
                        <button
                          onClick={() => {
                            setProfileDraft({
                              name: user?.nama || profile?.name || "",
                              email: user?.email || profile?.email || "",
                            });
                            setEditingProfile(true);
                            setProfileNotice("");
                          }}
                          type="button"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Edit Profile
                        </button>
                        <button
                          onClick={() =>
                            setProfileNotice(
                              "Riwayat pembayaran belum tersedia.",
                            )
                          }
                          type="button"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="3"
                              y="5"
                              width="18"
                              height="14"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="1.7"
                            />
                            <path
                              d="M3 10h18M7 15h3"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                          Payments
                        </button>
                        <Link
                          to="/dashboard#upcoming-title"
                          onClick={() => setProfileOpen(false)}
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="3"
                              y="5"
                              width="18"
                              height="16"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="1.7"
                            />
                            <path
                              d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h6"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                          My Booking
                        </Link>
                        <button
                          onClick={async () => {
                            await logout().catch(() => {});
                            navigate("/", { replace: true });
                          }}
                          type="button"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Keluar
                        </button>
                      </div>
                      {profileNotice && (
                        <p
                          className="customer-nav-profile-notice"
                          role="status"
                        >
                          {profileNotice}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}

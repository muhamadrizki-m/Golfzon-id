import LanguageSwitch from "../LanguageSwitch.jsx";
import { t, useLanguage } from "../../../i18n/language.js";
import { supportText } from "../../../utils/displayLabels.js";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/useAuth.js";
import { API_BASE_URL } from "../../../config/api.js";
import "../../../styles/NavbarDashboardCustomer.css";

const PROFILE_STORAGE_KEY = "golfzon-user-profile";
function readCustomerProfile() {
  try {
    const profile = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) || "null");
    if (!profile || typeof profile !== "object") return null;
    return {
      name: profile.name || profile.fullName || profile.nama || "",
      email: profile.email || "",
      phone: profile.phone || "",
      avatarUrl: profile.avatarUrl || profile.photoUrl || profile.picture || "",
    };
  } catch {
    return null;
  }
}

export default function NavbarDashboardCustomer({ hideMobileTopBar = false }) {
  useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const brandPath = user ? "/dashboard" : "/";
  const items = [
    { label: "Beranda", to: "/", end: true },
    { label: "Fasilitas", to: "/our-facility" },
  ];
  const [isScrolled, setIsScrolled] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [profile, setProfile] = useState(readCustomerProfile);
  const [notificationItems, setNotificationItems] = useState([]);
  const unreadNotificationCount = notificationItems.filter((item) => !item.read_at).length;
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileRef = useRef(null);
  const notificationRef = useRef(null);
  const supportRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const mobileBottomRef = useRef(null);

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
    if (!user) {
      setNotificationItems([]);
      return undefined;
    }

    let active = true;
    const loadNotifications = async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/app/notifications`, {
          timeout: 15000,
          withCredentials: true,
        });
        if (active) setNotificationItems(Array.isArray(data.notifications) ? data.notifications : []);
      } catch {
        if (active) setNotificationItems([]);
      }
    };

    const refreshNotifications = () => {
      void loadNotifications();
    };
    void loadNotifications();
    const refreshInterval = window.setInterval(loadNotifications, 30_000);
    window.addEventListener("focus", refreshNotifications);
    window.addEventListener("golfzon:notifications-updated", refreshNotifications);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      window.removeEventListener("focus", refreshNotifications);
      window.removeEventListener("golfzon:notifications-updated", refreshNotifications);
    };
  }, [user]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const updateKeyboardState = () => {
      const activeElement = document.activeElement;
      const isEditing =
        activeElement instanceof HTMLElement &&
        (activeElement.matches("input, textarea, select") || activeElement.isContentEditable);
      const viewportHeight = viewport?.height ?? window.innerHeight;
      const keyboardHeight = window.innerHeight - viewportHeight;
      setKeyboardOpen(isEditing && keyboardHeight > 120);
    };

    updateKeyboardState();
    viewport?.addEventListener("resize", updateKeyboardState);
    viewport?.addEventListener("scroll", updateKeyboardState);
    window.addEventListener("resize", updateKeyboardState);
    document.addEventListener("focusin", updateKeyboardState);
    document.addEventListener("focusout", updateKeyboardState);
    return () => {
      viewport?.removeEventListener("resize", updateKeyboardState);
      viewport?.removeEventListener("scroll", updateKeyboardState);
      window.removeEventListener("resize", updateKeyboardState);
      document.removeEventListener("focusin", updateKeyboardState);
      document.removeEventListener("focusout", updateKeyboardState);
    };
  }, []);

  useEffect(() => {
    if (!profileOpen && !notificationOpen && !supportOpen && !mobileMenuOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (mobileMenuRef.current?.contains(event.target) || mobileBottomRef.current?.contains(event.target))
        return;
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
      if (!notificationRef.current?.contains(event.target)) setNotificationOpen(false);
      if (!supportRef.current?.contains(event.target)) setSupportOpen(false);
      setMobileMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      setNotificationOpen(false);
      setSupportOpen(false);
      setMobileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen, notificationOpen, supportOpen, mobileMenuOpen]);

  const profileName = user?.nama || profile?.name || "";
  const profileEmail = user?.email || profile?.email || "";

  return (
    <>
      <header
        className={`customer-nav${isScrolled ? " is-scrolled" : ""}${keyboardOpen ? " is-keyboard-open" : ""}${hideMobileTopBar ? " customer-nav--hide-mobile-top" : ""}`}
      >
        <Link aria-label={t("Golfzon ID halaman utama")} className="customer-nav-brand" to={brandPath}>
          <img alt="GOLFZON" className="customer-nav-logo" src="/golfzon-logo.svg" />
        </Link>

        <nav aria-label={t("Navigasi pelanggan")} className="customer-nav-items">
          {items.map((item) => (
            <NavLink
              aria-label={t(item.label)}
              className={({ isActive }) => `customer-nav-item${isActive ? " is-active" : ""}`}
              end={item.end}
              key={item.to}
              title={t(item.label)}
              to={item.to}
            >
              <span className="customer-nav-label">{t(item.label)}</span>
            </NavLink>
          ))}
          <div className="customer-nav-support" ref={supportRef}>
            <button
              aria-expanded={supportOpen}
              aria-haspopup="dialog"
              className="customer-nav-item customer-nav-support-trigger"
              onClick={() => {
                setSupportOpen((open) => !open);
                setProfileOpen(false);
                setNotificationOpen(false);
              }}
              type="button"
            >
              <span>{t("Bantuan")}</span>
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
              <div aria-label={t("Bantuan")} className="customer-nav-support-menu" role="dialog">
                <Link
                  className="customer-nav-support-option"
                  to="/help-desk"
                  onClick={() => setSupportOpen(false)}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
                    <path
                      d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-.9.8-1.8 1.1-1.8 2.6M12 17h.01"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                  {t("Pusat Bantuan")}
                </Link>
                <Link
                  className="customer-nav-support-option"
                  to="/contact-us"
                  onClick={() => setSupportOpen(false)}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.6-.8L4 20l1.3-3.6A7.1 7.1 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path d="M8 11h8m-8 3h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  {t("Hubungi Kami")}
                </Link>
              </div>
            )}
          </div>
        </nav>

        <div className="customer-nav-actions">
          <LanguageSwitch />
          {!user ? (
            <Link className="customer-nav-booking" to="/login">
              {t("MASUK")}
            </Link>
          ) : (
            <>
              <div className="customer-nav-notification" ref={notificationRef}>
                <button
                  aria-expanded={notificationOpen}
                  aria-haspopup="dialog"
                  aria-label={
                    unreadNotificationCount
                      ? t`Notifikasi, ${unreadNotificationCount} belum dibaca`
                      : t("Notifikasi")
                  }
                  className="customer-nav-icon-button"
                  onClick={() => {
                    setNotificationOpen((open) => !open);
                    setProfileOpen(false);
                  }}
                  type="button"
                >
                  <span className="customer-nav-notification-icon">
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {unreadNotificationCount > 0 && (
                      <span aria-hidden="true" className="customer-nav-notification-badge">
                        {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                      </span>
                    )}
                  </span>
                </button>
                {notificationOpen && (
                  <div aria-label={t("Notifikasi")} className="customer-nav-notification-menu" role="dialog">
                    <strong>{t("Notifikasi")}</strong>
                    {notificationItems.length ? (
                      <>
                        <div className="customer-nav-notification-list">
                          {notificationItems.slice(0, 4).map((item) => (
                            <Link
                              className={`customer-nav-notification-item${item.read_at ? " is-read" : ""}`}
                              key={item.notification_uuid}
                              onClick={() => setNotificationOpen(false)}
                              to="/notifications"
                            >
                              <span>{t(supportText(item.title))}</span>
                              <small>{t(supportText(item.message))}</small>
                            </Link>
                          ))}
                        </div>
                        <Link
                          className="customer-nav-notification-all"
                          onClick={() => setNotificationOpen(false)}
                          to="/notifications"
                        >
                          {t("Lihat semua notifikasi")}
                        </Link>
                      </>
                    ) : (
                      <p>{t("Belum ada notifikasi baru.")}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="customer-nav-profile" ref={profileRef}>
                <button
                  aria-expanded={profileOpen}
                  aria-haspopup="dialog"
                  aria-label={profileName ? t`Profil: ${profileName}` : t("Profil pengguna")}
                  className="customer-nav-profile-trigger"
                  onClick={() => {
                    setProfileOpen((open) => !open);
                    setNotificationOpen(false);
                  }}
                  type="button"
                >
                  <span aria-hidden="true" className="customer-nav-avatar">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7" />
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
                  {profileName && <span className="customer-nav-profile-name">{t(profileName)}</span>}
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
                  <div aria-label={t("Profil")} className="customer-nav-profile-menu" role="dialog">
                    <p className="customer-nav-profile-menu-title">{profileName || t("Profil")}</p>
                    <span className="customer-nav-profile-email">
                      {profileEmail || t("Data profil belum tersedia")}
                    </span>
                    <div className="customer-nav-profile-menu-links">
                      <Link to="/account" onClick={() => setProfileOpen(false)}>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7" />
                          <path
                            d="M5 20a7 7 0 0 1 14 0"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                        {t("Informasi Akun")}
                      </Link>
                      <Link to="/my-booking" onClick={() => setProfileOpen(false)}>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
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
                        {t("Pemesanan Saya")}
                      </Link>
                      <button
                        onClick={async () => {
                          await logout().catch(() => {});
                          navigate("/", { replace: true });
                        }}
                        type="button"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {t("Keluar")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="customer-nav-mobile" ref={mobileMenuRef}>
          <button
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t("Tutup menu") : t("Buka menu")}
            className="customer-nav-hamburger"
            onClick={() => setMobileMenuOpen((open) => !open)}
            type="button"
          >
            <span />
            <span />
            <span />
          </button>
          {mobileMenuOpen && (
            <nav aria-label={t("Menu pelanggan")} className="customer-nav-mobile-menu">
              <div className="customer-nav-mobile-menu-group">
                <span className="customer-nav-mobile-menu-label">{t("Navigasi")}</span>
                <Link onClick={() => setMobileMenuOpen(false)} to="/">
                  {t("Beranda")}
                </Link>
                <Link onClick={() => setMobileMenuOpen(false)} to="/our-facility">
                  {t("Fasilitas")}
                </Link>
                <span className="customer-nav-mobile-menu-label">{t("Bantuan")}</span>
                <Link onClick={() => setMobileMenuOpen(false)} to="/help-desk">
                  {t("Pusat Bantuan")}
                </Link>
                <Link onClick={() => setMobileMenuOpen(false)} to="/contact-us">
                  {t("Hubungi Kami")}
                </Link>
              </div>
              <div className="customer-nav-mobile-menu-group">
                <span className="customer-nav-mobile-menu-label">{t("Akun")}</span>
                {!user ? (
                  <Link onClick={() => setMobileMenuOpen(false)} to="/login">
                    {t("Masuk")}
                  </Link>
                ) : (
                  <>
                    <Link onClick={() => setMobileMenuOpen(false)} to="/notifications">
                      {t("Notifikasi")}
                    </Link>
                    <Link onClick={() => setMobileMenuOpen(false)} to="/account">
                      {t("Informasi Akun")}
                    </Link>
                    <Link onClick={() => setMobileMenuOpen(false)} to="/my-booking">
                      {t("Pemesanan Saya")}
                    </Link>
                    <button
                      onClick={async () => {
                        await logout().catch(() => {});
                        setMobileMenuOpen(false);
                        navigate("/", { replace: true });
                      }}
                      type="button"
                    >
                      {t("Keluar")}
                    </button>
                  </>
                )}
              </div>
            </nav>
          )}
        </div>
      </header>

      <nav aria-label={t("Navigasi ponsel")} className="customer-nav-mobile-bottom" ref={mobileBottomRef}>
        <NavLink
          className={({ isActive }) => `customer-nav-mobile-bottom-item${isActive ? " is-active" : ""}`}
          to="/our-facility"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M8 9h.01M12 9h.01M16 9h.01"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{t("Fasilitas")}</span>
        </NavLink>
        <NavLink
          className={({ isActive }) => `customer-nav-mobile-bottom-item${isActive ? " is-active" : ""}`}
          to="/my-booking"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h6"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
          <span>{t("Pemesanan Saya")}</span>
        </NavLink>
        <NavLink
          className={({ isActive }) => `customer-nav-mobile-bottom-item${isActive ? " is-active" : ""}`}
          to="/notifications"
        >
          <span className="customer-nav-notification-icon">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {unreadNotificationCount > 0 && (
              <span aria-hidden="true" className="customer-nav-notification-badge">
                {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
              </span>
            )}
          </span>
          <span>{t("Notifikasi")}</span>
        </NavLink>
        <NavLink
          className={({ isActive }) => `customer-nav-mobile-bottom-item${isActive ? " is-active" : ""}`}
          to={user ? "/account" : "/login"}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <span>{t("Akun")}</span>
        </NavLink>
        <LanguageSwitch mobile />
      </nav>
    </>
  );
}

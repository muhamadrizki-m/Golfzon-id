import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "./NavbarDashboardCustomer.css";

const PROFILE_STORAGE_KEY = "golfzon-user-profile";
const items = [
  { label: "Main", to: "/dashboard", end: true },
  { label: "Booking", to: "/booking" },
  { label: "Support", to: "/booking#bantuan" },
];

function readCustomerProfile() {
  try {
    const profile = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) || "null");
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
  const [isScrolled, setIsScrolled] = useState(false);
  const [profile, setProfile] = useState(readCustomerProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ name: "", email: "" });
  const [profileNotice, setProfileNotice] = useState("");
  const profileRef = useRef(null);
  const notificationRef = useRef(null);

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
    if (!profileOpen && !notificationOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
      if (!notificationRef.current?.contains(event.target)) setNotificationOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      setNotificationOpen(false);
      setEditingProfile(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen, notificationOpen]);

  const profileName = profile?.name || "";

  function saveProfile(event) {
    event.preventDefault();
    const nextProfile = {
      ...profile,
      name: profileDraft.name.trim(),
      email: profileDraft.email.trim(),
    };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    setProfile(readCustomerProfile());
    setEditingProfile(false);
    setProfileNotice("Profil tersimpan di browser ini.");
  }

  return (
    <header className={`customer-nav${isScrolled ? " is-scrolled" : ""}`}>
      <Link aria-label="Golfzon ID dashboard" className="customer-nav-brand" to="/dashboard">
        <img alt="GOLFZON" className="customer-nav-logo" src="/golfzon-logo.svg" />
      </Link>

      <nav aria-label="Navigasi pelanggan" className="customer-nav-items">
        {items.map((item) => (
          <NavLink
            aria-label={item.label}
            className={({ isActive }) => `customer-nav-item${isActive ? " is-active" : ""}`}
            end={item.end}
            key={item.to}
            title={item.label}
            to={item.to}
          >
            <span className="customer-nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="customer-nav-actions">
        <Link className="customer-nav-booking" to="/booking">BUAT BOOKING</Link>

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
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          {notificationOpen && (
            <div aria-label="Notifikasi" className="customer-nav-notification-menu" role="dialog">
              <strong>Notifikasi</strong>
              <p>Belum ada notifikasi baru.</p>
            </div>
          )}
        </div>

        <div className="customer-nav-profile" ref={profileRef}>
          <button
            aria-expanded={profileOpen}
            aria-haspopup="dialog"
            aria-label={profileName ? `Profil: ${profileName}` : "Profil pengguna"}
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
              <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7"/><path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              {profile?.avatarUrl && <img alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} src={profile.avatarUrl} />}
            </span>
            {profileName && <span className="customer-nav-profile-name">{profileName}</span>}
            <svg aria-hidden="true" className="customer-nav-profile-chevron" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>

          {profileOpen && (
            <div aria-label="Profil" className="customer-nav-profile-menu" role="dialog">
              {editingProfile ? (
                <form className="customer-nav-profile-form" onSubmit={saveProfile}>
                  <p className="customer-nav-profile-menu-title">Edit Profile</p>
                  <label>
                    <span>Nama</span>
                    <input autoComplete="name" onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} required value={profileDraft.name} />
                  </label>
                  <label>
                    <span>Email</span>
                    <input autoComplete="email" onChange={(event) => setProfileDraft({ ...profileDraft, email: event.target.value })} required type="email" value={profileDraft.email} />
                  </label>
                  <div className="customer-nav-profile-form-actions">
                    <button onClick={() => setEditingProfile(false)} type="button">Batal</button>
                    <button type="submit">Simpan</button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="customer-nav-profile-menu-title">{profileName || "Profil"}</p>
                  <span className="customer-nav-profile-email">{profile?.email || "Data profil belum tersedia"}</span>
                  <div className="customer-nav-profile-menu-links">
                    <button
                      onClick={() => {
                        setProfileDraft({ name: profile?.name || "", email: profile?.email || "" });
                        setEditingProfile(true);
                        setProfileNotice("");
                      }}
                      type="button"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      Edit Profile
                    </button>
                    <button onClick={() => setProfileNotice("Riwayat pembayaran belum tersedia.")} type="button">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7"/><path d="M3 10h18M7 15h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                      Payments
                    </button>
                    <Link to="/dashboard#upcoming-title" onClick={() => setProfileOpen(false)}>
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.7"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                      My Booking
                    </Link>
                  </div>
                  {profileNotice && <p className="customer-nav-profile-notice" role="status">{profileNotice}</p>}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

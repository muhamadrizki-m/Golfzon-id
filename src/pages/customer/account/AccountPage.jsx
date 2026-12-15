import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faCamera,
  faCalendarDays,
  faChevronRight,
  faClock,
  faLocationDot,
  faReceipt,
  faShieldHalved,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../../../auth/AuthContext.jsx";
import { authApi } from "../../../services/authApi.js";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import "../../../styles/AccountPage.css";

const PROFILE_STORAGE_KEY = "golfzon-user-profile";
const BOOKING_STORAGE_KEY = "goldzon-demo-bookings-v1";

function readProfile() {
  try {
    const savedProfile = JSON.parse(
      window.localStorage.getItem(PROFILE_STORAGE_KEY) || "null",
    );
    return savedProfile && typeof savedProfile === "object" ? savedProfile : {};
  } catch {
    return {};
  }
}

function readBookings() {
  try {
    const savedBookings = JSON.parse(
      window.localStorage.getItem(BOOKING_STORAGE_KEY) || "[]",
    );
    return Array.isArray(savedBookings) ? savedBookings : [];
  } catch {
    return [];
  }
}

function getPaymentStatus(booking) {
  const status = String(booking.paymentStatus || "paid").toLowerCase();

  if (status.includes("pend")) return "pending";
  if (status.includes("expir") || status.includes("kedaluwarsa")) return "expired";
  if (status.includes("fail") || status.includes("cancel") || status.includes("gagal")) {
    return "failed";
  }
  return "paid";
}

function getStatusText(status) {
  if (status === "pending") return "Menunggu pembayaran";
  if (status === "expired") return "Waktu pembayaran habis";
  if (status === "failed") return "Pembayaran gagal";
  return "Pembayaran berhasil";
}

function formatBookingDate(date) {
  if (!date) return "Tanggal belum tersedia";
  const dateValue = new Date(`${date}T12:00:00+07:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(dateValue);
}

function formatPrice(amount) {
  const price = Number(amount);
  if (!Number.isFinite(price)) return "Harga tidak tersedia";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function BookingRow({ booking }) {
  const paymentStatus = getPaymentStatus(booking);

  return (
    <article className="account-transaction-row">
      <div className="account-transaction-main">
        <h3>{booking.room || "Sesi GOLFZON"}</h3>
        <p>
          <FontAwesomeIcon aria-hidden="true" icon={faLocationDot} />
          {booking.venue || "Lokasi GOLFZON"}
        </p>
      </div>
      <div className="account-transaction-details">
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faCalendarDays} />
          {formatBookingDate(booking.date)}
        </span>
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faClock} />
          {booking.slot ? `${booking.slot} WIB` : "Jam belum tersedia"}
        </span>
        <span>{formatPrice(booking.amount)}</span>
      </div>
      <span className={`account-status account-status--${paymentStatus}`}>
        {getStatusText(paymentStatus)}
      </span>
    </article>
  );
}

export default function AccountPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const activeSection = ["info", "history", "active"].includes(searchParams.get("section"))
    ? searchParams.get("section")
    : "info";
  const [profile, setProfile] = useState(readProfile);
  const [bookings, setBookings] = useState(readBookings);
  const [savedMessage, setSavedMessage] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const avatarInputRef = useRef(null);
  const [accountChangeMode, setAccountChangeMode] = useState("");
  const [accountChangeStep, setAccountChangeStep] = useState("notice");
  const [accountChangeEmail, setAccountChangeEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [accountChangeOtp, setAccountChangeOtp] = useState("");
  const [accountChangeMessage, setAccountChangeMessage] = useState("");
  const [accountChangeBusy, setAccountChangeBusy] = useState(false);
  const [form, setForm] = useState(() => {
    const savedProfile = readProfile();
    return {
      name: user?.nama || user?.name || savedProfile.name || "",
      email: user?.email || savedProfile.email || "",
      phone: user?.phone || savedProfile.phone || "",
    };
  });

  useEffect(() => {
    const previousTitle = document.title;
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const previousViewportContent = viewportMeta?.content;
    const isMobileViewport = window.matchMedia("(max-width: 700px)").matches;
    document.body.classList.add("account-page-body");
    if (isMobileViewport) {
      document.documentElement.classList.add("account-page-no-zoom");
      if (viewportMeta) {
        viewportMeta.content = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
      }
    }
    document.title = "GOLFZON ID | Informasi Akun";
    const refreshBookings = () => setBookings(readBookings());
    window.addEventListener("storage", refreshBookings);
    window.addEventListener("focus", refreshBookings);

    return () => {
      document.body.classList.remove("account-page-body");
      document.documentElement.classList.remove("account-page-no-zoom");
      if (viewportMeta && previousViewportContent) viewportMeta.content = previousViewportContent;
      document.title = previousTitle;
      window.removeEventListener("storage", refreshBookings);
      window.removeEventListener("focus", refreshBookings);
    };
  }, []);

  function saveProfile(event) {
    event.preventDefault();
    const nextProfile = {
      ...profile,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    setProfile(nextProfile);
    setSavedMessage("Informasi tersimpan di browser ini.");
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoMessage("Pilih file foto dengan format gambar.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoMessage("Ukuran foto maksimal 5 MB.");
      return;
    }

    try {
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 512 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();

      const { user: updatedUser } = await authApi.uploadAvatar({
        image_data: canvas.toDataURL("image/webp", 0.82),
      });
      updateUser(updatedUser);
      const nextProfile = {
        ...profile,
        avatarUrl: updatedUser.avatar_url,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      };
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      setProfile(nextProfile);
      setPhotoMessage("Foto profil berhasil diperbarui di Supabase.");
      window.dispatchEvent(new Event("storage"));
    } catch {
      setPhotoMessage("Foto tidak dapat diproses. Coba pilih file gambar lain.");
    }
  }

  function openAccountChange(mode) {
    setAccountChangeMode(mode);
    setAccountChangeStep("notice");
    setAccountChangeEmail("");
    setNewPassword("");
    setConfirmNewPassword("");
    setAccountChangeOtp("");
    setAccountChangeMessage("");
  }

  async function sendAccountChangeOtp(event) {
    event?.preventDefault?.();
    if (accountChangeMode === "password" && newPassword !== confirmNewPassword) {
      setAccountChangeMessage("Konfirmasi password belum sama.");
      return;
    }
    setAccountChangeBusy(true);
    setAccountChangeMessage("");
    try {
      const payload = { purpose: accountChangeMode };
      if (accountChangeMode === "email") payload.email = accountChangeEmail.trim();
      if (accountChangeMode === "password") payload.password = newPassword;
      await authApi.requestAccountChangeOtp(payload);
      setAccountChangeStep("otp");
      setAccountChangeMessage("");
    } catch (error) {
      setAccountChangeMessage(error.message);
    } finally {
      setAccountChangeBusy(false);
    }
  }

  async function verifyAccountChangeOtp(event) {
    event.preventDefault();
    setAccountChangeBusy(true);
    setAccountChangeMessage("");
    try {
      const result = await authApi.verifyAccountChangeOtp({
        purpose: accountChangeMode,
        code: accountChangeOtp.trim(),
      });
      updateUser(result.user);
      if (accountChangeMode === "email") {
        setForm((current) => ({ ...current, email: result.user.email }));
        const nextProfile = { ...profile, email: result.user.email };
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
        setProfile(nextProfile);
      }
      setAccountChangeMode("");
      setSavedMessage(accountChangeMode === "email" ? "Email berhasil diperbarui." : "Password berhasil diperbarui.");
    } catch (error) {
      setAccountChangeMessage(error.message);
    } finally {
      setAccountChangeBusy(false);
    }
  }

  const avatarUrl = user?.avatar_url || profile.avatarUrl || profile.photoUrl || profile.picture || "";

  const now = Date.now();
  const activeBookings = bookings.filter((booking) => {
    const paymentStatus = getPaymentStatus(booking);
    const bookingTime = booking.date && booking.slot
      ? new Date(`${booking.date}T${booking.slot}:00+07:00`).getTime()
      : 0;
    return paymentStatus === "pending" || (paymentStatus === "paid" && bookingTime > now);
  });
  const historyBookings = bookings.filter((booking) => {
    const paymentStatus = getPaymentStatus(booking);
    const bookingTime = booking.date && booking.slot
      ? new Date(`${booking.date}T${booking.slot}:00+07:00`).getTime()
      : 0;
    return paymentStatus === "failed"
      || paymentStatus === "expired"
      || (paymentStatus === "paid" && bookingTime <= now);
  });

  return (
    <div className="account-page">
      <NavbarDashboardCustomer hideMobileTopBar />
      <main className="account-page-main">
        <div className="account-mobile-header">
          <strong>My Account</strong>
          {activeSection === "info" && mobileProfileOpen && (
            <button className="account-mobile-profile-back account-mobile-profile-back--header" onClick={() => setMobileProfileOpen(false)} type="button">‹ Kembali ke akun</button>
          )}
        </div>
        <Link className="account-page-back" to="/dashboard">
          <FontAwesomeIcon aria-hidden="true" icon={faArrowLeft} />
          Kembali ke Dashboard
        </Link>
        {activeSection === "info" && !mobileProfileOpen && (
          <section aria-label="Ringkasan akun" className="account-mobile-overview">
            <article className="account-mobile-profile-card">
              <div aria-hidden="true" className="account-mobile-avatar">
                <FontAwesomeIcon icon={faUser} />
                {avatarUrl && <img alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} src={avatarUrl} />}
              </div>
              <div className="account-mobile-profile-copy">
                <strong>{form.name || "Nama akun"}</strong>
                <span>{form.email || user?.email || "Email"}</span>
              </div>
            </article>
            <nav aria-label="Menu akun" className="account-mobile-links">
              <button className="account-mobile-link" onClick={() => setMobileProfileOpen(true)} type="button"><span><strong>Profile Information</strong><small>Manage your personal information</small></span><FontAwesomeIcon aria-hidden="true" className="account-mobile-chevron" icon={faChevronRight} /></button>
              <Link className="account-mobile-link" to="/"><span><strong>About Us</strong><small>Learn more about GOLFZON</small></span><FontAwesomeIcon aria-hidden="true" className="account-mobile-chevron" icon={faChevronRight} /></Link>
              <Link className="account-mobile-link" to="/help-desk"><span><strong>Help Desk</strong><small>Find answers and support</small></span><FontAwesomeIcon aria-hidden="true" className="account-mobile-chevron" icon={faChevronRight} /></Link>
              <Link className="account-mobile-link" to="/contact-us"><span><strong>Contact Us</strong><small>Get in touch with our team</small></span><FontAwesomeIcon aria-hidden="true" className="account-mobile-chevron" icon={faChevronRight} /></Link>
              <button className="account-mobile-link" onClick={async () => { await logout().catch(() => {}); navigate("/", { replace: true }); }} type="button"><span><strong>Keluar</strong><small>Sign out of your account</small></span><FontAwesomeIcon aria-hidden="true" className="account-mobile-chevron" icon={faChevronRight} /></button>
            </nav>
          </section>
        )}
        {activeSection !== "info" && (
          <button className="account-mobile-profile-back" onClick={() => { setSearchParams({ section: "info" }); setMobileProfileOpen(false); }} type="button">‹ My Account</button>
        )}
        <div className={`account-page-layout${activeSection === "info" && !mobileProfileOpen ? " account-page-layout--mobile-hidden" : ""}`}>
          {activeSection === "info" && (
            <section className="account-page-panel">
              <div className="account-profile-summary">
                <div aria-hidden="true" className="account-profile-avatar">
                  <FontAwesomeIcon icon={faUser} />
                  {avatarUrl && <img alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} src={avatarUrl} />}
                </div>
                <div className="account-profile-identity">
                  <strong>{form.name || "Nama akun"}</strong>
                  <span>{form.email || "Akun GOLFZON"}</span>
                </div>
                <input
                  accept="image/*"
                  aria-label="Pilih foto profil"
                  className="account-photo-input"
                  onChange={handlePhotoChange}
                  ref={avatarInputRef}
                  type="file"
                />
                <button className="account-change-photo" onClick={() => avatarInputRef.current?.click()} type="button">
                  <FontAwesomeIcon aria-hidden="true" icon={faCamera} />
                  Change Photo
                </button>
              </div>
              {photoMessage && <p aria-live="polite" className="account-photo-message" role="status">{photoMessage}</p>}
              <form className="account-info-form" onSubmit={saveProfile}>
                <h3 className="account-info-subheading">Personal Information</h3>
                <div className="account-info-fields">
                  <label>
                    <span>Name</span>
                    <input
                      autoComplete="name"
                      maxLength="100"
                      onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                      required
                      value={form.name}
                    />
                  </label>
                  <label>
                    <span>Email address</span>
                    <input
                      aria-label="Ubah email dengan verifikasi OTP"
                      onClick={() => openAccountChange("email")}
                      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openAccountChange("email"); } }}
                      readOnly
                      value={form.email}
                    />
                  </label>
                  <label>
                    <span>Phone number</span>
                    <input
                      autoComplete="tel"
                      inputMode="tel"
                      maxLength="20"
                      onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                      placeholder="Masukkan nomor telepon"
                      type="tel"
                      value={form.phone}
                    />
                  </label>
                  <label className="account-password-field">
                    <span>Password</span>
                    <input
                      aria-label="Ubah password dengan verifikasi OTP"
                      onClick={() => openAccountChange("password")}
                      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openAccountChange("password"); } }}
                      readOnly
                      type="text"
                      value="••••••••"
                    />
                  </label>
                </div>
                <div aria-live="polite" className="account-info-form-footer">
                  <p>{savedMessage || ""}</p>
                  <button type="submit">Save changes</button>
                </div>
              </form>
              <p className="account-page-storage-note">
                <FontAwesomeIcon aria-hidden="true" icon={faShieldHalved} />
                Perubahan profil dari halaman ini saat ini disimpan di browser ini.
              </p>
            </section>
          )}

          {activeSection === "history" && (
            <section aria-labelledby="account-history-title" className="account-page-panel">
              <div className="account-page-panel-heading">
                <div>
                  <h2 id="account-history-title">History Transaksi</h2>
                  <p>Booking yang sudah selesai atau tidak berhasil dibayar.</p>
                </div>
              </div>
              {historyBookings.length ? (
                <div className="account-transaction-list">
                  {historyBookings.map((booking) => (
                    <BookingRow booking={booking} key={booking.orderId || `${booking.date}-${booking.slot}`} />
                  ))}
                </div>
              ) : (
                <div className="account-page-empty">
                  <FontAwesomeIcon aria-hidden="true" icon={faReceipt} />
                  <h3>Belum ada history transaksi</h3>
                  <p>Riwayat booking akan muncul di sini setelah ada transaksi.</p>
                </div>
              )}
            </section>
          )}

          {activeSection === "active" && (
            <section aria-labelledby="account-active-title" className="account-page-panel">
              <div className="account-page-panel-heading">
                <div>
                  <h2 id="account-active-title">Transaksi Berlangsung</h2>
                  <p>Pantau status pembayaran untuk booking yang sedang berjalan.</p>
                </div>
              </div>
              {activeBookings.length ? (
                <div className="account-transaction-list">
                  {activeBookings.map((booking) => (
                    <BookingRow booking={booking} key={booking.orderId || `${booking.date}-${booking.slot}`} />
                  ))}
                </div>
              ) : (
                <div className="account-page-empty">
                  <FontAwesomeIcon aria-hidden="true" icon={faClock} />
                  <h3>Belum ada transaksi berlangsung</h3>
                  <p>Status pembayaran booking akan tampil di sini.</p>
                  <Link to="/our-facility">
                    Buat booking <FontAwesomeIcon aria-hidden="true" icon={faArrowRight} />
                  </Link>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
      {accountChangeMode && (
        <div className="account-change-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !accountChangeBusy) setAccountChangeMode(""); }}>
          <section aria-labelledby="account-change-title" aria-modal="true" className="account-change-dialog" role="dialog">
            <button aria-label="Tutup" className="account-change-close" disabled={accountChangeBusy} onClick={() => setAccountChangeMode("")} type="button">×</button>
            <p className="account-change-eyebrow">VERIFIKASI AKUN</p>
            <h2 id="account-change-title">Pemberitahuan!</h2>
            <p className="account-change-copy">
              {accountChangeStep === "notice"
                ? `Untuk mengubah ${accountChangeMode === "email" ? "email" : "password"}, kamu perlu verifikasi OTP. Kode akan dikirim ke email akunmu (${user?.email || form.email}).`
                : `Kode OTP sudah dikirim ke email akunmu (${user?.email || form.email}). Masukkan kode untuk melanjutkan perubahan.`}
            </p>
            {accountChangeStep === "notice" ? (
              <form onSubmit={sendAccountChangeOtp}>
                {accountChangeMode === "email" ? (
                  <label className="account-change-field">
                    <span>Email baru</span>
                    <input autoComplete="email" onChange={(event) => setAccountChangeEmail(event.target.value)} placeholder="nama@email.com" required type="email" value={accountChangeEmail} />
                  </label>
                ) : (
                  <>
                    <label className="account-change-field">
                      <span>Password baru</span>
                      <input autoComplete="new-password" minLength="8" onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} />
                    </label>
                    <label className="account-change-field">
                      <span>Konfirmasi password baru</span>
                      <input autoComplete="new-password" minLength="8" onChange={(event) => setConfirmNewPassword(event.target.value)} required type="password" value={confirmNewPassword} />
                    </label>
                  </>
                )}
                {accountChangeMessage && <p aria-live="polite" className="account-change-message" role="status">{accountChangeMessage}</p>}
                <button className="account-change-submit" disabled={accountChangeBusy} type="submit">{accountChangeBusy ? "Mengirim OTP…" : "Kirim OTP"}</button>
              </form>
            ) : (
              <form onSubmit={verifyAccountChangeOtp}>
                <label className="account-change-field">
                  <span>Kode OTP</span>
                  <input autoComplete="one-time-code" autoFocus inputMode="numeric" maxLength="6" minLength="6" onChange={(event) => setAccountChangeOtp(event.target.value.replace(/\D/g, ""))} pattern="[0-9]{6}" placeholder="000000" required value={accountChangeOtp} />
                </label>
                {accountChangeMessage && <p aria-live="polite" className="account-change-message" role="status">{accountChangeMessage}</p>}
                <button className="account-change-submit" disabled={accountChangeBusy} type="submit">{accountChangeBusy ? "Memverifikasi…" : "Verifikasi dan ubah"}</button>
                <button className="account-change-resend" disabled={accountChangeBusy} onClick={() => sendAccountChangeOtp()} type="button">Kirim ulang OTP</button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

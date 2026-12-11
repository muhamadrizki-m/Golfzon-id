import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarDays,
  faClock,
  faLocationDot,
  faReceipt,
  faShieldHalved,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../../../auth/AuthContext.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import "./AccountPage.css";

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

function AccountNavigation({ activeSection, onSelect }) {
  const sections = [
    { id: "info", label: "Informasi Akun", icon: faUser },
    { id: "history", label: "History Transaksi", icon: faReceipt },
    { id: "active", label: "Transaksi Berlangsung", icon: faClock },
  ];

  return (
    <nav aria-label="Menu akun" className="account-page-menu">
      <p className="account-page-menu-label">Pengaturan akun</p>
      {sections.map((section) => (
        <button
          aria-current={activeSection === section.id ? "page" : undefined}
          className="account-page-menu-item"
          key={section.id}
          onClick={() => onSelect(section.id)}
          type="button"
        >
          <FontAwesomeIcon aria-hidden="true" icon={section.icon} />
          <span>{section.label}</span>
        </button>
      ))}
      <p className="account-page-menu-note">
        Kelola data akun dan pantau status pembayaran booking Anda.
      </p>
    </nav>
  );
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
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = ["info", "history", "active"].includes(searchParams.get("section"))
    ? searchParams.get("section")
    : "info";
  const [profile, setProfile] = useState(readProfile);
  const [bookings, setBookings] = useState(readBookings);
  const [savedMessage, setSavedMessage] = useState("");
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
    document.body.classList.add("account-page-body");
    document.title = "GOLFZON ID | Informasi Akun";
    const refreshBookings = () => setBookings(readBookings());
    window.addEventListener("storage", refreshBookings);
    window.addEventListener("focus", refreshBookings);

    return () => {
      document.body.classList.remove("account-page-body");
      document.title = previousTitle;
      window.removeEventListener("storage", refreshBookings);
      window.removeEventListener("focus", refreshBookings);
    };
  }, []);

  function selectSection(section) {
    setSavedMessage("");
    if (section === "info") {
      setSearchParams({}, { replace: false });
      return;
    }
    setSearchParams({ section }, { replace: false });
  }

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
      <NavbarDashboardCustomer />
      <main className="account-page-main">
        <p className="account-page-breadcrumb">
          <Link to="/dashboard">Main</Link>
          <span aria-hidden="true">/</span>
          Akun Saya
        </p>
        <header className="account-page-heading">
          <p className="account-page-eyebrow">AKUN GOLFZON</p>
          <h1>Akun Saya</h1>
          <p>Kelola informasi akun dan pantau transaksi booking Anda di satu tempat.</p>
        </header>

        <div className="account-page-layout">
          <AccountNavigation activeSection={activeSection} onSelect={selectSection} />

          {activeSection === "info" && (
            <section aria-labelledby="account-info-title" className="account-page-panel">
              <div className="account-page-panel-heading">
                <div>
                  <h2 id="account-info-title">Informasi Akun</h2>
                  <p>Periksa atau ubah data yang terhubung ke akun GOLFZON Anda.</p>
                </div>
              </div>
              <form className="account-info-form" onSubmit={saveProfile}>
                <label>
                  <span>Nama lengkap</span>
                  <input
                    autoComplete="name"
                    maxLength="100"
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    required
                    value={form.name}
                  />
                </label>
                <label>
                  <span>Email</span>
                  <input
                    autoComplete="email"
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    required
                    type="email"
                    value={form.email}
                  />
                </label>
                <label>
                  <span>Nomor telepon</span>
                  <input
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength="20"
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    placeholder="Masukkan nomor telepon"
                    type="tel"
                    value={form.phone}
                  />
                  <small>Opsional. Digunakan untuk menghubungi Anda terkait pemesanan.</small>
                </label>
                <div aria-live="polite" className="account-info-form-footer">
                  <p>{savedMessage || ""}</p>
                  <button type="submit">Simpan perubahan</button>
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
                  <Link to="/booking">
                    Buat booking <FontAwesomeIcon aria-hidden="true" icon={faArrowRight} />
                  </Link>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

import { t, useLanguage, getLocale } from "../../../i18n/language.js";
import { paymentStatusLabel, roomLabel } from "../../../utils/displayLabels.js";
import { bookingStage, isUpcoming, canCancel, bookingAmount } from "../../../utils/customerBookings.js";
import { cancelBooking } from "../../../services/cancelBooking.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCalendarDays,
  faClock,
  faLocationDot,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../auth/useAuth.js";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import GuestAccessPrompt from "../../../components/customer/GuestAccessPrompt.jsx";
import { API_BASE_URL } from "../../../config/api.js";
import "./MyBookingPage.css";

const API_URL = API_BASE_URL;
const bookingApi = axios.create({ baseURL: API_URL, timeout: 20000, withCredentials: true });

const bookingLabels = {
  pending: "Menunggu pembayaran",
  confirmed: "Menunggu lapor hadir",
  cancelled: "Dibatalkan",
  checked_in: "Sedang bermain",
  completed: "Selesai",
  no_show: "Tidak hadir",
};

function formatDate(value) {
  if (!value) return "Tanggal belum tersedia";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00+07:00`);
  return new Intl.DateTimeFormat(getLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatPrice(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Harga belum tersedia";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function MyBookingRow({ booking, now, reload }) {
  useLanguage();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function cancel() {
    setBusy(true);
    setMessage("");
    try {
      const result = await cancelBooking(bookingApi, booking.order_id, paymentStatus);
      if (result) await reload();
    } catch (error) {
      setMessage(error.response?.data?.message || "Pemesanan belum dapat dibatalkan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  const paymentStatus = String(booking.payment_status || "unpaid").toLowerCase();
  const bookingStatus = bookingStage(booking, now);
  const duration = Number(booking.duration_hours) || 1;
  return (
    <article className="my-booking-item">
      <div className="my-booking-item-top">
        <div>
          <span className="my-booking-room-type">{roomLabel(booking.room_type_name) || t("Simulator GOLFZON")}</span>
          <h2>{roomLabel(booking.room_name) || t("Sesi GOLFZON")}</h2>
        </div>
        <span className={`my-booking-state is-${bookingStatus}`}>
          {t(bookingLabels[bookingStatus] || "Status belum tersedia")}
        </span>
      </div>
      <div className="my-booking-details">
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faLocationDot} />
          {booking.outlet_name || "GOLFZON"}
        </span>
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faCalendarDays} />
          {formatDate(booking.play_date)}
        </span>
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faClock} />
          {booking.start_time || `${String(booking.start_hour).padStart(2, "0")}:00`} WIB · {duration} {t("jam")}
        </span>
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faUsers} />
          {booking.players_count || 1} {t("pemain")}
        </span>
      </div>
      <div className="my-booking-item-bottom">
        <div>
          <span className={`my-booking-payment is-${paymentStatus}`}>
            {t(paymentStatusLabel(paymentStatus))}
          </span>
          {booking.booking_code && (
            <span className="my-booking-code">
              {t("Kode pemesanan")} <strong>{booking.booking_code}</strong>
            </span>
          )}
        </div>
        {paymentStatus === "paid" && bookingStatus === "cancelled" && (
          <small>
            {booking.needs_review
              ? t("Pembayaran perlu diperiksa. Hubungi Pusat Bantuan.")
              : t("Tanpa pengembalian dana")}
          </small>
        )}
        <strong className="my-booking-amount">{formatPrice(bookingAmount(booking))}</strong>
      </div>
      {canCancel(booking, now) && (
        <button className="booking-cancel-action" type="button" disabled={busy} onClick={cancel}>
          {busy ? t("Membatalkan…") : t("Batalkan pemesanan")}
        </button>
      )}
      {message && <p role="alert">{t(message)}</p>}
    </article>
  );
}

export default function MyBookingPage() {
  const language = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const [bookings, setBookings] = useState([]);
  const [params, setParams] = useSearchParams();
  const filter = ["all", "history"].includes(params.get("tab")) ? params.get("tab") : "upcoming";
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const { data } = await bookingApi.get("/app/booking/my-bookings");
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Pemesanan belum dapat dimuat. Coba lagi.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setIsLoading(false);
      return;
    }
    loadBookings();
  }, [authLoading, loadBookings, user]);

  const filteredBookings = useMemo(() => {
    if (filter === "upcoming") return bookings.filter((booking) => isUpcoming(booking, now));
    if (filter === "history") return bookings.filter((booking) => !isUpcoming(booking, now));
    return bookings;
  }, [bookings, filter, now]);

  const counts = useMemo(() => {
    return {
      upcoming: bookings.filter((booking) => isUpcoming(booking, now)).length,
      history: bookings.filter((booking) => !isUpcoming(booking, now)).length,
    };
  }, [bookings, now]);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("my-booking-body");
    document.title = t("GOLFZON ID | Pemesanan Saya");
    return () => {
      document.body.classList.remove("my-booking-body");
      document.title = previousTitle;
    };
  }, [language]);

  const filters = [
    { id: "upcoming", label: "Aktif", count: counts.upcoming },
    { id: "history", label: "Riwayat", count: counts.history },
    { id: "all", label: "Semua" },
  ];

  return (
    <div className="my-booking-page">
      <NavbarDashboardCustomer />
      <main className="my-booking-main">
        {!authLoading && !user ? (
          <GuestAccessPrompt
            description={t("Masuk atau daftar untuk melihat pemesanan dan pesan sesi bermainmu.")}
            title={t("Simpan rencana bermainmu!")}
          />
        ) : (
          <>
            <Link className="my-booking-back" to="/dashboard">
              <FontAwesomeIcon aria-hidden="true" icon={faArrowLeft} />
              {t("Kembali ke beranda")}
            </Link>
            <div aria-label={t("Filter pemesanan")} className="my-booking-filters" role="group">
              {filters.map((item) => (
                <button
                  aria-pressed={filter === item.id}
                  className={filter === item.id ? "is-active" : ""}
                  key={item.id}
                  onClick={() => setParams({ tab: item.id })}
                  type="button"
                >
                  {t(item.label)}
                  {item.count !== undefined && <span>{item.count}</span>}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="my-booking-message" role="status">
                {t("Memuat pemesanan...")}
              </div>
            ) : error ? (
              <div className="my-booking-message is-error" role="alert">
                <p>{t(error)}</p>
                <button onClick={loadBookings} type="button">
                  {t("Coba lagi")}
                </button>
              </div>
            ) : filteredBookings.length ? (
              <div className="my-booking-list">
                {filteredBookings.map((booking) => (
                  <MyBookingRow
                    now={now}
                    reload={loadBookings}
                    booking={booking}
                    key={booking.booking_uuid}
                  />
                ))}
              </div>
            ) : (
              <div className="my-booking-empty">
                <img
                  alt=""
                  aria-hidden="true"
                  className="my-booking-empty-illustration"
                  src="/booking-empty-illustration.png"
                />
                <h2>{filter === "history" ? t("Belum ada riwayat pemesanan") : t("Belum ada pemesanan")}</h2>
                <p>
                  {filter === "history"
                    ? t("Pemesanan yang sudah selesai akan muncul di sini.")
                    : t("Pilih ruangan dan jadwal untuk mulai bermain.")}
                </p>
                <Link to="/our-facility">{t("Buat Pemesanan")}</Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

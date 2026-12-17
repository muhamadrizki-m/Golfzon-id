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

const paymentLabels = {
  unpaid: "UNPAID",
  paid: "PAID",
  expired: "EXPIRED",
  cancelled: "CANCELLED",
  failed: "FAILED",
};

const bookingLabels = {
  pending: "Menunggu pembayaran",
  confirmed: "Menunggu check-in",
  cancelled: "Dibatalkan",
  checked_in: "Sedang bermain",
  completed: "Selesai",
  no_show: "No show",
};

function formatDate(value) {
  if (!value) return "Tanggal belum tersedia";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00+07:00`);
  return new Intl.DateTimeFormat("id-ID", {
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
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function cancel() {
    setBusy(true);
    setMessage("");
    try {
      const result = await cancelBooking(bookingApi, booking.order_id, paymentStatus);
      if (result) await reload();
    } catch (error) {
      setMessage(error.response?.data?.message || "Booking belum dapat dibatalkan. Coba lagi.");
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
          <span className="my-booking-room-type">{booking.room_type_name || "GOLFZON Simulator"}</span>
          <h2>{booking.room_name || "Sesi GOLFZON"}</h2>
        </div>
        <span className={`my-booking-state is-${bookingStatus}`}>
          {bookingLabels[bookingStatus] || bookingStatus}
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
          {booking.start_time || `${String(booking.start_hour).padStart(2, "0")}:00`} WIB · {duration} jam
        </span>
        <span>
          <FontAwesomeIcon aria-hidden="true" icon={faUsers} />
          {booking.players_count || 1} pemain
        </span>
      </div>
      <div className="my-booking-item-bottom">
        <div>
          <span className={`my-booking-payment is-${paymentStatus}`}>
            {paymentLabels[paymentStatus] || paymentStatus.toUpperCase()}
          </span>
          {booking.booking_code && (
            <span className="my-booking-code">
              Kode booking <strong>{booking.booking_code}</strong>
            </span>
          )}
        </div>
        {paymentStatus === "paid" && bookingStatus === "cancelled" && (
          <small>
            {booking.needs_review
              ? "Pembayaran perlu diperiksa. Hubungi Help Desk."
              : "Tanpa pengembalian dana"}
          </small>
        )}
        <strong className="my-booking-amount">{formatPrice(bookingAmount(booking))}</strong>
      </div>
      {canCancel(booking, now) && (
        <button className="booking-cancel-action" type="button" disabled={busy} onClick={cancel}>
          {busy ? "Membatalkan…" : "Batalkan booking"}
        </button>
      )}
      {message && <p role="alert">{message}</p>}
    </article>
  );
}

export default function MyBookingPage() {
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
          "Booking belum dapat dimuat. Pastikan backend berjalan lalu coba lagi.",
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
    document.title = "GOLFZON ID | My Booking";
    return () => {
      document.body.classList.remove("my-booking-body");
      document.title = previousTitle;
    };
  }, []);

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
            description="Log in atau register untuk melihat booking dan pesan sesi bermainmu."
            title="Simpan rencana bermainmu!"
          />
        ) : (
          <>
            <Link className="my-booking-back" to="/dashboard">
              <FontAwesomeIcon aria-hidden="true" icon={faArrowLeft} />
              Kembali ke Dashboard
            </Link>
            <div aria-label="Filter booking" className="my-booking-filters" role="group">
              {filters.map((item) => (
                <button
                  aria-pressed={filter === item.id}
                  className={filter === item.id ? "is-active" : ""}
                  key={item.id}
                  onClick={() => setParams({ tab: item.id })}
                  type="button"
                >
                  {item.label}
                  {item.count !== undefined && <span>{item.count}</span>}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="my-booking-message" role="status">
                Memuat booking...
              </div>
            ) : error ? (
              <div className="my-booking-message is-error" role="alert">
                <p>{error}</p>
                <button onClick={loadBookings} type="button">
                  Coba lagi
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
                <h2>{filter === "history" ? "Belum ada riwayat booking" : "Belum ada booking"}</h2>
                <p>
                  {filter === "history"
                    ? "Booking yang sudah selesai akan muncul di sini."
                    : "Pilih room dan jadwal untuk mulai bermain."}
                </p>
                <Link to="/our-facility">Buat Booking</Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

import { t, useLanguage } from "../../i18n/language.js";
import { paymentStatusLabel, roomLabel } from "../../utils/displayLabels.js";
import SlotRecommendation from "./SlotRecommendation.jsx";
import { cancelBooking } from "../../services/cancelBooking.js";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.js";
import NavbarDashboardCustomer from "../../components/customer/navbar/NavbarDashboardCustomer";
import { API_BASE_URL } from "../../config/api.js";
import { ASSET_BASE_URL, assetUrl } from "../../config/assets.js";
import { BOOKING_TIME_SLOTS, endsBeforeClosing, operatingHoursText } from "../../utils/bookingTimes.js";
import "../../styles/Login.css";
import "../../styles/Booking.css";

const API_URL = API_BASE_URL;
const paymentApi = axios.create({ baseURL: API_URL, timeout: 20000, withCredentials: true });
const PENDING_PAYMENT_KEY = "golfzon-pending-qris-v1";
// Links made before the Storage migration still carry a local path.
const LEGACY_FACILITY_IMAGES = {
  "/work-official.jpg": assetUrl("facilities/work-official.jpg"),
  "/golfzon-lounge.webp": assetUrl("facilities/golfzon-lounge.webp"),
  "/dashboard-golf-hero.png": assetUrl("facilities/dashboard-golf-hero.png"),
};
const DEFAULT_FACILITY_IMAGE = assetUrl("facilities/golfzon-lounge.webp");
const SLOTS = BOOKING_TIME_SLOTS;

const VENUES = [
  {
    id: "wijaya",
    name: "Golfzon Wijaya",
    location: "Melawai · Kebayoran Baru",
    address: "Grand Wijaya Center Blok H No. 5, Lantai 3, Jl. Wijaya II No. 122, Jakarta Selatan 12160.",
  },
  {
    id: "ritz-carlton",
    name: "Golfzon Ritz-Carlton",
    location: "Mega Kuningan · Jakarta Selatan",
    address:
      "The Ritz-Carlton Jakarta, Mega Kuningan, Jl. Dr. Ide Anak Agung Gde Agung No. 1, Kav. E.1.1, Jakarta Selatan 12950.",
  },
];

function getJakartaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function formatPrice(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getBookingStatusLabel(status) {
  const labels = {
    pending: "MENUNGGU PEMBAYARAN",
    confirmed: "LUNAS · BELUM LAPOR HADIR",
    cancelled: "DIBATALKAN",
    checked_in: "SEDANG BERMAIN",
    completed: "SELESAI",
    no_show: "TIDAK HADIR",
  };
  const normalizedStatus = String(status || "").toLowerCase();
  return labels[normalizedStatus] || "STATUS BELUM TERSEDIA";
}

function readPendingPayment() {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(PENDING_PAYMENT_KEY) || "null");
    return value && value.order_id && value.qr_image ? value : null;
  } catch {
    return null;
  }
}

function getPaymentError(error, fallback) {
  const responseMessage = error.response?.data?.message;
  if (typeof responseMessage === "string" && responseMessage.trim()) return responseMessage;
  if (error.response) return `Server pembayaran mengembalikan HTTP ${error.response.status}.`;
  if (["ECONNABORTED", "ETIMEDOUT"].includes(error.code)) {
    return "Koneksi ke server pembayaran melewati batas waktu. Pastikan Golfzon Services aktif, lalu coba lagi.";
  }
  if (error.code === "ERR_NETWORK") {
    return `Tidak dapat terhubung ke server pembayaran di ${API_URL}. Pastikan Golfzon Services aktif.`;
  }
  return error.message || fallback;
}

function QrisUrl({ url }) {
  useLanguage();
  const input = useRef(null);
  const [message, setMessage] = useState("");
  if (!/^https:\/\/(?:api(?:\.sandbox)?|merchants-app(?:\.sbx)?)\.midtrans\.com\//i.test(url)) return null;

  async function copyUrl() {
    input.current.select();
    try {
      await navigator.clipboard.writeText(url);
      setMessage("URL tersalin");
    } catch {
      setMessage("Salin manual URL yang dipilih");
    }
  }

  return (
    <div className="qris-url">
      <textarea
        ref={input}
        aria-label={t("URL QRIS")}
        readOnly
        rows={3}
        value={url}
        onFocus={(event) => event.target.select()}
      />
      <button type="button" onClick={copyUrl}>
        {t("Salin URL")}
      </button>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {t("Buka QR ↗")}
      </a>
      {message && <small role="status">{t(message)}</small>}
    </div>
  );
}

function QrisPaymentPage({ payment, onReturn }) {
  useLanguage();
  const [paymentStatus, setPaymentStatus] = useState((payment.payment_status || "UNPAID").toLowerCase());
  const [bookingStatus, setBookingStatus] = useState((payment.booking_status || "PENDING").toLowerCase());
  const [isCancelling, setIsCancelling] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showCancelledModal, setShowCancelledModal] = useState(false);
  const [isSuccessModalClosing, setIsSuccessModalClosing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Memeriksa pembayaran secara otomatis.");
  const cancelled = useRef(false);
  const successModalShown = useRef(false);
  const successModalCloseTimer = useRef(null);
  const [now, setNow] = useState(Date.now());
  const expiry = payment.expiry_time?.replace(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/, "$1T$2+07:00");
  const expiresAt = expiry ? Date.parse(expiry) : payment.expires_at_client;
  const remainingSeconds = Number.isFinite(expiresAt) ? Math.max(0, Math.floor((expiresAt - now) / 1000)) : 0;
  const waitingForSettlement = paymentStatus === "unpaid" && remainingSeconds === 0;
  const countdown = `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    let checking = false;
    let settled = false;

    async function checkPaymentStatus() {
      if (checking || settled || !active || cancelled.current) return;
      checking = true;
      try {
        const { data: result } = await paymentApi.get(
          `/app/payment/status/${encodeURIComponent(payment.order_id)}`,
        );
        if (!active || cancelled.current) return;

        const normalizedStatus = String(result.payment_status || "").toUpperCase();
        const normalizedBookingStatus = String(result.booking_status || "PENDING").toLowerCase();
        setBookingStatus(normalizedBookingStatus);
        if (normalizedStatus === "PAID") {
          if (normalizedBookingStatus === "confirmed" && !successModalShown.current) {
            successModalShown.current = true;
            setShowSuccessModal(true);
            window.dispatchEvent(new Event("golfzon:notifications-updated"));
          }
          settled = ["cancelled", "completed", "no_show"].includes(normalizedBookingStatus);
          setPaymentStatus("paid");
          setStatusMessage(
            result.needs_review
              ? "Pembayaran diterima, tetapi reservasi tidak aktif. Hubungi Pusat Bantuan."
              : normalizedBookingStatus === "cancelled"
                ? "Pemesanan dibatalkan. Pembayaran yang sudah berhasil tidak dikembalikan."
                : normalizedBookingStatus === "no_show"
                  ? "Pembayaran tercatat dan pemesanan berstatus TIDAK HADIR."
                  : normalizedBookingStatus === "completed"
                    ? "Kehadiran sudah tercatat."
                    : "Pembayaran berhasil dikonfirmasi Midtrans.",
          );
          window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
        } else if (normalizedStatus === "EXPIRED") {
          settled = true;
          setPaymentStatus("expired");
          setStatusMessage("QRIS kedaluwarsa dan pemesanan dibatalkan.");
        } else if (["CANCELLED", "FAILED"].includes(normalizedStatus)) {
          settled = true;
          setPaymentStatus(normalizedStatus.toLowerCase());
          setStatusMessage(normalizedStatus === "CANCELLED" ? "Pembayaran dibatalkan." : "Pembayaran gagal.");
        } else if (normalizedBookingStatus === "cancelled") {
          settled = true;
          setStatusMessage("Pemesanan dibatalkan sebelum pembayaran selesai.");
          window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
        } else {
          setPaymentStatus("unpaid");
          setStatusMessage("Belum dibayar. Status diperiksa otomatis.");
        }
      } catch (error) {
        if (active && !cancelled.current && [401, 403, 404].includes(error.response?.status)) {
          settled = true;
          window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
          window.location.replace("/booking");
          return;
        }
        if (active && !cancelled.current)
          setStatusMessage(getPaymentError(error, "Status pembayaran sedang dicoba kembali."));
      } finally {
        checking = false;
      }
    }

    checkPaymentStatus();
    const interval = window.setInterval(checkPaymentStatus, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [payment.order_id]);

  useEffect(() => () => window.clearTimeout(successModalCloseTimer.current), []);

  function closeSuccessModal() {
    if (isSuccessModalClosing) return;
    setIsSuccessModalClosing(true);
    successModalCloseTimer.current = window.setTimeout(() => {
      setShowSuccessModal(false);
      setIsSuccessModalClosing(false);
    }, 230);
  }

  async function handleCancelBooking() {
    setIsCancelling(true);
    try {
      const result = await cancelBooking(paymentApi, payment.order_id, paymentStatus);
      if (!result) return;
      setPaymentStatus(String(result.payment_status || "UNPAID").toLowerCase());
      setBookingStatus(String(result.booking_status || "CANCELLED").toLowerCase());
      setStatusMessage(result.message || "Pemesanan dibatalkan.");
      cancelled.current = true;
      setShowSuccessModal(false);
      setShowCancelledModal(true);
      window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
    } catch (error) {
      setStatusMessage(getPaymentError(error, "Pemesanan belum dapat dibatalkan."));
    } finally {
      setIsCancelling(false);
    }
  }

  const bookingIsCancelled = bookingStatus === "cancelled";
  const bookingIsNoShow = bookingStatus === "no_show";

  return (
    <div className="booking-page">
      <NavbarDashboardCustomer />
      <main className="qris-page">
        <div className="qris-checkout-layout">
          <section aria-label={t("Pembayaran QRIS")} className={`qris-code-card is-${paymentStatus}`}>
            {paymentStatus === "paid" && !bookingIsCancelled && !bookingIsNoShow ? (
              <div aria-hidden="true" className="qris-success-mark">
                ✓
              </div>
            ) : waitingForSettlement ||
              paymentStatus === "expired" ||
              paymentStatus === "cancelled" ||
              paymentStatus === "failed" ||
              bookingIsCancelled ||
              bookingIsNoShow ? (
              <div aria-hidden="true" className="qris-expired-mark">
                !
              </div>
            ) : (
              <>
                <img
                  alt={t("QRIS untuk pembayaran pemesanan Golfzon")}
                  className="qris-code-image"
                  src={payment.qr_image}
                />
                <QrisUrl key={payment.qr_url} url={payment.qr_url} />
              </>
            )}
            <strong className="qris-payment-amount">{formatPrice(payment.amount)}</strong>
            <p aria-live="polite" className="qris-status-message" role="status">
              {waitingForSettlement ? t("Waktu QRIS habis. Menunggu konfirmasi pembayaran.") : statusMessage}
            </p>
            {paymentStatus === "unpaid" && !waitingForSettlement && !bookingIsCancelled && (
              <p className="qris-countdown">
                {t("Berlaku selama")} <strong>{countdown}</strong>
              </p>
            )}
          </section>

          <aside className="qris-order-card">
            <div className="qris-order-card-heading">
              <span>{t("RINGKASAN PEMESANAN")}</span>
              <strong>QRIS</strong>
            </div>
            <dl className="qris-order-details">
              <div>
                <dt>{t("Status pembayaran")}</dt>
                <dd>
                  <span
                    aria-live="polite"
                    className={`qris-payment-status is-${paymentStatus}`}
                    role="status"
                  >
                    {t(paymentStatusLabel(paymentStatus))}
                  </span>
                </dd>
              </div>
              <div>
                <dt>{t("Status pemesanan")}</dt>
                <dd>
                  <strong>{t(getBookingStatusLabel(bookingStatus))}</strong>
                </dd>
              </div>
              {payment.booking_code && (
                <div>
                  <dt>{t("Kode pemesanan")}</dt>
                  <dd>
                    <strong>{payment.booking_code}</strong>
                  </dd>
                </div>
              )}
              <div>
                <dt>{t("ID pesanan")}</dt>
                <dd>{payment.order_id}</dd>
              </div>
              <div>
                <dt>{t("Lokasi")}</dt>
                <dd>{payment.booking.venue}</dd>
              </div>
              <div>
                <dt>{t("Ruangan")}</dt>
                <dd>{roomLabel(payment.booking.room) || t("Belum tersedia")}</dd>
              </div>
              <div>
                <dt>{t("Tanggal")}</dt>
                <dd>{payment.booking.date}</dd>
              </div>
              <div>
                <dt>{t("Jam bermain")}</dt>
                <dd>{payment.booking.slot} WIB</dd>
              </div>
              <div>
                <dt>{t("Durasi")}</dt>
                <dd>{payment.booking.duration} {t("jam")}</dd>
              </div>
            </dl>
            <div className="qris-total-row">
              <span>{t("Total pembayaran")}</span>
              <strong>{formatPrice(payment.amount)}</strong>
            </div>
            <p className="qris-scan-hint">
              {t("Buka aplikasi pembayaran, pilih Pindai QR, lalu pastikan nama penerima dan nominal cocok sebelum membayar.")}
            </p>
            {(paymentStatus !== "unpaid" || bookingIsCancelled || bookingIsNoShow) && (
              <button className="qris-return-button" onClick={onReturn} type="button">
                {t("Kembali ke pemesanan")}
              </button>
            )}
            {!["cancelled", "completed", "no_show"].includes(bookingStatus) && (
              <button
                className="qris-cancel-button"
                disabled={isCancelling}
                onClick={handleCancelBooking}
                type="button"
              >
                {isCancelling ? t("Membatalkan…") : t("Batalkan pemesanan")}
              </button>
            )}
          </aside>
        </div>
      </main>
      {showSuccessModal && (
        <div
          className={`auth-popup-backdrop qris-success-backdrop${isSuccessModalClosing ? " is-closing" : ""}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSuccessModal();
          }}
        >
          <section
            aria-labelledby="qris-success-title"
            aria-modal="true"
            className="auth-popup auth-popup--login qris-success-dialog"
            role="dialog"
          >
            <header className="auth-popup-header auth-popup-header--login qris-success-header">
              <h1 id="qris-success-title">
                {t("Pembayaran")}
                <br />
                {t("Berhasil!")}
              </h1>
              <img
                alt=""
                aria-hidden="true"
                className="qris-success-art"
                src="/booking-payment-success.png"
              />
            </header>
            <div className="auth-popup-content auth-popup-content--login qris-success-content">
              <div aria-hidden="true" className="qris-success-mark">
                ✓
              </div>
              <p className="qris-success-message">
                {t("Pemesanan kamu berhasil dikonfirmasi. Simpan kode pemesanan ini dan tunjukkan kepada kasir saat lapor hadir.")}
              </p>
              <div className="qris-success-booking-code">
                <span>{t("KODE PEMESANAN")}</span>
                <strong>
                  {payment.booking_code ||
                    payment.booking?.bookingCode ||
                    payment.booking?.booking_code ||
                    t("Lihat di Pemesanan Saya")}
                </strong>
              </div>
              <p className="qris-success-total">
                {t("Total pembayaran")} <strong>{formatPrice(payment.amount)}</strong>
              </p>
              <button className="login-submit" onClick={closeSuccessModal} type="button">
                {t("Selesai")}
              </button>
            </div>
          </section>
        </div>
      )}
      {showCancelledModal && (
        <div
          className="auth-popup-backdrop qris-success-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowCancelledModal(false);
          }}
        >
          <section
            aria-labelledby="qris-cancelled-title"
            aria-modal="true"
            className="auth-popup auth-popup--login qris-success-dialog qris-cancelled-dialog"
            role="dialog"
          >
            <header className="auth-popup-header auth-popup-header--login qris-cancelled-header">
              <h1 id="qris-cancelled-title">{t("Pemesanan dibatalkan.")}</h1>
            </header>
            <div className="auth-popup-content auth-popup-content--login qris-success-content qris-cancelled-content">
              <p>
                {paymentStatus === "paid"
                  ? t("Pembayaran tidak dikembalikan. Slot sudah dilepas.")
                  : t("Slot sudah dilepas.")}
              </p>
              <button className="login-submit" onClick={() => setShowCancelledModal(false)} type="button">
                {t("Mengerti")}
              </button>
              <button className="qris-cancelled-book-again" onClick={onReturn} type="button">
                {t("Cari jadwal lain")}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
function BookingPage() {
  const language = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const ownerId = user?.user_id ?? user?.id;
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { paymentUid } = useParams();
  const navigate = useNavigate();
  const today = getJakartaDate();
  const requestedDate = searchParams.get("date");
  const initialDate =
    requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && requestedDate >= today
      ? requestedDate
      : today;
  const requestedSlot = searchParams.get("slot");
  const requestedPlayers = Number(searchParams.get("players"));
  const requestedDuration = Number(searchParams.get("duration"));
  const requestedLocation = searchParams.get("location") || "";
  const cardVenue = /wijaya/i.test(requestedLocation)
    ? VENUES.find((venue) => venue.id === "wijaya")
    : /kuningan|ritz-carlton/i.test(requestedLocation)
      ? VENUES.find((venue) => venue.id === "ritz-carlton")
      : null;
  const initialVenue =
    cardVenue || VENUES.find((venue) => venue.id === searchParams.get("venue")) || VENUES[0];
  const requestedRoomName = searchParams.get("room");
  const requestedRoomAccess = searchParams.get("access");
  const requestedRoom = requestedRoomName
    ? {
        id: `requested-${requestedRoomName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: requestedRoomName,
        typeLabel: requestedRoomAccess || "",
      }
    : null;
  const requestedRoomImage = searchParams.get("image");
  const accountName = user?.nama || user?.name || user?.full_name || "";
  const accountEmail = user?.email || "";
  const initialPlayers =
    Number.isInteger(requestedPlayers) && requestedPlayers > 0 && requestedPlayers <= 6
      ? requestedPlayers
      : 2;
  const initialDuration =
    Number.isInteger(requestedDuration) && requestedDuration >= 1 && requestedDuration <= 12
      ? requestedDuration
      : 1;
  const [date, setDate] = useState(initialDate);
  const [players, setPlayers] = useState(initialPlayers);
  const [duration, setDuration] = useState(initialDuration);
  // The field holds only the number; the unit is a label beside it, so the text never
  // changes under the cursor when the field gets focus.
  const [durationInput, setDurationInput] = useState(String(initialDuration));
  const selectedVenue = initialVenue;
  const [facilityOfferings, setFacilityOfferings] = useState([]);
  const selectedRoomImage =
    LEGACY_FACILITY_IMAGES[requestedRoomImage] ||
    (requestedRoomImage?.startsWith(`${ASSET_BASE_URL}/`) ||
    facilityOfferings.some((offering) => offering.image_url === requestedRoomImage)
      ? requestedRoomImage
      : DEFAULT_FACILITY_IMAGE);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [savedPayment, setPendingPayment] = useState(() => location.state?.payment ?? readPendingPayment());
  const pendingPayment =
    ownerId &&
    savedPayment?.ownerId === ownerId &&
    savedPayment.booking &&
    savedPayment.payment_uid === paymentUid
      ? savedPayment
      : null;
  const [selection, setSelection] = useState(null);
  const venueOfferings = facilityOfferings.filter((offering) => {
    const matchesOutlet =
      selectedVenue.id === "wijaya"
        ? /wijaya/i.test(offering.outlet_name)
        : /kuningan|ritz-carlton/i.test(offering.outlet_name);
    return matchesOutlet;
  });
  const selectedOffering =
    venueOfferings.find(
      (offering) =>
        (!requestedRoomName || offering.equipment_type_name === requestedRoomName) &&
        (!requestedRoomAccess || offering.room_type_name === requestedRoomAccess),
    ) ||
    (!requestedRoomName && !requestedRoomAccess ? venueOfferings[0] : null) ||
    null;
  const databaseRoom = selectedOffering
    ? {
        id: selectedOffering.offering_uuid,
        name: selectedOffering.equipment_type_name,
        typeLabel: selectedOffering.room_type_name,
      }
    : null;
  const requestedRoomResolved = requestedRoom
    ? { ...requestedRoom, typeLabel: requestedRoom.typeLabel || databaseRoom?.typeLabel || "" }
    : null;
  const activeRoom = selection?.room || requestedRoomResolved || databaseRoom;
  const roomForDetails = selection?.room || activeRoom;
  const equipmentType = roomForDetails?.name || "";
  const hourlyPrice = Number(selectedOffering?.price_per_hour ?? selectedOffering?.prices?.all_day);
  const hasHourlyPrice = Number.isSafeInteger(hourlyPrice) && hourlyPrice > 0;
  const estimatedTotal = duration === "" || !hasHourlyPrice ? null : hourlyPrice * duration;
  const priceDisplay =
    estimatedTotal === null
      ? pricingLoading
        ? "Memuat harga…"
        : "Harga belum tersedia"
      : formatPrice(estimatedTotal);
  const selectedRoomName = roomForDetails?.name || "";
  const selectedRoomType = roomForDetails?.typeLabel || "";
  const [customerName, setCustomerName] = useState(accountName);
  const customerNameEdited = useRef(false);
  const [customerPhone, setCustomerPhone] = useState("");
  const [message, setMessage] = useState(null);
  const [availabilityDialog, setAvailabilityDialog] = useState(null);
  const [checkingSlot, setCheckingSlot] = useState(false);
  const dialogRef = useRef(null);
  const availabilityCheckRef = useRef(0);

  useEffect(() => {
    if (!customerNameEdited.current && !customerName && accountName) setCustomerName(accountName);
  }, [accountName, customerName]);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("booking-body");
    document.title = t("Pemesanan | GOLFZON ID");
    return () => {
      document.body.classList.remove("booking-body");
      document.title = previousTitle;
    };
  }, [language]);

  useEffect(() => {
    let active = true;
    paymentApi
      .get("/app/facility/offerings")
      .then(({ data }) => {
        if (active) setFacilityOfferings(Array.isArray(data.offerings) ? data.offerings : []);
      })
      .catch(() => {
        if (active) setFacilityOfferings([]);
      })
      .finally(() => {
        if (active) setPricingLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authLoading && location.pathname.startsWith("/booking/payment/") && !pendingPayment) {
      if (savedPayment && savedPayment.ownerId !== ownerId)
        window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
      navigate("/booking", { replace: true });
    }
  }, [location.pathname, navigate, pendingPayment, authLoading, savedPayment, ownerId]);

  function isPast(slot, bookingDate = date) {
    return new Date(`${bookingDate}T${slot}:00+07:00`).getTime() <= Date.now();
  }

  async function checkSlotAvailability(room, slot, bookingDate = date) {
    const { data } = await paymentApi.get("/app/booking/availability", {
      params: {
        venue_id: selectedVenue.id,
        room_type_name: room.typeLabel,
        equipment_type_name: room.name,
        play_date: bookingDate,
        start_time: slot,
        duration_hours: duration || 1,
      },
    });
    return data;
  }

  function openFullRoomDialog(room, slot, bookingDate) {
    setAvailabilityDialog({ room, slot, bookingDate, venueId: selectedVenue.id, duration });
  }

  const checkRequestedSlot = useEffectEvent(() => {
    if (!SLOTS.includes(requestedSlot) || !activeRoom?.typeLabel || isPast(requestedSlot, initialDate))
      return;
    return selectSlot(activeRoom, requestedSlot, initialDate);
  });

  useEffect(() => {
    checkRequestedSlot();
    return () => {
      availabilityCheckRef.current += 1;
    };
  }, [activeRoom?.id, activeRoom?.typeLabel, requestedSlot, initialDate, initialVenue]);

  useEffect(() => {
    if (!availabilityDialog) return undefined;
    const dialog = dialogRef.current;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [availabilityDialog]);

  function showMessage(text, type) {
    setMessage({ text, type });
  }

  async function selectSlot(room, slot, bookingDate = date) {
    if (!bookingDate || isPast(slot, bookingDate) || !duration) return;
    if (!endsBeforeClosing(slot, duration, selectedVenue.id)) {
      availabilityCheckRef.current += 1;
      setSelection(null);
      showMessage(
        t`${t(operatingHoursText(selectedVenue.id))} Sesi ${duration} jam mulai ${slot} selesai lewat jam tutup.`,
        "error",
      );
      return;
    }
    const checkId = ++availabilityCheckRef.current;
    setCheckingSlot(true);
    setMessage(null);
    try {
      const result = await checkSlotAvailability(room, slot, bookingDate);
      if (checkId !== availabilityCheckRef.current) return;
      if (!result.available) {
        setSelection(null);
        openFullRoomDialog(room, slot, bookingDate);
        return;
      }
      setAvailabilityDialog(null);
      setSelection({ room, slot, date: bookingDate, venue: selectedVenue, duration });
    } catch {
      if (checkId === availabilityCheckRef.current) {
        setSelection(null);
        showMessage("Ketersediaan slot belum bisa diperiksa. Coba lagi sebentar.", "error");
      }
    } finally {
      if (checkId === availabilityCheckRef.current) setCheckingSlot(false);
    }
  }

  function handleDurationChange(event) {
    availabilityCheckRef.current += 1;
    setCheckingSlot(false);
    const value = event.target.value;
    const numericValue = value.replace(/\s*hours?$/i, "").trim();
    setDurationInput(value);
    if (numericValue === "") {
      setDuration("");
      return;
    }

    const parsedDuration = Number(numericValue);
    setDuration(
      Number.isInteger(parsedDuration) && parsedDuration >= 1 && parsedDuration <= 12 ? parsedDuration : "",
    );
  }

  function focusDurationInput(event) {
    const input = event.currentTarget;
    // Select the number (after the click has placed the caret), so typing a new
    // duration replaces it instead of turning "1" + "2" into 12 hours.
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.select();
    });
  }

  function formatDurationInput() {
    if (duration === "") {
      setDurationInput("");
      return;
    }
    setDurationInput(String(duration));
    if (selection && selection.duration !== duration) {
      void selectSlot(selection.room, selection.slot, selection.date);
    }
  }

  function handleDurationKeyDown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  function handleDateChange(event) {
    availabilityCheckRef.current += 1;
    setCheckingSlot(false);
    setAvailabilityDialog(null);
    setDate(event.target.value);
    setSelection(null);
    setDuration(1);
    setDurationInput("1");
    setMessage(null);
  }

  async function handleBooking(event) {
    event.preventDefault();

    if (checkingSlot || isPaying) return;
    if (pricingLoading) {
      showMessage("Harga pemesanan sedang dimuat. Coba lagi sebentar.", "error");
      return;
    }
    if (estimatedTotal === null) {
      showMessage("Harga untuk pilihan ruangan ini belum tersedia.", "error");
      return;
    }

    if (!selection) {
      showMessage("Pilih ruangan dan slot waktu terlebih dahulu.", "error");
      return;
    }

    if (selection.date < getJakartaDate() || isPast(selection.slot, selection.date)) {
      setSelection(null);
      showMessage("Slot ini sudah lewat. Silakan pilih waktu lain.", "error");
      return;
    }

    if (selection.duration !== duration) {
      await selectSlot(selection.room, selection.slot, selection.date);
      return;
    }

    if (!ownerId) {
      showMessage("Masuk kembali untuk melakukan pemesanan.", "error");
      return;
    }
    if (
      !/^\+?[()\d -]{8,20}$/.test(customerPhone.trim()) ||
      !/^\d{8,15}$/.test(customerPhone.replace(/\D/g, ""))
    ) {
      showMessage("Masukkan nomor WhatsApp yang valid.", "error");
      return;
    }
    const orderId = `GZ-${Date.now()}`;
    const booking = {
      orderId,
      roomId: selection.room.id,
      room: [selection.room.typeLabel, selection.room.name].filter(Boolean).join(" | "),
      venueId: selectedVenue.id,
      venue: selectedVenue.name,
      date: selection.date,
      slot: selection.slot,
      duration,
      players,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      amount: estimatedTotal,
      createdAt: new Date().toISOString(),
    };

    setIsPaying(true);
    setMessage(null);

    try {
      const { data: result } = await paymentApi.post("/app/payment/create-qris-transaction", {
        order_id: orderId,
        gross_amount: estimatedTotal,
        customer_phone: booking.customerPhone,
        booking: {
          venue_id: selectedVenue.id,
          room_name: selection.room.name,
          room_type_name: selection.room.typeLabel,
          equipment_type_name: equipmentType,
          players_count: players,
          play_date: selection.date,
          start_time: selection.slot,
          duration_hours: duration,
        },
      });

      if (!result.qr_image) {
        throw new Error(result.message || "Gagal membuat pembayaran QRIS.");
      }

      const finalAmount = Number(result.gross_amount ?? estimatedTotal);
      const confirmedBooking = { ...booking, amount: finalAmount };
      const payment = {
        ...result,
        ownerId,
        amount: finalAmount,
        booking: confirmedBooking,
        expires_at_client: Date.now() + 30 * 60 * 1000,
      };
      const paymentRoute = `/booking/payment/${encodeURIComponent(payment.payment_uid)}`;
      setPendingPayment(payment);
      try {
        window.sessionStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify(payment));
      } catch {
        navigate(paymentRoute, { state: { payment } });
        setIsPaying(false);
        return;
      }
      navigate(paymentRoute);
      setIsPaying(false);
    } catch (error) {
      if (error.response?.status === 409 && error.response?.data?.code === "SLOT_FULL") {
        setSelection(null);
        openFullRoomDialog(selection.room, selection.slot, selection.date);
        setIsPaying(false);
        return;
      }
      showMessage(getPaymentError(error, "Terjadi kesalahan saat membuat pembayaran QRIS."), "error");
      setIsPaying(false);
    }
  }

  function returnToBooking() {
    window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
    setPendingPayment(null);
    navigate("/booking");
  }

  if (location.pathname.startsWith("/booking/payment/") && pendingPayment) {
    return <QrisPaymentPage onReturn={returnToBooking} payment={pendingPayment} />;
  }
  return (
    <div className="booking-page">
      <NavbarDashboardCustomer />
      <div className="booking-canvas">
        <div className="booking-layout">
          <form className="booking-form-card" id="booking-form" onSubmit={handleBooking}>
            <section aria-labelledby="booking-info-title" className="booking-section">
              <div className="booking-section-title">
                <h2 id="booking-info-title">{t("Data Pemesan")}</h2>
              </div>
              <div className="booking-divider" />
              <div className="booking-fields">
                <label className="booking-field">
                  <span>{t("Nama")}</span>
                  <input
                    autoComplete="name"
                    maxLength="100"
                    onChange={(event) => {
                      customerNameEdited.current = true;
                      setCustomerName(event.target.value);
                    }}
                    placeholder={t("Nama Anda")}
                    required
                    value={customerName}
                  />
                </label>
                <label className="booking-field">
                  <span>Email</span>
                  <input autoComplete="email" readOnly value={accountEmail} />
                </label>
                <label className="booking-field booking-field-wide">
                  <span>{t("Nomor WhatsApp")}</span>
                  <input
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength="20"
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    pattern="[0-9\\x2B\\x28\\x29\\x20\\x2D]{8,20}"
                    placeholder={t("Masukkan nomor WhatsApp aktif")}
                    required
                    type="tel"
                    value={customerPhone}
                  />
                </label>
              </div>
              <p className="booking-helper">
                {t("Nama dan email diambil dari profil. Anda bisa mengubah nama.")}
              </p>
            </section>

            <section aria-labelledby="order-details-title" className="booking-section booking-order-section">
              <div className="booking-section-title">
                <h2 id="order-details-title">{t("Rincian Pemesanan")}</h2>
              </div>
              <div className="booking-fields booking-order-fields">
                <label className="booking-field">
                  <span>{t("Tanggal bermain")}</span>
                  <input
                    aria-label={t("Tanggal bermain")}
                    min={today}
                    onChange={handleDateChange}
                    required
                    type="date"
                    value={date}
                  />
                </label>
                <div className="booking-field booking-field--time">
                  <span id="booking-time-label">
                    {t("Jam mulai")}{" "}
                    <small className="booking-hours-note">{t(operatingHoursText(selectedVenue.id))}</small>
                  </span>
                  <div aria-labelledby="booking-time-label" className="booking-time-options" role="group">
                    {SLOTS.filter((slot) => endsBeforeClosing(slot, 1, selectedVenue.id)).map((slot) => {
                      const past = isPast(slot);
                      const closed = !past && !endsBeforeClosing(slot, duration || 1, selectedVenue.id);
                      const selected = selection?.slot === slot;
                      return (
                        <button
                          aria-label={`${slot} WIB${past ? t(", sudah lewat") : closed ? t(", berakhir setelah jam tutup") : ""}`}
                          aria-pressed={selected}
                          className={`booking-time-option${selected ? " is-selected" : ""}`}
                          key={slot}
                          disabled={past || closed || checkingSlot || !activeRoom}
                          onClick={() => selectSlot(activeRoom, slot)}
                          type="button"
                        >
                          <span>{slot}</span>
                          <small>{past ? t("Sudah lewat") : closed ? t("Ditutup") : "WIB"}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <label className="booking-field">
                  <span>{t("Durasi bermain")}</span>
                  <span className="booking-duration-input">
                    <input
                      aria-describedby="booking-duration-unit"
                      autoComplete="off"
                      inputMode="numeric"
                      onBlur={formatDurationInput}
                      onChange={handleDurationChange}
                      onFocus={focusDurationInput}
                      onKeyDown={handleDurationKeyDown}
                      pattern="(?:[1-9]|1[0-2])"
                      placeholder={t("Masukkan jumlah jam")}
                      required
                      type="text"
                      value={durationInput}
                    />
                    <span aria-hidden="true" className="booking-duration-unit" id="booking-duration-unit">
                      {t("jam")}
                    </span>
                  </span>
                </label>
                <label className="booking-field">
                  <span>{t("Jumlah pemain")}</span>
                  <select onChange={(event) => setPlayers(Number(event.target.value))} value={players}>
                    {[1, 2, 3, 4, 5, 6].map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="booking-policy-block">
                <div className="booking-policy-heading">
                  <div>
                    <h3>{t("3 Aturan Utama Layanan")}</h3>
                  </div>
                </div>
                <ul className="booking-policy-list">
                  <li>
                    <span aria-hidden="true" className="booking-policy-icon">
                      <svg viewBox="0 0 24 24" fill="none">
                        <rect
                          x="3.5"
                          y="5"
                          width="13"
                          height="15.5"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <path
                          d="M7.5 3v4M12.5 3v4M4 9h12.5M7 12.5h2m-2 3h2"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="17.5"
                          cy="16.5"
                          r="4"
                          fill="white"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <path
                          d="M17.5 14.5v2.2l1.4.8"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <div>
                      <h4>{t("Multi-Sesi & Antrean Reservasi FIFO")}</h4>
                      <p>
                        {t("Anda bisa memesan beberapa sesi sekaligus. Pemesanan dilayani sesuai urutan masuk.")}
                      </p>
                    </div>
                  </li>
                  <li>
                    <span aria-hidden="true" className="booking-policy-icon">
                      <svg viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" />
                        <path
                          d="M12 7v5l3.5 2"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M17.8 4.8 20 3.5M6.2 4.8 4 3.5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <div>
                      <h4>{t("Bayar Penuh Lewat QRIS")}</h4>
                      <p>
                        {t("Bayar penuh dalam 30 menit. Jika lewat, pesanan otomatis batal dan jadwal dibuka lagi.")}
                      </p>
                    </div>
                  </li>
                  <li>
                    <span aria-hidden="true" className="booking-policy-icon">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="m12 3 7 3v5.2c0 4.3-2.7 7.3-7 9.8-4.3-2.5-7-5.5-7-9.8V6l7-3Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinejoin="round"
                        />
                        <path
                          d="m8.8 11.8 2.1 2.1 4.5-4.5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <div>
                      <h4>{t("Dana Tidak Dikembalikan")}</h4>
                      <p>
                        {t("Dana pemesanan yang sudah lunas tidak dikembalikan jika Anda tidak hadir.")}
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </section>

            {message && (
              <div className={`booking-message ${message.type}`} role="status" aria-live="polite">
                {t(message.text)}
              </div>
            )}
          </form>

          <aside aria-labelledby="venue-panel-title" className="booking-venue-card">
            <div className="booking-venue-summary">
              <img
                alt={`${roomLabel(selectedRoomType)} ${roomLabel(selectedRoomName)}`.trim()}
                className="booking-venue-photo"
                src={selectedRoomImage}
              />
              <p className="booking-room-kicker">{t("SIMULATOR DALAM RUANGAN")}</p>
              <h2 id="venue-panel-title">
                {roomLabel(selectedRoomType) || (pricingLoading ? t("Memuat ruangan…") : t("Ruangan tidak tersedia"))}
                {selectedRoomName ? ` | ${roomLabel(selectedRoomName)}` : ""}
              </h2>
              <p className="booking-venue-address">{selectedVenue.address}</p>
            </div>
            <section aria-label={t("Rincian harga")} className="booking-notes">
              <div className="booking-price-heading">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <path
                    d="m20.5 13-7.8 7.8a2 2 0 0 1-2.8 0L3 13.9V4h9.9l7.6 7.6a1 1 0 0 1 0 1.4Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <circle cx="8" cy="9" r="1.5" stroke="currentColor" strokeWidth="1.7" />
                </svg>
                <h3>{t("Rincian harga")}</h3>
                <svg aria-hidden="true" className="booking-price-chevron" viewBox="0 0 24 24" fill="none">
                  <path
                    d="m6 14 6-6 6 6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="booking-price-lines">
                <div className="booking-price-row">
                  <span>{t("Harga ruangan")}</span>
                  <strong>{priceDisplay}</strong>
                </div>
                <p className="booking-price-description">
                  (1x) {roomLabel(selectedRoomType) || t("Ruangan")}
                  {selectedRoomName ? ` | ${roomLabel(selectedRoomName)}` : ""} ({duration}{" "}
                  {t("jam)")}
                </p>
                <div className="booking-price-row">
                  <span>{t("Pajak dan biaya")}</span>
                  <strong>{t("Dihitung saat pembayaran")}</strong>
                </div>
              </div>
              <div className="booking-price-total">
                <div>
                  <strong>Total</strong>
                  <span>
                    {t("1 ruangan ·")} {duration} {t("jam")}
                  </span>
                </div>
                <strong>{priceDisplay}</strong>
              </div>
              <button
                className="booking-price-continue"
                disabled={isPaying || checkingSlot || pricingLoading || estimatedTotal === null}
                form="booking-form"
                type="submit"
              >
                {isPaying ? t("Membuat QRIS…") : pricingLoading ? t("Memuat harga…") : t("Lanjut ke QRIS")}
              </button>
              <p className="booking-price-terms">
                {t("Bayar penuh lewat QRIS. Status diperbarui setelah Midtrans mengonfirmasi.")}
              </p>
            </section>
          </aside>
        </div>
      </div>
      {availabilityDialog && (
        <dialog
          ref={dialogRef}
          className="booking-availability-dialog"
          aria-labelledby="booking-availability-title"
          onCancel={() => setAvailabilityDialog(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setAvailabilityDialog(null);
          }}
        >
          <div>
            <header className="booking-availability-header">
              <h2 id="booking-availability-title">{t("Jam sudah dipesan")}</h2>
              <img className="booking-availability-art" src="/login-popup-close.png" alt="" />
              <button
                type="button"
                className="booking-availability-close"
                aria-label={t("Tutup")}
                onClick={() => setAvailabilityDialog(null)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </header>
            <div className="booking-availability-content">
              <p>
                {roomLabel(availabilityDialog.room.typeLabel)} · {roomLabel(availabilityDialog.room.name)}
                <br />
                {t("Slot")} <strong>{availabilityDialog.slot} WIB</strong> {t("sudah penuh.")}
              </p>
              <SlotRecommendation
                key={JSON.stringify(availabilityDialog)}
                request={availabilityDialog}
                onChoose={(slot) => {
                  setAvailabilityDialog(null);
                  return selectSlot(availabilityDialog.room, slot, availabilityDialog.bookingDate);
                }}
              />
              <div className="booking-availability-actions">
                <button
                  className="booking-availability-other"
                  onClick={() => setAvailabilityDialog(null)}
                  type="button"
                >
                  {t("Pilih jam lain")}
                </button>
                <button
                  className="booking-availability-other"
                  onClick={() => navigate("/our-facility")}
                  type="button"
                >
                  {t("Ganti ruangan")}
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}

export default BookingPage;

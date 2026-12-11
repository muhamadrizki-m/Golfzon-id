import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import NavbarDashboardCustomer from "../../components/customer/navbar/NavbarDashboardCustomer";
import "./Booking.css";

const STORAGE_KEY = "goldzon-demo-bookings-v1";
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const MIDTRANS_CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY;
const SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

// Sample data for the UI prototype. Replace it with the room and price list
// approved by Golfzon before connecting this page to customers.
const ROOMS = [
  {
    id: "room-premium",
    name: "Premium Room",
    typeLabel: "Private Room",
    capacityLabel: "Maksimal 4 orang",
    amenities: ["Golf Simulator", "AC", "Private Lounge"],
    hourlyRate: 150000,
  },
];

const VENUES = [
  {
    id: "wijaya",
    name: "Golfzon Wijaya",
    location: "Melawai · Kebayoran Baru",
    hours: "Every day 6:00 AM–11:00 PM",
  },
  {
    id: "ritz-carlton",
    name: "Golfzon Ritz-Carlton",
    location: "Mega Kuningan · South Jakarta",
    hours: "Every day 6:00 AM–11:00 PM",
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

function readBookings() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function isUnsuccessfulBooking(booking) {
  const status = String(booking.paymentStatus || "").toLowerCase();
  return status.includes("fail") || status.includes("cancel") || status.includes("expir");
}

function saveBookingStatus(booking, paymentStatus) {
  const currentBookings = readBookings();
  const existingIndex = currentBookings.findIndex(
    (item) => item.orderId === booking.orderId,
  );
  const existingBooking = currentBookings[existingIndex];

  // A late close callback must not replace a confirmed payment.
  if (existingBooking?.paymentStatus === "paid" && paymentStatus !== "paid") {
    return currentBookings;
  }

  const updatedBooking = { ...existingBooking, ...booking, paymentStatus };
  const nextBookings = [...currentBookings];

  if (existingIndex === -1) {
    nextBookings.push(updatedBooking);
  } else {
    nextBookings[existingIndex] = updatedBooking;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextBookings));
  return nextBookings;
}

function formatPrice(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function BookingPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const today = getJakartaDate();
  const requestedDate = searchParams.get("date");
  const initialDate = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && requestedDate >= today
    ? requestedDate
    : today;
  const requestedSlot = searchParams.get("slot");
  const requestedPlayers = Number(searchParams.get("players"));
  const initialVenue = VENUES.find((venue) => venue.id === searchParams.get("venue")) || VENUES[0];
  const accountName = user?.nama || user?.name || user?.full_name || "";
  const accountEmail = user?.email || "";
  const initialPlayers = Number.isInteger(requestedPlayers) && requestedPlayers > 0
    ? requestedPlayers
    : 2;
  const [date, setDate] = useState(initialDate);
  const [players, setPlayers] = useState(initialPlayers);
  const [equipmentType, setEquipmentType] = useState("Vision");
  const [duration, setDuration] = useState(1);
  const selectedVenue = initialVenue;
  const [bookings, setBookings] = useState(readBookings);
  const [isPaying, setIsPaying] = useState(false);
  const [selection, setSelection] = useState(() => {
    if (!SLOTS.includes(requestedSlot)) return null;
    if (new Date(`${initialDate}T${requestedSlot}:00+07:00`).getTime() <= Date.now()) return null;
    const exists = readBookings().some(
      (booking) => !isUnsuccessfulBooking(booking)
        && booking.roomId === ROOMS[0].id
        && booking.date === initialDate
        && booking.slot === requestedSlot
        && (booking.venueId || VENUES[0].id) === initialVenue.id,
    );
    return exists ? null : { room: ROOMS[0], slot: requestedSlot, date: initialDate, venue: initialVenue };
  });
  const estimatedTotal = ROOMS[0].hourlyRate * duration;
  const [customerName, setCustomerName] = useState(accountName);
  const [customerPhone, setCustomerPhone] = useState("");
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!customerName && accountName) setCustomerName(accountName);
  }, [accountName, customerName]);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("booking-body");
    document.title = "Booking | GOLFZON ID";
    return () => {
      document.body.classList.remove("booking-body");
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    setBookings(readBookings());
  }, []);

  useEffect(() => {
    if (!MIDTRANS_CLIENT_KEY || document.getElementById("midtrans-snap-script")) return;

    const script = document.createElement("script");
    script.id = "midtrans-snap-script";
    script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
    script.async = true;
    document.body.appendChild(script);

    return () => {
      // Keep the script loaded when navigating between pages in the SPA.
    };
  }, []);

  useEffect(() => {
    function onStorage(event) {
      if (event.key === STORAGE_KEY) setBookings(readBookings());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const requestedRoomName = searchParams.get("room");
  const requestedRoomAccess = searchParams.get("access");
  const requestedLocation = searchParams.get("location");
  const visibleRooms = requestedRoomName
    ? ROOMS.map((room) => ({
        ...room,
        id: `${room.id}-${requestedRoomName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: requestedRoomName,
        typeLabel: requestedRoomAccess || room.typeLabel,
        amenities: requestedLocation
          ? [...room.amenities, requestedLocation]
          : room.amenities,
      }))
    : ROOMS;

  function isBooked(
    roomId,
    slot,
    bookingDate = date,
    currentBookings = bookings,
    venueId = selectedVenue.id,
  ) {
    return currentBookings.some(
      (booking) =>
        !isUnsuccessfulBooking(booking) &&
        booking.roomId === roomId &&
        booking.date === bookingDate &&
        booking.slot === slot &&
        (booking.venueId || VENUES[0].id) === venueId,
    );
  }

  function isPast(slot, bookingDate = date) {
    return new Date(`${bookingDate}T${slot}:00+07:00`).getTime() <= Date.now();
  }

  function showMessage(text, type) {
    setMessage({ text, type });
  }

  function selectSlot(room, slot) {
    if (isBooked(room.id, slot) || isPast(slot)) return;
    setSelection({ room, slot, date, venue: selectedVenue });
    setMessage(null);
  }

  function handleTimeChange(event) {
    const slot = event.target.value;
    if (!slot) {
      setSelection(null);
      setMessage(null);
      return;
    }
    selectSlot(ROOMS[0], slot);
  }

  function handleDurationChange(event) {
    setDuration(Number(event.target.value));
  }

  function handleDateChange(event) {
    setDate(event.target.value);
    setSelection(null);
    setMessage(null);
  }

  async function handleBooking(event) {
    event.preventDefault();

    if (!selection) {
      showMessage("Pilih ruangan dan slot waktu terlebih dahulu.", "error");
      return;
    }

    if (!MIDTRANS_CLIENT_KEY) {
      showMessage("Client Key Midtrans belum diatur di file .env frontend.", "error");
      return;
    }

    if (!window.snap) {
      showMessage("Midtrans Snap sedang dimuat. Coba lagi beberapa detik.", "error");
      return;
    }

    if (
      selection.date < getJakartaDate() ||
      isPast(selection.slot, selection.date)
    ) {
      setSelection(null);
      showMessage("Slot ini sudah lewat. Silakan pilih waktu lain.", "error");
      return;
    }

    const latestBookings = readBookings();
    if (
      isBooked(selection.room.id, selection.slot, selection.date, latestBookings)
    ) {
      setBookings(latestBookings);
      setSelection(null);
      showMessage("Slot ini baru saja dipesan. Silakan pilih waktu lain.", "error");
      return;
    }

    const orderId = `GZ-${Date.now()}`;
    const booking = {
      orderId,
      roomId: selection.room.id,
      room: selection.room.name,
      venueId: selectedVenue.id,
      venue: selectedVenue.name,
      date: selection.date,
      slot: selection.slot,
      players,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      amount: selection.room.hourlyRate,
      createdAt: new Date().toISOString(),
    };

    setIsPaying(true);
    setMessage(null);

    try {
      const response = await fetch(`${API_URL}/app/payment/create-transaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          gross_amount: selection.room.hourlyRate,
          customer_details: {
            first_name: booking.customerName,
            phone: booking.customerPhone,
          },
          item_details: [
            {
              id: selection.room.id,
              price: selection.room.hourlyRate,
              quantity: 1,
              name: `${selection.room.name} - ${selection.date} ${selection.slot}`,
            },
          ],
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.token) {
        throw new Error(result.message || result.error || "Gagal membuat transaksi Midtrans.");
      }

      window.snap.pay(result.token, {
        onSuccess: () => {
          try {
            setBookings(saveBookingStatus(booking, "paid"));
            setSelection(null);
            setCustomerName("");
            setCustomerPhone("");
            showMessage("Pembayaran berhasil. Booking demo tersimpan di browser ini.", "success");
          } catch {
            showMessage("Pembayaran berhasil, tetapi booking demo gagal disimpan di browser.", "error");
          }
          setIsPaying(false);
        },
        onPending: () => {
          setBookings(saveBookingStatus(booking, "pending"));
          showMessage("Pembayaran masih menunggu. Selesaikan pembayaran sesuai instruksi Midtrans.", "success");
          setIsPaying(false);
        },
        onError: () => {
          setBookings(saveBookingStatus(booking, "failed"));
          showMessage("Pembayaran gagal diproses. Silakan coba lagi.", "error");
          setIsPaying(false);
        },
        onClose: () => {
          setBookings(saveBookingStatus(booking, "pending"));
          showMessage("Popup pembayaran ditutup. Booking belum dikonfirmasi.", "error");
          setIsPaying(false);
        },
      });
    } catch (error) {
      showMessage(error.message || "Terjadi kesalahan saat menghubungi server pembayaran.", "error");
      setIsPaying(false);
    }
  }

  return (
    <div className="booking-page">
      <NavbarDashboardCustomer />
      <div className="booking-canvas">
        <div className="booking-layout">
          <form className="booking-form-card" id="booking-form" onSubmit={handleBooking}>
            <section aria-labelledby="booking-info-title" className="booking-section">
              <div className="booking-section-title">
                <h2 id="booking-info-title">Booking Information</h2>
              </div>
              <div className="booking-divider" />
              <div className="booking-fields">
                <label className="booking-field">
                  <span>Username</span>
                  <input
                    autoComplete="name"
                    maxLength="100"
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Your name"
                    required
                    value={customerName}
                  />
                </label>
                <label className="booking-field">
                  <span>Email</span>
                  <input autoComplete="email" readOnly value={accountEmail} />
                </label>
                <label className="booking-field booking-field-wide">
                  <span>Whatsapp Number</span>
                  <input
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength="20"
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    pattern="[0-9\\x2B\\x28\\x29\\x20\\x2D]{8,20}"
                    placeholder="Enter your active WhatsApp number"
                    required
                    type="tel"
                    value={customerPhone}
                  />
                </label>
              </div>
              <p className="booking-helper">
                Your username and email are filled from your profile. Please check them before continuing.
              </p>
            </section>

            <section aria-labelledby="order-details-title" className="booking-section booking-order-section">
              <div className="booking-section-title">
                <h2 id="order-details-title">Order Details</h2>
              </div>
              <div className="booking-fields booking-order-fields">
                <label className="booking-field">
                  <span>Play Date</span>
                  <input
                    aria-label="Play date"
                    min={today}
                    onChange={handleDateChange}
                    required
                    type="date"
                    value={date}
                  />
                </label>
                <label className="booking-field">
                  <span>Start time</span>
                  <select onChange={handleTimeChange} required value={selection?.slot || ""}>
                    <option value="">Pick a time</option>
                    {SLOTS.map((slot) => {
                      const booked = isBooked(ROOMS[0].id, slot);
                      const past = !booked && isPast(slot);
                      return (
                        <option disabled={booked || past} key={slot} value={slot}>
                          {slot}{booked ? " · Booked" : past ? " · Passed" : " WIB"}
                        </option>
                      );
                    })}
                  </select>
                </label>
                <label className="booking-field">
                  <span>Game Duration</span>
                  <select onChange={handleDurationChange} value={duration}>
                    {[1, 2, 3].map((hours) => (
                      <option key={hours} value={hours}>{hours} {hours === 1 ? "hour" : "hours"}</option>
                    ))}
                  </select>
                </label>
                <label className="booking-field">
                  <span>Players</span>
                  <select onChange={(event) => setPlayers(Number(event.target.value))} value={players}>
                    {[1, 2, 3, 4].map((count) => (
                      <option key={count} value={count}>{count}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="booking-equipment">
                <span className="booking-equipment-label">Equipment type</span>
                <div aria-label="Equipment type" className="booking-equipment-options" role="group">
                  {["Vision Standar", "Two Vision", "GDR Plus"].map((type) => (
                    <button
                      aria-pressed={equipmentType === type}
                      className={`booking-equipment-option${equipmentType === type ? " is-selected" : ""}`}
                      key={type}
                      onClick={() => setEquipmentType(type)}
                      type="button"
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="booking-policy-block">
                <div className="booking-policy-heading">
                  <div>
                    <h3>3 Aturan Utama Layanan</h3>
                  </div>
                </div>
                <ul className="booking-policy-list">
                  <li>
                    <span aria-hidden="true" className="booking-policy-icon">
                      <svg viewBox="0 0 24 24" fill="none">
                        <rect x="3.5" y="5" width="13" height="15.5" rx="2" stroke="currentColor" strokeWidth="1.7" />
                        <path d="M7.5 3v4M12.5 3v4M4 9h12.5M7 12.5h2m-2 3h2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                        <circle cx="17.5" cy="16.5" r="4" fill="white" stroke="currentColor" strokeWidth="1.7" />
                        <path d="M17.5 14.5v2.2l1.4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </span>
                    <div>
                      <h4>Multi-Sesi &amp; Antrean Reservasi FIFO</h4>
                      <p>Pelanggan dapat memesan beberapa sesi jam bermain sekaligus (misal 11:00-12:00 &amp; 12:00-13:00) dengan urutan prioritas First-In, First-Out.</p>
                    </div>
                  </li>
                  <li>
                    <span aria-hidden="true" className="booking-policy-icon">
                      <svg viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" />
                        <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M17.8 4.8 20 3.5M6.2 4.8 4 3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                      </svg>
                    </span>
                    <div>
                      <h4>Full Payment QRIS &amp; Timer 30 Menit</h4>
                      <p>Wajib pelunasan penuh di awal tanpa DP. Melewati 30 menit, pesanan otomatis gugur (auto-cancel) dan slot dialihkan ke antrean berikutnya.</p>
                    </div>
                  </li>
                  <li>
                    <span aria-hidden="true" className="booking-policy-icon">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path d="m12 3 7 3v5.2c0 4.3-2.7 7.3-7 9.8-4.3-2.5-7-5.5-7-9.8V6l7-3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                        <path d="m8.8 11.8 2.1 2.1 4.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div>
                      <h4>Kebijakan Dana Hangus (Non-Refundable)</h4>
                      <p>Reservasi yang sudah dilunasi bersifat final dan tidak dapat diuangkan kembali apabila pemesan batal hadir (no-show).</p>
                    </div>
                  </li>
                </ul>
              </div>
            </section>

            {message && (
              <div className={`booking-message ${message.type}`} role="status" aria-live="polite">
                {message.text}
              </div>
            )}
          </form>

          <aside aria-labelledby="venue-panel-title" className="booking-venue-card">
            <h2 id="venue-panel-title">Selected venue</h2>
            <img
              alt="Golf simulator lounge at a Golfzon venue"
              className="booking-venue-photo"
              src="/golfzon-lounge.webp"
            />
            <div aria-label={`Selected venue: ${selectedVenue.name}`} className="booking-venue-list" role="group">
              <div className="booking-venue-option is-selected">
                <span aria-hidden="true" className="booking-venue-pin">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                </span>
                <span className="booking-venue-copy">
                  <strong>{selectedVenue.name}</strong>
                  <small>{selectedVenue.location}</small>
                  <small className="booking-venue-hours">{selectedVenue.hours}</small>
                </span>
                <span aria-hidden="true" className="booking-venue-check">
                  <svg viewBox="0 0 16 16" fill="none">
                    <path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
            </div>
            </div>
            <section aria-label="Price details" className="booking-notes">
              <div className="booking-price-heading">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <path d="m20.5 13-7.8 7.8a2 2 0 0 1-2.8 0L3 13.9V4h9.9l7.6 7.6a1 1 0 0 1 0 1.4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                  <circle cx="8" cy="9" r="1.5" stroke="currentColor" strokeWidth="1.7" />
                </svg>
                <h3>Price details</h3>
                <svg aria-hidden="true" className="booking-price-chevron" viewBox="0 0 24 24" fill="none">
                  <path d="m6 14 6-6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="booking-price-lines">
                <div className="booking-price-row">
                  <span>Room Price</span>
                  <strong>{formatPrice(estimatedTotal)}</strong>
                </div>
                <p className="booking-price-description">
                  (1x) {ROOMS[0].name} ({duration} {duration === 1 ? "hour" : "hours"})
                </p>
                <div className="booking-price-row">
                  <span>Taxes and Fees</span>
                  <strong>Calculated at payment</strong>
                </div>
              </div>
              <div className="booking-price-total">
                <div>
                  <strong>Total</strong>
                  <span>1 room, {duration} {duration === 1 ? "hour" : "hours"}</span>
                </div>
                <strong>{formatPrice(estimatedTotal)}</strong>
              </div>
              <button className="booking-price-continue" disabled={isPaying} form="booking-form" type="submit">
                {isPaying ? "Processing payment..." : "Continue"}
              </button>
              <p className="booking-price-terms">
                By continuing to payment, you agree to Golfzon's booking terms and cancellation policy.
              </p>
            </section>
          </aside>
        </div>

      </div>
    </div>
  );
}

export default BookingPage;


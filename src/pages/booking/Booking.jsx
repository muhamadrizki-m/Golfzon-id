import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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

function formatDate(value) {
  if (!value) return "Pilih tanggal bermain";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00+07:00`));
}

function formatPrice(value) {
  if (value == null) return "[Tarif dari price list]";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function BookingPage() {
  const [searchParams] = useSearchParams();
  const today = getJakartaDate();
  const requestedDate = searchParams.get("date");
  const initialDate = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && requestedDate >= today
    ? requestedDate
    : today;
  const requestedSlot = searchParams.get("slot");
  const requestedPlayers = Number(searchParams.get("players"));
  const initialPlayers = Number.isInteger(requestedPlayers) && requestedPlayers > 0
    ? requestedPlayers
    : 2;
  const [date, setDate] = useState(initialDate);
  const [players, setPlayers] = useState(initialPlayers);
  const [bookings, setBookings] = useState(readBookings);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [selection, setSelection] = useState(() => {
    if (!SLOTS.includes(requestedSlot)) return null;
    if (new Date(`${initialDate}T${requestedSlot}:00+07:00`).getTime() <= Date.now()) return null;
    const exists = readBookings().some(
      (booking) => booking.roomId === ROOMS[0].id && booking.date === initialDate && booking.slot === requestedSlot,
    );
    return exists ? null : { room: ROOMS[0], slot: requestedSlot, date: initialDate };
  });
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("booking-body");
    document.title = "Pilih sesi bermain | GOLFZON ID";
    return () => {
      document.body.classList.remove("booking-body");
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    setBookings(readBookings());
    setIsLoading(false);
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
  ) {
    return currentBookings.some(
      (booking) =>
        booking.roomId === roomId &&
        booking.date === bookingDate &&
        booking.slot === slot,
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
    setSelection({ room, slot, date });
    setMessage(null);
  }

  function handleDateChange(event) {
    setDate(event.target.value);
    setSelection(null);
    setMessage(null);
  }

  function refreshAvailability() {
    setBookings(readBookings());
    setMessage({
      text: "Ketersediaan jadwal demo dimuat ulang.",
      type: "success",
    });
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
            const currentBookings = readBookings();
            if (!currentBookings.some((item) => item.orderId === orderId)) {
              const nextBookings = [...currentBookings, { ...booking, paymentStatus: "paid" }];
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextBookings));
              setBookings(nextBookings);
            }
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
          showMessage("Pembayaran masih menunggu. Selesaikan pembayaran sesuai instruksi Midtrans.", "success");
          setIsPaying(false);
        },
        onError: () => {
          showMessage("Pembayaran gagal diproses. Silakan coba lagi.", "error");
          setIsPaying(false);
        },
        onClose: () => {
          showMessage("Popup pembayaran ditutup. Booking belum dikonfirmasi.", "error");
          setIsPaying(false);
        },
      });
    } catch (error) {
      showMessage(error.message || "Terjadi kesalahan saat menghubungi server pembayaran.", "error");
      setIsPaying(false);
    }
  }

  function renderSlot(room, slot) {
    const booked = isBooked(room.id, slot);
    const past = !booked && isPast(slot);
    const status = booked ? "Terpesan" : past ? "Lewat" : "Tersedia";
    const selected = selection?.room.id === room.id && selection?.slot === slot;
    const className = [
      "booking-slot",
      booked && "is-booked",
      past && "is-past",
      selected && "is-selected",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <button
        aria-label={`${slot} WIB, ${status.toLowerCase()}`}
        aria-pressed={selected}
        className={className}
        data-slot={slot}
        disabled={booked || past}
        key={`${room.id}-${slot}`}
        onClick={() => selectSlot(room, slot)}
        type="button"
      >
        {slot}
        <span className="booking-slot-state">{status}</span>
      </button>
    );
  }

  return (
    <div className="booking-page">
      <main className="booking-main">
        <nav aria-label="Breadcrumb" className="booking-breadcrumb">
          <Link to="/dashboard">Dashboard</Link>
          <span aria-hidden="true">›</span>
          <a href="#pilih-jadwal">Booking</a>
          <span aria-hidden="true">›</span>
          <strong>Pilih jadwal</strong>
        </nav>
        <div className="booking-title-row">
          <div>
            <h1 id="booking-title">Pilih sesi bermain</h1>
            <p className="booking-title-copy">
              Tentukan tanggal dan jam, lalu lengkapi data pemesan.
            </p>
          </div>
          <span className="booking-demo-label">DATA DEMO</span>
        </div>

        <div className="booking-checkout-grid">
          <div className="booking-main-column">
            <article className="booking-room-summary">
              <div
                className="booking-summary-photo"
                aria-label="Placeholder foto ruangan"
                role="img"
              >
                <span>[Foto resmi ruangan]</span>
              </div>
              <div className="booking-summary-details">
                <div className="booking-summary-heading">
                  <div>
                    <p className="booking-summary-kicker">GOLFZON JAKARTA</p>
                    <h2>
                      {selection ? selection.room.name : "[Nama ruangan]"}
                    </h2>
                  </div>
                  <a href="#pilih-jadwal">Ubah jadwal</a>
                </div>
                <p className="booking-summary-address">
                  {selection ? selection.room.typeLabel : "[Tipe ruangan]"}
                </p>
                <div className="booking-session-meta">
                  <div>
                    <span>Tanggal</span>
                    <strong>
                      {selection
                        ? formatDate(selection.date)
                        : formatDate(date)}
                    </strong>
                  </div>
                  <div>
                    <span>Jam bermain</span>
                    <strong>
                      {selection ? `${selection.slot} WIB` : "Pilih slot"}
                    </strong>
                  </div>
                  <div>
                    <span>Jumlah orang</span>
                    <strong>{players} orang</strong>
                  </div>
                  <div>
                    <span>Outlet</span>
                    <strong>Jakarta</strong>
                  </div>
                  <div>
                    <span>Kapasitas</span>
                    <strong>
                      {selection ? selection.room.capacityLabel : "[Kapasitas]"}
                    </strong>
                  </div>
                </div>
                <div className="booking-summary-amenities">
                  {(selection?.room.amenities || ROOMS[0].amenities).map(
                    (amenity) => (
                      <span key={amenity}>{amenity}</span>
                    ),
                  )}
                </div>
              </div>
            </article>

            <section
              aria-labelledby="schedule-title"
              className="booking-panel"
              id="pilih-jadwal"
            >
              <div className="booking-panel-heading">
                <div>
                  <p className="booking-kicker">SESI BERMAIN</p>
                  <h2 id="schedule-title">Pilih tanggal dan jam</h2>
                </div>
                <div
                  aria-label="Keterangan status slot"
                  className="booking-legend"
                >
                  <span>
                    <i className="legend-dot available" />
                    Tersedia
                  </span>
                  <span>
                    <i className="legend-dot booked" />
                    Terpesan
                  </span>
                  <span>
                    <i className="legend-dot past" />
                    Lewat
                  </span>
                </div>
              </div>
              <div className="booking-filters">
                <div className="booking-static-field">
                  <span className="booking-field-label">OUTLET</span>
                  <strong>Jakarta</strong>
                </div>
                <label className="booking-field">
                  <span className="booking-field-label">TANGGAL BERMAIN</span>
                  <input
                    aria-label="Tanggal bermain"
                    min={today}
                    onChange={handleDateChange}
                    type="date"
                    value={date}
                  />
                </label>
                <button
                  className="booking-search-button"
                  onClick={refreshAvailability}
                  type="button"
                >
                  Muat ulang jadwal
                </button>
              </div>
              <p className="booking-schedule-note">
                Jadwal di bawah adalah placeholder. Ketersediaan sebenarnya
                perlu dimuat dari API Golfzon.
              </p>
              {isLoading ? (
                <div className="booking-empty" role="status">
                  Memuat jadwal demo...
                </div>
              ) : visibleRooms.length ? (
                <div className="booking-room-list">
                  {visibleRooms.map((room) => (
                    <article
                      aria-labelledby={`room-${room.id}`}
                      className="booking-room-option"
                      key={room.id}
                    >
                      <div className="booking-room-option-head">
                        <div>
                          <h3 id={`room-${room.id}`}>{room.name}</h3>
                          <p>
                            {room.typeLabel} · {room.capacityLabel}
                          </p>
                        </div>
                        <strong>
                          {formatPrice(room.hourlyRate)}
                          <small>per jam</small>
                        </strong>
                      </div>
                      <div className="booking-room-option-amenities">
                        {room.amenities.map((amenity) => (
                          <span key={amenity}>{amenity}</span>
                        ))}
                      </div>
                      <div className="booking-slots-heading">
                        <strong>Pilih jam mulai</strong>
                        <small>Durasi mengikuti kebijakan outlet</small>
                      </div>
                      <div
                        aria-label={`Slot demo ${room.name}`}
                        className="booking-slot-grid"
                      >
                        {SLOTS.map((slot) => renderSlot(room, slot))}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="booking-empty" role="status">
                  Data ruangan belum tersedia. Tambahkan data ruangan yang
                  disetujui outlet.
                </div>
              )}
            </section>

            <section
              aria-labelledby="customer-title"
              className="booking-panel booking-customer-panel"
              id="data-pemesan"
            >
              <button
                aria-controls="customer-fields"
                aria-expanded={detailsOpen}
                className="booking-accordion-trigger"
                onClick={() => setDetailsOpen((open) => !open)}
                type="button"
              >
                <span>
                  <span className="booking-step">1</span>
                  <span>
                    <strong id="customer-title">Data pemesan</strong>
                    <small>Lengkapi informasi untuk konfirmasi reservasi</small>
                  </span>
                </span>
                <span aria-hidden="true" className="booking-chevron">
                  {detailsOpen ? "⌃" : "⌄"}
                </span>
              </button>
              <form
                className="booking-customer-form"
                hidden={!detailsOpen}
                id="customer-fields"
                onSubmit={handleBooking}
              >
                <div className="booking-input-grid">
                  <label className="booking-field">
                    <span className="booking-field-label">
                      NAMA LENGKAP <em>*</em>
                    </span>
                    <input
                      autoComplete="name"
                      maxLength="100"
                      onChange={(event) => setCustomerName(event.target.value)}
                      placeholder="Nama lengkap"
                      required
                      value={customerName}
                    />
                  </label>
                  <label className="booking-field">
                    <span className="booking-field-label">
                      NOMOR KONTAK <em>*</em>
                    </span>
                    <input
                      autoComplete="tel"
                      inputMode="tel"
                      maxLength="20"
                      onChange={(event) => setCustomerPhone(event.target.value)}
                      pattern="[0-9\\x2B\\x28\\x29\\x20\\x2D]{8,20}"
                      placeholder="Nomor kontak"
                      required
                      type="tel"
                      value={customerPhone}
                    />
                  </label>
                </div>
                {message && (
                  <div
                    className={`booking-message ${message.type}`}
                    role="status"
                    aria-live="polite"
                  >
                    {message.text}
                  </div>
                )}
                <div className="booking-form-actions">
                  <p>
                    Pembayaran diproses dengan Midtrans. Slot demo tersimpan setelah
                    pembayaran berhasil.
                  </p>
                  <button
                    className="booking-confirm-button"
                    disabled={!selection || isPaying}
                    type="submit"
                  >
                    {isPaying ? "Memproses pembayaran..." : "Lanjutkan & bayar"}{" "}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
            </section>
          </div>

          <aside
            aria-label="Ringkasan bantuan dan harga"
            className="booking-sidebar"
          >
            <section className="booking-help-card" id="bantuan">
              <p className="booking-kicker">SEBELUM KONFIRMASI</p>
              <h2>Periksa sesi bermain</h2>
              <p>
                Pastikan tanggal, jam, dan tipe ruangan sudah sesuai. Slot baru
                dianggap terpesan setelah booking berhasil.
              </p>
            </section>
            <section className="booking-price-card">
              <h2>Ringkasan harga</h2>
              <div className="booking-price-lines">
                <div>
                  <span>
                    {selection ? selection.room.name : "[Nama ruangan]"}
                  </span>
                  <strong>
                    {selection
                      ? formatPrice(selection.room.hourlyRate)
                      : "[Tarif price list]"}
                  </strong>
                </div>
                <div>
                  <span>Outlet</span>
                  <strong>Jakarta</strong>
                </div>
                <div className="booking-total-line">
                  <span>Total</span>
                  <strong>
                    {selection
                      ? formatPrice(selection.room.hourlyRate)
                      : "[Total booking]"}
                  </strong>
                </div>
              </div>
              <p className="booking-price-note">
                {selection
                  ? "Tarif demo untuk satu sesi. Pembayaran diproses melalui Midtrans."
                  : "Pilih jadwal untuk melihat ringkasan sesi."}
              </p>
            </section>
            <div className="booking-side-note">
              <span aria-hidden="true">i</span>
              <p>
                Tarif dan data ruangan masih berupa data demo. Ketersediaan slot
                produksi perlu dikelola melalui backend.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="booking-footer">
        Prototipe UI/UX · Jadwal ditampilkan dalam WIB · Harga demo, bukan price
        list resmi
      </footer>
    </div>
  );
}

export default BookingPage;

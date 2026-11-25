import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CustomerDatePicker from "../../../components/customer/date-picker/CustomerDatePicker.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import "./DashboardCustomer.css";

const STORAGE_KEY = "goldzon-demo-bookings-v1";
const CATEGORIES = ["Semua fasilitas", "Simulator indoor"];

const LISTINGS = [
  {
    id: "simulator-jakarta",
    category: "VIP Room",
    outlet: "GOLFZON Jakarta",
    title: "Sesi simulator GOLFZON",
    description: "Pilih tanggal dan jam bermain yang tersedia.",
    duration: "Sesuai kebijakan outlet",
    price: "Belum tersedia",
    capacity: "Belum tersedia",
    image: "/golfzon-lounge.webp",
  },
];

function readBookings() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function bookingTimestamp(booking) {
  return new Date(`${booking.date}T${booking.slot}:00+07:00`).getTime();
}

function formatDate(value, options) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    ...options,
  }).format(new Date(`${value}T12:00:00+07:00`));
}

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

export default function DashboardCustomer() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(readBookings);
  const [category, setCategory] = useState("Semua fasilitas");
  const [facility, setFacility] = useState("Simulator indoor");
  const [playDate, setPlayDate] = useState(getJakartaDate);
  const [players, setPlayers] = useState("2");
  const [playTime, setPlayTime] = useState("09:00");

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("customer-dashboard-body");
    document.title = "GOLFZON ID | Halaman Utama";
    const refresh = () => setBookings(readBookings());
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);

    return () => {
      document.body.classList.remove("customer-dashboard-body");
      document.title = previousTitle;
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const visibleListings = LISTINGS.filter(
    (listing) =>
      category === "Semua fasilitas" || listing.category === category,
  );
  const upcoming = bookings
    .filter((booking) => booking.date && booking.slot)
    .filter((booking) => bookingTimestamp(booking) > Date.now())
    .sort((a, b) => bookingTimestamp(a) - bookingTimestamp(b));

  return (
    <div className="customer-dashboard">
      <NavbarDashboardCustomer />
      <main className="customer-dashboard-main">
        <section
          aria-label="Fasilitas simulator indoor GOLFZON"
          className="customer-dashboard-hero"
        >
          <img
            alt="Area simulator indoor GOLFZON dengan beberapa bay dan layar golf"
            className="customer-dashboard-hero-image"
            fetchPriority="high"
            height="1350"
            src="/golfzon-lounge.webp"
            width="2400"
          />
          <div className="customer-dashboard-hero-copy">
            <h1>
              Waktu bermain,
              <br />
              dengan cara Anda.
            </h1>
          </div>
        </section>

        <section
          aria-labelledby="marketplace-title"
          className="customer-marketplace"
        >
          <div className="customer-marketplace-inner">
            <form
              className="customer-marketplace-search"
              onSubmit={(event) => {
                event.preventDefault();
                const query = new URLSearchParams({
                  date: playDate,
                  slot: playTime,
                  players,
                  facility,
                });
                navigate(`/booking?${query.toString()}`);
              }}
              role="search"
            >
              <label
                className="customer-search-field customer-search-field--facility"
                htmlFor="facility-type"
              >
                <span>Tipe fasilitas</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx="12"
                    cy="9"
                    r="2.4"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
                <select
                  id="facility-type"
                  onChange={(event) => setFacility(event.target.value)}
                  value={facility}
                >
                  <option value="Open bay ( GDR )">Open bay ( GDR )</option>
                  <option value="Round">Round</option>
                  <option value="VIP">VIP</option>
                </select>
              </label>
              <CustomerDatePicker
                minDate={getJakartaDate()}
                onChange={setPlayDate}
                value={playDate}
              />
              <label
                className="customer-search-field customer-search-field--players"
                htmlFor="player-count"
              >
                <span>Jumlah orang</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <circle
                    cx="9"
                    cy="8"
                    r="3"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8m2 3a4.5 4.5 0 0 1 2.5 4V20"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                <input
                  id="player-count"
                  min="1"
                  onChange={(event) => setPlayers(event.target.value)}
                  type="number"
                  value={players}
                  required
                />
              </label>
              <label
                className="customer-search-field customer-search-field--time"
                htmlFor="play-time"
              >
                <span>Jam bermain</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 7v5l3.5 2"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <select
                  id="play-time"
                  onChange={(event) => setPlayTime(event.target.value)}
                  value={playTime}
                >
                  {[
                    "09:00",
                    "10:00",
                    "11:00",
                    "12:00",
                    "13:00",
                    "14:00",
                    "15:00",
                    "16:00",
                  ].map((time) => (
                    <option key={time} value={time}>
                      {time} WIB
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" aria-label="Cari sesi">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <circle
                    cx="10.8"
                    cy="10.8"
                    r="6.8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="m16 16 4.2 4.2"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </form>

            <div
              aria-label="Kategori layanan"
              className="customer-marketplace-categories"
            >
              {CATEGORIES.map((item) => (
                <button
                  aria-pressed={category === item}
                  className={category === item ? "is-active" : ""}
                  key={item}
                  onClick={() => setCategory(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>

            {visibleListings.length ? (
              <div className="customer-marketplace-grid">
                {visibleListings.map((listing) => (
                  <article
                    className="customer-marketplace-card"
                    key={listing.id}
                  >
                    <Link
                      aria-label={`Lihat ${listing.title}`}
                      className="customer-marketplace-image-link"
                      to="/booking"
                    >
                      <img
                        src={listing.image}
                        alt="Ruang simulator golf indoor GOLFZON"
                        loading="lazy"
                        width="2400"
                        height="1350"
                      />
                      <span className="customer-marketplace-tag">
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          />
                          <circle
                            cx="12"
                            cy="9"
                            r="2.4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          />
                        </svg>
                        {listing.outlet}
                      </span>
                    </Link>
                    <div className="customer-marketplace-card-copy">
                      <p>{listing.category.toUpperCase()}</p>
                      <h3>{listing.title}</h3>
                      <span>{listing.description}</span>
                      <dl aria-label="Detail fasilitas" className="customer-marketplace-card-details">
                        <div>
                          <dt>
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7"/><path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            Durasi
                          </dt>
                          <dd>{listing.duration}</dd>
                        </div>
                        <div>
                          <dt>
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.7"/><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8m2 3a4.5 4.5 0 0 1 2.5 4V20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                            Kapasitas
                          </dt>
                          <dd>{listing.capacity}</dd>
                        </div>
                        <div className="is-price">
                          <dt>Harga mulai dari</dt>
                          <dd>{listing.price}</dd>
                        </div>
                      </dl>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="customer-marketplace-no-results" role="status">
                Tidak ada fasilitas pada kategori ini.
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="upcoming-title"
          className="customer-dashboard-upcoming"
        >
          <div className="customer-dashboard-content">
            <div className="customer-dashboard-section-heading">
              <h2 id="upcoming-title">Jadwal mendatang</h2>
            </div>
            <div className="customer-dashboard-schedule-list">
              {upcoming.length ? (
                upcoming.map((booking, index) => (
                  <article
                    className="customer-dashboard-schedule-row"
                    key={`${booking.date}-${booking.slot}-${index}`}
                  >
                    <time
                      className="customer-dashboard-schedule-date"
                      dateTime={booking.date}
                    >
                      {formatDate(booking.date, {
                        day: "2-digit",
                        month: "short",
                      })}
                    </time>
                    <div>
                      <h3>{booking.room || "Sesi GOLFZON"}</h3>
                      <p>
                        {formatDate(booking.date, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}{" "}
                        · {booking.slot} WIB
                        {booking.players ? ` · ${booking.players} orang` : ""}
                      </p>
                    </div>
                    <span>Terpesan</span>
                  </article>
                ))
              ) : (
                <p className="customer-dashboard-schedule-empty">
                  Belum ada sesi yang terjadwal.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

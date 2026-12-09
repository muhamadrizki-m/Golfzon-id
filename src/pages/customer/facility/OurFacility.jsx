import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CustomerDatePicker from "../../../components/customer/date-picker/CustomerDatePicker.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import "./OurFacility.css";

const locations = [
  {
    name: "GOLFZON JALAN WIJAYA",
    rooms: [
      { name: "GDR", count: 2, access: "Private Room", image: "/golfzon-lounge.webp", position: "78% 50%" },
      { name: "Vision Standard", count: 3, access: "Private Room", image: "/dashboard-golf-hero.png", position: "70% 50%" },
    ],
  },
  {
    name: "GOLFZON RITZ-CARLTON KUNINGAN",
    rooms: [
      { name: "GDR", count: 8, access: "Open Bay", image: "/work-official.jpg", position: "30% 50%" },
      { name: "Vision Standard", count: 2, access: "Private Room", image: "/golfzon-lounge.webp", position: "84% 45%" },
      { name: "Two Vision", count: 1, access: "Private Room", image: "/dashboard-golf-hero.png", position: "72% 50%" },
    ],
  },
];

function easeScrollTrack(trackId, direction) {
  const track = document.getElementById(trackId);
  if (!track) return;

  track.classList.remove("is-transitioning");
  void track.offsetWidth;
  track.classList.add("is-transitioning");
  window.setTimeout(() => track.classList.remove("is-transitioning"), 1050);

  const start = track.scrollLeft;
  const distance = Math.min(track.clientWidth * 0.78, direction > 0
    ? track.scrollWidth - track.clientWidth - start
    : start) * direction;
  const duration = 1050;
  let startTime;

  function animate(time) {
    if (startTime === undefined) startTime = time;
    const progress = Math.min((time - startTime) / duration, 1);
    const eased = 1 - (1 - progress) ** 4;
    track.scrollLeft = start + distance * eased;
    if (progress < 1) window.requestAnimationFrame(animate);
  }

  window.requestAnimationFrame(animate);
}

function handleRoomTrackScroll(event) {
  const track = event.currentTarget;
  track.classList.add("is-scrolling");
  window.clearTimeout(track.fadeTimer);
  track.fadeTimer = window.setTimeout(() => {
    track.classList.remove("is-scrolling");
  }, 150);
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

function FacilitySearchBar() {
  const navigate = useNavigate();
  const [facility, setFacility] = useState("Open bay ( GDR )");
  const [playDate, setPlayDate] = useState(getJakartaDate);
  const [players, setPlayers] = useState("2");
  const [playTime, setPlayTime] = useState("09:00");

  return (
    <form
      className="customer-marketplace-search"
      onSubmit={(event) => {
        event.preventDefault();
        const query = new URLSearchParams({ date: playDate, slot: playTime, players, facility });
        navigate(`/booking?${query.toString()}`);
      }}
      role="search"
    >
      <label className="customer-search-field customer-search-field--facility" htmlFor="facility-type-our">
        <span>Tipe fasilitas</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="9" r="2.4" stroke="currentColor" strokeWidth="1.8"/></svg>
        <select id="facility-type-our" onChange={(event) => setFacility(event.target.value)} value={facility}>
          <option value="Open bay ( GDR )">Open bay ( GDR )</option>
          <option value="Round">Round</option>
          <option value="VIP">VIP</option>
        </select>
      </label>
      <CustomerDatePicker minDate={getJakartaDate()} onChange={setPlayDate} value={playDate} />
      <label className="customer-search-field customer-search-field--players" htmlFor="player-count-our">
        <span>Jumlah orang</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.8"/><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8m2 3a4.5 4.5 0 0 1 2.5 4V20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        <input id="player-count-our" min="1" onChange={(event) => setPlayers(event.target.value)} type="number" value={players} required />
      </label>
      <label className="customer-search-field customer-search-field--time" htmlFor="play-time-our">
        <span>Jam bermain</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8"/><path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <select id="play-time-our" onChange={(event) => setPlayTime(event.target.value)} value={playTime}>
          {["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"].map((time) => <option key={time} value={time}>{time} WIB</option>)}
        </select>
      </label>
      <button type="submit" aria-label="Cari sesi">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8"/><path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
      </button>
    </form>
  );
}

export function OurFacilitySection() {
  const [category, setCategory] = useState("Semua fasilitas");
  return (
    <section aria-label="Our Facility" className="our-facility-panel" id="our-facility">
        <div aria-label="Kategori fasilitas" className="customer-marketplace-categories">
          {["Semua fasilitas", "Simulator indoor"].map((item) => (
            <button aria-pressed={category === item} className={category === item ? "is-active" : ""} key={item} onClick={() => setCategory(item)} type="button">{item}</button>
          ))}
        </div>
        <div className="our-facility-locations">
          {locations.filter(() => category === "Semua fasilitas" || category === "Simulator indoor").map((location, locationIndex) => (
            <section className="facility-location" key={location.name}>
              <div className="facility-location-heading">
                <span aria-hidden="true" className="facility-location-icon" />
                <h2>{location.name}</h2>
              </div>
              <div className="facility-room-carousel">
                <div className="facility-carousel-controls facility-carousel-controls--start">
                  <button
                    aria-label="Geser room ke kiri"
                    onClick={() => easeScrollTrack(`facility-room-track-${locationIndex}`, -1)}
                    type="button"
                  >
                    ‹
                  </button>
                </div>
                <div
                  aria-label={`Daftar room ${location.name}`}
                  className="facility-room-grid"
                  id={`facility-room-track-${locationIndex}`}
                  onScroll={handleRoomTrackScroll}
                  role="region"
                  tabIndex={0}
                >
                {location.rooms.flatMap((room) =>
                  Array.from({ length: room.count }, (_, roomIndex) => {
                    const roomNumber = String(roomIndex + 1).padStart(2, "0");
                    const bookingRoomName = `${room.name} Room ${roomNumber}`;
                    return (
                  <Link
                    aria-label={`Booking ${bookingRoomName}, ${room.access}, ${location.name}`}
                    className="facility-room-card"
                    key={bookingRoomName}
                    to={`/booking?${new URLSearchParams({ room: bookingRoomName, access: room.access, location: location.name }).toString()}`}
                  >
                    <div className="facility-room-image">
                      <img
                        alt={`Ruang simulator golf ${room.name} di ${location.name}`}
                        src={room.image}
                        style={{ objectPosition: room.position }}
                      />
                      <span className="facility-room-outlet">
                        {location.name === "GOLFZON JALAN WIJAYA" ? "GOLFZON JAKARTA" : "GOLFZON RITZ-CARLTON KUNINGAN"}
                      </span>
                    </div>
                    <div className="facility-room-copy">
                      <p className="facility-room-kicker">SIMULATOR INDOOR</p>
                      <h3>Sesi simulator GOLFZON</h3>
                      <div className="facility-room-variant">
                        <span>{room.name}</span>
                        <span>Room {roomNumber}</span>
                        <span>{room.access}</span>
                      </div>
                      <p className="facility-room-details">
                        Nikmati sesi golf indoor dengan simulator GOLFZON. Pilih tanggal dan jam kunjungan yang tersedia.
                      </p>
                      <dl className="facility-room-meta">
                        <div>
                          <dt>Kapasitas</dt>
                          <dd>Maks. 6 orang</dd>
                        </div>
                        <div className="facility-room-price">
                          <dt>Harga mulai dari</dt>
                          <dd>Belum tersedia</dd>
                        </div>
                      </dl>
                    </div>
                  </Link>
                    );
                  }),
                )}
                </div>
                <div className="facility-carousel-controls facility-carousel-controls--end" aria-label={`Geser daftar room ${location.name}`}>
                  <button
                    aria-label="Geser room ke kanan"
                    onClick={() => easeScrollTrack(`facility-room-track-${locationIndex}`, 1)}
                    type="button"
                  >
                    ›
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>

    </section>
  );
}

export default function OurFacility() {
  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("customer-dashboard-body");
    document.title = "GOLFZON ID | Our Facility";
    return () => {
      document.body.classList.remove("customer-dashboard-body");
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="our-facility-page">
      <NavbarDashboardCustomer />
      <section
        aria-label="Area simulator indoor GOLFZON"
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
          <h1>Waktu bermain,<br />dengan cara Anda.</h1>
        </div>
      </section>
      <main className="our-facility-main">
        <div className="our-facility-content">
          <div className="our-facility-search-wrap">
            <FacilitySearchBar />
          </div>
          <OurFacilitySection />
        </div>
      </main>
    </div>
  );
}

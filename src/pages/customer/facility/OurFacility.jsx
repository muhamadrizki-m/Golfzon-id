import { t, useLanguage } from "../../../i18n/language.js";
import { roomLabel } from "../../../utils/displayLabels.js";
import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/useAuth.js";
import CustomerDatePicker from "../../../components/customer/date-picker/CustomerDatePicker.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import {
  OPENING_MINUTE,
  CLOSING_MINUTE,
  endsBeforeClosing,
  operatingHoursText,
  venueForLocation,
} from "../../../utils/bookingTimes.js";
import { API_BASE_URL } from "../../../config/api.js";
import { useSiteMedia } from "../../../services/siteMedia.js";
import "../../../styles/OurFacility.css";

const API_URL = API_BASE_URL;
const facilityApi = axios.create({ baseURL: API_URL, timeout: 15000 });
const rupiahFormatter = new Intl.NumberFormat("id-ID");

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

function normalizeQuickBookingTime(hourValue, minuteValue) {
  const parsedHour = Number.parseInt(hourValue, 10);
  const parsedMinute = Number.parseInt(minuteValue, 10);
  const hour = Number.isFinite(parsedHour) ? parsedHour : 9;
  const minute = Number.isFinite(parsedMinute) ? parsedMinute : 0;
  const totalMinutes = Math.min(
    CLOSING_MINUTE - 60,
    Math.max(OPENING_MINUTE, hour * 60 + Math.round(minute / 15) * 15),
  );
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function FacilitySearchBar({ outlets, offerings, playDate, onPlayDateChange }) {
  useLanguage();
  const navigate = useNavigate();
  const [location, setLocation] = useState("");
  const [players, setPlayers] = useState("2");
  const [playHour, setPlayHour] = useState("09");
  const [playMinute, setPlayMinute] = useState("00");
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [duration, setDuration] = useState("1");
  const venueId = venueForLocation(location);
  const invalidTime = !endsBeforeClosing(normalizeQuickBookingTime(playHour, playMinute), duration, venueId);
  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const timePickerRef = useRef(null);
  const locationOfferings = useMemo(
    () => offerings.filter((offering) => offering.outlet_name === location),
    [offerings, location],
  );

  function setNormalizedPlayTime(hourValue = playHour, minuteValue = playMinute) {
    const [hour, minute] = normalizeQuickBookingTime(hourValue, minuteValue).split(":");
    setPlayHour(hour);
    setPlayMinute(minute);
  }

  function shiftPlayTime(deltaMinutes) {
    const [hour, minute] = normalizeQuickBookingTime(playHour, playMinute).split(":").map(Number);
    const totalMinutes = hour * 60 + minute + deltaMinutes;
    setNormalizedPlayTime(String(Math.floor(totalMinutes / 60)), String(totalMinutes % 60));
  }

  useEffect(() => {
    if (!timePickerOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!timePickerRef.current?.contains(event.target)) setTimePickerOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setTimePickerOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [timePickerOpen]);

  useEffect(() => {
    if (!location && outlets.length) {
      const preferredOutlet = outlets.find((outlet) => /kuningan/i.test(outlet.outlet_name));
      setLocation((preferredOutlet || outlets[0]).outlet_name);
    }
  }, [location, outlets]);

  useEffect(() => {
    if (!locationOfferings.some((offering) => offering.offering_uuid === selectedOfferingId)) {
      setSelectedOfferingId(locationOfferings[0]?.offering_uuid || "");
    }
  }, [locationOfferings, selectedOfferingId]);

  return (
    <form
      className="customer-marketplace-search"
      onSubmit={(event) => {
        event.preventDefault();
        if (invalidTime) return;
        const playTime = normalizeQuickBookingTime(playHour, playMinute);
        setNormalizedPlayTime(playHour, playMinute);
        const query = new URLSearchParams({
          date: playDate,
          slot: playTime,
          players,
          duration,
          location,
        });
        const chosenOffering = locationOfferings.find(
          (offering) => offering.offering_uuid === selectedOfferingId,
        );
        if (chosenOffering) {
          query.set("room", chosenOffering.equipment_type_name);
          query.set("access", chosenOffering.room_type_name);
          query.set("image", chosenOffering.image_url || chosenOffering.image_path);
        }
        navigate(`/booking?${query.toString()}`);
      }}
      role="search"
    >
      <label
        className="customer-search-field customer-search-field--facility"
        htmlFor="facility-location-our"
      >
        <span>{t("Lokasi")}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="12" cy="9" r="2.4" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        <select
          id="facility-location-our"
          onChange={(event) => setLocation(event.target.value)}
          value={location}
          required
        >
          <option value="" disabled>
            {t("Pilih lokasi")}
          </option>
          {outlets.map((outlet) => (
            <option key={outlet.outlet_uuid} value={outlet.outlet_name}>
              {/wijaya/i.test(outlet.outlet_name) ? "Wijaya" : "Kuningan"}
            </option>
          ))}
        </select>
      </label>
      <label
        className="customer-search-field customer-search-field--room-type"
        htmlFor="room-type-quick-booking"
      >
        <span>{t("Tipe ruangan")}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M8 5V3m8 2V3M4 10h16m-8 4v3"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <select
          id="room-type-quick-booking"
          onChange={(event) => setSelectedOfferingId(event.target.value)}
          value={selectedOfferingId}
          required
        >
          {locationOfferings.map((offering) => (
            <option key={offering.offering_uuid} value={offering.offering_uuid}>
              {roomLabel(offering.room_type_name)} | {offering.equipment_type_name}
            </option>
          ))}
        </select>
      </label>
      <CustomerDatePicker minDate={getJakartaDate()} onChange={onPlayDateChange} value={playDate} />
      <label className="customer-search-field customer-search-field--players" htmlFor="player-count-our">
        <span>{t("Jumlah orang")}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8m2 3a4.5 4.5 0 0 1 2.5 4V20"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <input
          id="player-count-our"
          min="1"
          max="6"
          onChange={(event) => setPlayers(event.target.value)}
          type="number"
          value={players}
          required
        />
      </label>
      <div
        className={`customer-search-field customer-search-field--time${timePickerOpen ? " is-open" : ""}`}
        ref={timePickerRef}
      >
        <span>{t("Jam bermain")}</span>
        <button
          aria-controls="quick-booking-time-popover"
          aria-expanded={timePickerOpen}
          aria-haspopup="dialog"
          className="quick-booking-time-trigger"
          onClick={() => setTimePickerOpen((open) => !open)}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M12 7v5l3.5 2"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <strong>{normalizeQuickBookingTime(playHour, playMinute)} WIB</strong>
          <svg aria-hidden="true" className="quick-booking-time-chevron" viewBox="0 0 16 16" fill="none">
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {timePickerOpen && (
          <div
            aria-label={t("Pilih waktu bermain")}
            className="quick-booking-time-popover"
            id="quick-booking-time-popover"
            role="dialog"
          >
            <div className="quick-booking-time-controls">
              <div className="quick-booking-time-row">
                <span>{t("Jam")}</span>
                <button aria-label={t("Kurangi jam")} onClick={() => shiftPlayTime(-60)} type="button">
                  −
                </button>
                <input
                  aria-label={t("Jam mulai")}
                  inputMode="numeric"
                  maxLength={2}
                  onBlur={() => setNormalizedPlayTime()}
                  onChange={(event) => setPlayHour(event.target.value.replace(/\D/g, "").slice(0, 2))}
                  required
                  value={playHour}
                />
                <button aria-label={t("Tambah jam")} onClick={() => shiftPlayTime(60)} type="button">
                  +
                </button>
              </div>
              <div className="quick-booking-time-row">
                <span>{t("Menit")}</span>
                <button aria-label={t("Kurangi 15 menit")} onClick={() => shiftPlayTime(-15)} type="button">
                  −
                </button>
                <input
                  aria-label={t("Menit mulai")}
                  inputMode="numeric"
                  maxLength={2}
                  onBlur={() => setNormalizedPlayTime()}
                  onChange={(event) => setPlayMinute(event.target.value.replace(/\D/g, "").slice(0, 2))}
                  required
                  value={playMinute}
                />
                <button aria-label={t("Tambah 15 menit")} onClick={() => shiftPlayTime(15)} type="button">
                  +
                </button>
              </div>
            </div>
            <div className="quick-booking-time-actions">
              <button
                onClick={() => {
                  setNormalizedPlayTime();
                  setTimePickerOpen(false);
                }}
                type="button"
              >
                {t("Selesai")}
              </button>
            </div>
          </div>
        )}
      </div>
      <label className="customer-search-field customer-search-field--duration" htmlFor="play-duration-our">
        <span>{t("Durasi bermain")}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 7v5l3.5 2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <select id="play-duration-our" onChange={(event) => setDuration(event.target.value)} value={duration}>
          {Array.from({ length: 12 }, (_, index) => index + 1).map((hours) => (
            <option key={hours} value={hours}>
              {hours} {t("jam")}
            </option>
          ))}
        </select>
      </label>
      <button className="customer-marketplace-search-submit" type="submit" disabled={invalidTime}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>{t("Pemesanan")}</span>
      </button>
      {invalidTime && (
        <small role="alert" style={{ gridColumn: "1 / -1" }}>
          {t(operatingHoursText(venueId))} {t("Pilih waktu lebih awal atau kurangi durasi.")}
        </small>
      )}
    </form>
  );
}

function OurFacilitySection({ offerings, loading, error }) {
  useLanguage();
  const [category, setCategory] = useState("");
  const locations = offerings.reduce((result, offering) => {
    let location = result.find((item) => item.outletUuid === offering.outlet_uuid);
    if (!location) {
      location = {
        outletUuid: offering.outlet_uuid,
        name: offering.outlet_name,
        rooms: [],
      };
      result.push(location);
    }
    location.rooms.push({
      id: offering.offering_uuid,
      name: offering.equipment_type_name,
      count: offering.available_count,
      roomType: offering.room_type_name,
      image: offering.image_url || offering.image_path,
      position: offering.image_position,
      description: offering.description,
      price: offering.price_per_hour ?? offering.prices?.all_day ?? null,
    });
    return result;
  }, []);
  const visibleLocations = locations.filter((location) => {
    if (!category) return true;
    return category === "Wijaya"
      ? /wijaya/i.test(location.name)
      : /kuningan|ritz-carlton/i.test(location.name);
  });

  return (
    <section aria-label={t("Fasilitas")} className="our-facility-panel" id="our-facility">
      <div aria-label={t("Pilih lokasi")} className="customer-marketplace-categories">
        {["Wijaya", "Kuningan"].map((item) => (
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
      <div aria-label={t("Daftar fasilitas")} className="facility-room-grid" role="list">
        {loading && <p role="status">{t("Memuat daftar fasilitas…")}</p>}
        {!loading && error && <p role="alert">{t(error)}</p>}
        {!loading && !error && visibleLocations.length === 0 && (
          <p role="status">{t("Belum ada fasilitas yang tersedia.")}</p>
        )}
        {visibleLocations.flatMap((location) =>
          location.rooms.map((room) => {
            return (
              <Link
                aria-label={t`Pesan ${roomLabel(room.roomType)} ${roomLabel(room.name)}, ${room.count} ruangan, ${location.name}`}
                className="facility-room-card"
                key={room.id}
                role="listitem"
                to={`/booking?${new URLSearchParams({ room: room.name, access: room.roomType, location: location.name, image: room.image }).toString()}`}
              >
                <div className="facility-room-image">
                  <img
                    alt={t`${roomLabel(room.name)} di ${location.name}`}
                    src={room.image}
                    style={{ objectPosition: room.position }}
                  />
                  <span className="facility-room-outlet">{location.name}</span>
                </div>
                <div className="facility-room-copy">
                  <p className="facility-room-kicker">{t("Simulator dalam ruangan")}</p>
                  <h3>
                    {roomLabel(room.roomType)} | {roomLabel(room.name)}
                  </h3>

                  <p className="facility-room-details">{room.description}</p>
                  <dl className="facility-room-meta">
                    <div>
                      <dt>{t("Kosong saat ini")}</dt>
                      <dd>{room.count} {t("ruangan")}</dd>
                    </div>
                    <div className="facility-room-price">
                      <dt>{t("Harga per jam")}</dt>
                      <dd>
                        {room.price != null ? (
                          <span>Rp {rupiahFormatter.format(Number(room.price))}</span>
                        ) : (
                          <span>{t("Harga belum tersedia")}</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              </Link>
            );
          }),
        )}
      </div>
      <Link aria-label={t("Buka pertanyaan umum GOLFZON")} className="facility-faq-banner" to="/help-desk">
        <div className="facility-faq-banner-copy">
          <h2>{t("Ada yang ingin ditanyakan?")}</h2>
          <p>{t("Temukan jawaban seputar fasilitas, pemesanan, dan pembayaran GOLFZON.")}</p>
          <strong>
            {t("Jelajahi pertanyaan umum")} <span aria-hidden="true">→</span>
          </strong>
        </div>
        <img alt="" aria-hidden="true" src="/facility-faq-banner.png" />
      </Link>
    </section>
  );
}
export default function OurFacility() {
  const language = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const showGuestActions = !authLoading && !user;
  const [offerings, setOfferings] = useState([]);
  const siteImage = useSiteMedia();
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilitiesError, setFacilitiesError] = useState("");
  const [playDate, setPlayDate] = useState(getJakartaDate);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("customer-dashboard-body");
    document.title = t("GOLFZON ID | Fasilitas");
    return () => {
      document.body.classList.remove("customer-dashboard-body");
      document.title = previousTitle;
    };
  }, [language]);

  useEffect(() => {
    let active = true;
    let initialLoad = true;
    let requestInFlight = false;
    const refreshOfferings = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const { data } = await facilityApi.get("/app/facility/offerings");
        if (active) {
          setOfferings(Array.isArray(data.offerings) ? data.offerings : []);
          setFacilitiesError("");
        }
      } catch {
        if (active && initialLoad) {
          setFacilitiesError("Daftar fasilitas gagal dimuat. Coba muat ulang halaman.");
        }
      } finally {
        requestInFlight = false;
        if (active && initialLoad) setFacilitiesLoading(false);
        initialLoad = false;
      }
    };

    refreshOfferings();
    const refreshInterval = window.setInterval(refreshOfferings, 30_000);
    window.addEventListener("focus", refreshOfferings);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      window.removeEventListener("focus", refreshOfferings);
    };
  }, []);

  const outlets = offerings.reduce((result, offering) => {
    if (!result.some((outlet) => outlet.outlet_uuid === offering.outlet_uuid)) {
      result.push({ outlet_uuid: offering.outlet_uuid, outlet_name: offering.outlet_name });
    }
    return result;
  }, []);

  return (
    <div className={`our-facility-page${showGuestActions ? " our-facility-page--guest" : ""}`}>
      <NavbarDashboardCustomer />
      <section aria-label={t("Area simulator dalam ruangan GOLFZON")} className="customer-dashboard-hero">
        <img
          alt={t("Area simulator dalam ruangan GOLFZON dengan beberapa area bermain dan layar golf")}
          className="customer-dashboard-hero-image"
          fetchPriority="high"
          height="1350"
          src={siteImage("our-facility.hero")}
          width="2400"
        />
        {showGuestActions && (
          <div aria-label={t("Akses akun")} className="our-facility-auth-actions">
            <Link className="our-facility-auth-login" to="/login">
              {t("Masuk")}
            </Link>
            <Link className="our-facility-auth-register" to="/register">
              {t("Daftar")}
            </Link>
          </div>
        )}
        <div className="customer-dashboard-hero-copy">
          <h1>
            {t("Waktu bermain,")}
            <br />
            {t("dengan cara Anda.")}
          </h1>
        </div>
      </section>
      <main className="our-facility-main">
        <div className="our-facility-content">
          <div className="our-facility-search-wrap">
            <h2 className="quick-booking-heading">{t("Pesan Cepat")}</h2>
            <p className="quick-booking-subheading">
              {t("Rencanakan permainan golf berikutnya dalam beberapa langkah mudah.")}
            </p>
            <FacilitySearchBar
              offerings={offerings}
              outlets={outlets}
              onPlayDateChange={setPlayDate}
              playDate={playDate}
            />
          </div>
          <OurFacilitySection error={facilitiesError} loading={facilitiesLoading} offerings={offerings} />
        </div>
      </main>
    </div>
  );
}

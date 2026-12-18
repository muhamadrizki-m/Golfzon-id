import { t, useLanguage } from "../../../i18n/language.js";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatJakartaDate,
  getJakartaDate,
  getUpcomingJakartaDates,
  isPastJakartaTime,
} from "../../../utils/jakartaDate.js";
import { BOOKING_TIME_SLOTS } from "../../../utils/bookingTimes.js";
import "../../../styles/VisitScheduler.css";

export default function VisitScheduler() {
  useLanguage();
  const navigate = useNavigate();
  const today = getJakartaDate();
  const dates = useMemo(() => getUpcomingJakartaDates(today), [today]);
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState("");
  const [message, setMessage] = useState("");

  function continueToBooking() {
    if (!slot) {
      setMessage("Pilih jam kunjungan terlebih dahulu.");
      return;
    }
    navigate(`/booking?date=${date}&slot=${slot}&players=2`);
  }

  return (
    <aside aria-label={t("Jadwalkan kunjungan")} className="visit-scheduler">
      <div className="visit-scheduler-price">
        <span>{t("Harga")}</span>
        <strong>{t("Belum tersedia")}</strong>
      </div>
      <h2>{t("Jadwalkan kunjungan")}</h2>
      <div aria-label={t("Pilih tanggal")} className="visit-scheduler-dates">
        {dates.map((item, index) => (
          <button
            aria-pressed={date === item}
            className={date === item ? "is-selected" : ""}
            key={item}
            onClick={() => {
              setDate(item);
              setSlot("");
              setMessage("");
            }}
            type="button"
          >
            <span>{index === 0 ? t("Hari ini") : formatJakartaDate(item, { weekday: "short" })}</span>
            <strong>{formatJakartaDate(item, { day: "numeric", month: "short" })}</strong>
          </button>
        ))}
      </div>
      <div className="visit-scheduler-times-heading">
        <strong>{t("Pilih jam")}</strong>
        <span>WIB</span>
      </div>
      <div aria-label={t("Pilih jam kunjungan")} className="visit-scheduler-times">
        {BOOKING_TIME_SLOTS.map((time) => {
          const expired = isPastJakartaTime(date, time);
          return (
            <button
              aria-pressed={slot === time}
              className={`${slot === time ? "is-selected" : ""}${expired ? " is-expired" : ""}`}
              disabled={expired}
              key={time}
              onClick={() => {
                setSlot(time);
                setMessage("");
              }}
              type="button"
            >
              {time}
            </button>
          );
        })}
      </div>
      <div className="visit-scheduler-total">
        <span>{t("Total saat ini")}</span>
        <strong>{t("Belum tersedia")}</strong>
      </div>
      {message && (
        <p className="visit-scheduler-message" role="status">
          {t(message)}
        </p>
      )}
      <button className="visit-scheduler-confirm" onClick={continueToBooking} type="button">
        {t("Lanjutkan pemesanan")} <span aria-hidden="true">→</span>
      </button>
      <p className="visit-scheduler-note">{t("Harga final akan ditampilkan saat informasi tarif tersedia.")}</p>
    </aside>
  );
}

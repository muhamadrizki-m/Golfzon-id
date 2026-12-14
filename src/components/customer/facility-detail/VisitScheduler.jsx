import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatJakartaDate,
  getJakartaDate,
  getUpcomingJakartaDates,
  isPastJakartaTime,
} from "../../../utils/jakartaDate.js";
import "../../../styles/VisitScheduler.css";

const TIMES = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

export default function VisitScheduler() {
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
    <aside aria-label="Jadwalkan kunjungan" className="visit-scheduler">
      <div className="visit-scheduler-price">
        <span>Harga</span>
        <strong>Belum tersedia</strong>
      </div>
      <h2>Jadwalkan kunjungan</h2>
      <div aria-label="Pilih tanggal" className="visit-scheduler-dates">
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
            <span>
              {index === 0
                ? "Hari ini"
                : formatJakartaDate(item, { weekday: "short" })}
            </span>
            <strong>
              {formatJakartaDate(item, { day: "numeric", month: "short" })}
            </strong>
          </button>
        ))}
      </div>
      <div className="visit-scheduler-times-heading">
        <strong>Pilih jam</strong>
        <span>WIB</span>
      </div>
      <div aria-label="Pilih jam kunjungan" className="visit-scheduler-times">
        {TIMES.map((time) => {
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
        <span>Total saat ini</span>
        <strong>Belum tersedia</strong>
      </div>
      {message && (
        <p className="visit-scheduler-message" role="status">
          {message}
        </p>
      )}
      <button
        className="visit-scheduler-confirm"
        onClick={continueToBooking}
        type="button"
      >
        Lanjutkan pemesanan <span aria-hidden="true">→</span>
      </button>
      <p className="visit-scheduler-note">
        Harga final akan ditampilkan saat informasi tarif tersedia.
      </p>
    </aside>
  );
}

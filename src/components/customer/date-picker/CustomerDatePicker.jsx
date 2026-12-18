import { t, useLanguage, getLocale } from "../../../i18n/language.js";
import { useEffect, useRef, useState } from "react";
import "../../../styles/CustomerDatePicker.css";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${t(day)}`;
}

function shiftMonth(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function formatSelectedDate(value) {
  return new Intl.DateTimeFormat(getLocale(), {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parseDate(value));
}

function MonthCalendar({ month, selectedDate, minDate, onSelect }) {
  useLanguage();
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const today = minDate;
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - leadingDays + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });

  return (
    <section
      aria-label={new Intl.DateTimeFormat(getLocale(), { month: "long", year: "numeric" }).format(month)}
      className="customer-date-month"
    >
      <h3>{new Intl.DateTimeFormat(getLocale(), { month: "long", year: "numeric" }).format(month)}</h3>
      <div className="customer-date-weekdays" aria-hidden="true">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{t(weekday)}</span>
        ))}
      </div>
      <div className="customer-date-days">
        {cells.map((day, index) => {
          if (!day) return <span aria-hidden="true" className="is-empty" key={`empty-${index}`} />;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const dateKey = toDateKey(date);
          const isSelected = dateKey === selectedDate;
          return (
            <button
              aria-current={dateKey === today ? "date" : undefined}
              aria-pressed={isSelected}
              className={`${isSelected ? "is-selected" : ""}${dateKey === today ? " is-today" : ""}`}
              disabled={dateKey < minDate}
              key={dateKey}
              onClick={() => onSelect(dateKey)}
              type="button"
            >
              {t(day)}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function CustomerDatePicker({ value, onChange, minDate }) {
  useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = parseDate(value);
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const pickerRef = useRef(null);
  const currentMonth = parseDate(minDate);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!pickerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const openPicker = () => {
    const date = parseDate(value);
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setIsOpen((open) => !open);
  };

  return (
    <div className="customer-date-picker" ref={pickerRef}>
      <span className="customer-date-picker-label">{t("Hari bermain")}</span>
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t`Hari bermain: ${formatSelectedDate(value)}`}
        className="customer-date-picker-trigger"
        onClick={openPicker}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="5" width="17" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M7.5 3v4M16.5 3v4M4 9.5h16M8 13h2m4 0h2m-8 4h2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span>{formatSelectedDate(value)}</span>
      </button>
      {isOpen && (
        <div aria-label={t("Pilih hari bermain")} className="customer-date-popover" role="dialog">
          <header className="customer-date-popover-header">
            <div>
              <h2>{t("Pilih hari bermain")}</h2>
              <p>{formatSelectedDate(value)}</p>
            </div>
            <div className="customer-date-month-controls">
              <button
                aria-label={t("Bulan sebelumnya")}
                disabled={visibleMonth <= currentMonth}
                onClick={() => setVisibleMonth((month) => shiftMonth(month, -1))}
                type="button"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <path
                    d="m15 18-6-6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                aria-label={t("Bulan berikutnya")}
                onClick={() => setVisibleMonth((month) => shiftMonth(month, 1))}
                type="button"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                  <path
                    d="m9 18 6-6-6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </header>
          <div className="customer-date-months">
            <MonthCalendar
              minDate={minDate}
              month={visibleMonth}
              onSelect={(date) => {
                onChange(date);
                setIsOpen(false);
              }}
              selectedDate={value}
            />
          </div>
        </div>
      )}
    </div>
  );
}

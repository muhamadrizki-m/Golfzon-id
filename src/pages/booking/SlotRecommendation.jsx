import { useEffect, useState } from "react";
import { endsBeforeClosing } from "../../utils/bookingTimes.js";

const dateLabel = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export default function SlotRecommendation({ request, onChoose }) {
  const [result, setResult] = useState(null);
  const { room, slot, bookingDate, venueId, duration } = request;

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("timeout"), 15000);

    async function load() {
      try {
        const response = await fetch("/api/recommendations/nearest-slot", {
          method: "POST",
          credentials: "omit",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            venue_id: venueId,
            room_type_name: room.typeLabel,
            equipment_type_name: room.name,
            play_date: bookingDate,
            preferred_time: slot,
            duration_hours: Number(duration),
          }),
        });
        if (!response.ok) throw new Error("Recommendation unavailable");
        const data = await response.json();
        if (controller.signal.aborted) return;
        const time = data.recommended_time;
        if (time === null) {
          setResult({
            message: "Belum ada alternatif pada tanggal ini. Coba tanggal atau tipe ruangan lain.",
          });
        } else if (time === slot || data.requested_time_available) {
          setResult({ message: "Ketersediaan baru saja berubah. Coba cek ulang jam pilihanmu." });
        } else if (
          data.available_count > 0 &&
          endsBeforeClosing(time, duration, venueId) &&
          new Date(`${bookingDate}T${time}:00+07:00`).getTime() > Date.now()
        ) {
          setResult({ time });
        } else {
          throw new Error("Invalid recommendation");
        }
      } catch {
        if (!controller.signal.aborted || controller.signal.reason === "timeout") {
          setResult({ message: "Rekomendasi belum tersedia. Silakan pilih jam lain secara manual." });
        }
      } finally {
        clearTimeout(timeout);
      }
    }

    load();
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [room, slot, bookingDate, venueId, duration]);

  return (
    <div className="booking-recommendation" aria-live="polite">
      {result?.time ? (
        <>
          <span>Jam terdekat yang tersedia</span>
          <strong>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {result.time} WIB
          </strong>
          <span>
            {dateLabel.format(new Date(bookingDate))} · {duration} jam
          </span>
          <button
            className="booking-recommendation-choose"
            onClick={() => onChoose(result.time)}
            type="button"
          >
            Pilih jam {result.time}
          </button>
        </>
      ) : (
        result?.message || "Mencari jam terdekat yang tersedia…"
      )}
    </div>
  );
}

const FIRST_BOOKING_MINUTE = 9 * 60;
const LAST_BOOKING_MINUTE = 16 * 60;
const BOOKING_INTERVAL_MINUTES = 15;

export const BOOKING_TIME_SLOTS = Array.from(
  {
    length:
      (LAST_BOOKING_MINUTE - FIRST_BOOKING_MINUTE) / BOOKING_INTERVAL_MINUTES + 1,
  },
  (_, index) => {
    const totalMinutes = FIRST_BOOKING_MINUTE + index * BOOKING_INTERVAL_MINUTES;
    const hour = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
    const minute = String(totalMinutes % 60).padStart(2, "0");
    return `${hour}:${minute}`;
  },
);

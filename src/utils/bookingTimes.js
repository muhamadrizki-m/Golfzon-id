export const OPENING_MINUTE = 6 * 60;
export const CLOSING_MINUTE = 24 * 60;
export function closingMinute(venueId) {
  return venueId === "ritz-carlton" ? 23 * 60 : CLOSING_MINUTE;
}

export function venueForLocation(location) {
  return /kuningan|ritz[- ]carlton/i.test(location) ? "ritz-carlton" : "wijaya";
}

const FIRST_BOOKING_MINUTE = OPENING_MINUTE;
const LAST_BOOKING_MINUTE = CLOSING_MINUTE - 60; // a 1-hour session still fits
const BOOKING_INTERVAL_MINUTES = 15;

export const BOOKING_TIME_SLOTS = Array.from(
  {
    length: (LAST_BOOKING_MINUTE - FIRST_BOOKING_MINUTE) / BOOKING_INTERVAL_MINUTES + 1,
  },
  (_, index) => {
    const totalMinutes = FIRST_BOOKING_MINUTE + index * BOOKING_INTERVAL_MINUTES;
    const hour = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
    const minute = String(totalMinutes % 60).padStart(2, "0");
    return `${hour}:${minute}`;
  },
);

// True when a session starting at `slot` ("HH:MM") for `durationHours` ends by closing time.
export function endsBeforeClosing(slot, durationHours, venueId) {
  const hours = Number(durationHours);
  if (!BOOKING_TIME_SLOTS.includes(slot) || !Number.isInteger(hours) || hours < 1 || hours > 12) return false;
  const [hour, minute] = slot.split(":").map(Number);
  return hour * 60 + minute + hours * 60 <= closingMinute(venueId);
}

export function operatingHoursText(venueId) {
  return "Jam operasional 06.00–" + closingMinute(venueId) / 60 + ".00 WIB.";
}

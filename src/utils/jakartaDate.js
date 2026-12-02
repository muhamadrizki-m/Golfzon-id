export function getJakartaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatJakartaDate(value, options) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    ...options,
  }).format(new Date(`${value}T12:00:00+07:00`));
}

export function getUpcomingJakartaDates(startDate, count = 7) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(`${startDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

export function isPastJakartaTime(date, time, now = Date.now()) {
  return new Date(`${date}T${time}:00+07:00`).getTime() <= now;
}

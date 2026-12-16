function getStartTime(booking) {
  const date = String(booking.play_date || "").slice(0, 10);
  const time = booking.start_time || `${String(booking.start_hour ?? "").padStart(2, "0")}:00`;
  return date ? new Date(`${date}T${time}:00+07:00`).getTime() : 0;
}

export function bookingStage(booking) {
  const status = String(booking.booking_status || "pending").toLowerCase();
  if (["no_show", "cancelled"].includes(status)) return status;
  if (booking.checked_out_at) return "completed";
  if (booking.checked_in_at) return "checked_in";
  return status;
}

export function canCancel(booking, now) {
  return (
    /^GZ-\d{10,20}$/.test(booking.order_id) &&
    ["pending", "confirmed"].includes(bookingStage(booking)) &&
    getStartTime(booking) > now
  );
}

export function isUpcoming(booking, now) {
  const stage = bookingStage(booking);
  return stage === "checked_in" || (["pending", "confirmed"].includes(stage) && getStartTime(booking) >= now);
}

export function bookingAmount(booking) {
  return Number(
    booking.payment_status === "paid"
      ? (booking.paid_amount_rp ?? booking.quoted_total_rp)
      : booking.quoted_total_rp,
  );
}

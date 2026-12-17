import test from "node:test";
import assert from "node:assert/strict";
import { bookingStage, bookingAmount, isUpcoming, canCancel } from "../src/utils/customerBookings.js";

const booking = {
  order_id: "GZ-12345678901",
  play_date: "2030-01-01",
  start_time: "10:00",
  booking_status: "confirmed",
  payment_status: "paid",
  paid_amount_rp: 0,
  quoted_total_rp: 150000,
};
const start = Date.parse("2030-01-01T03:00:00Z");

test("only before the WIB start", () => {
  assert.equal(canCancel(booking, start - 1), true);
  assert.equal(canCancel(booking, start), false);
  assert.equal(canCancel({ ...booking, order_id: "legacy" }, start - 1), false);
});
test("check-in is active even after scheduled start", () => {
  const playing = { ...booking, booking_status: "completed", checked_in_at: "start" };
  assert.equal(bookingStage(playing), "checked_in");
  assert.equal(canCancel(playing, start - 1), false);
  assert.equal(isUpcoming(playing, start + 1), true);
  assert.equal(bookingStage({ ...playing, checked_out_at: "end" }), "completed");
});
test("paid cancellation stays in history with actual amount", () => {
  const cancelled = { ...booking, booking_status: "cancelled" };
  assert.equal(isUpcoming(cancelled, start - 1), false);
  assert.equal(canCancel(cancelled, start - 1), false);
  assert.equal(bookingAmount(cancelled), 0);
  assert.equal(bookingAmount({ ...cancelled, paid_amount_rp: null }), 150000);
});

test("paid booking stays active until the exclusive end in WIB", () => {
  const session = { ...booking, duration_hours: 1 };
  const end = start + 3600000;
  assert.equal(isUpcoming(session, end - 1), true);
  assert.equal(bookingStage(session, end - 1), "confirmed");
  assert.equal(bookingStage(session, end), "no_show");
  assert.equal(isUpcoming(session, end), false);
  assert.equal(bookingStage({ ...session, duration_hours: 2 }, end), "confirmed");
  assert.equal(bookingStage({ ...session, checked_in_at: "start" }, end), "checked_in");
  assert.equal(bookingStage({ ...session, booking_status: "cancelled" }, end), "cancelled");
});

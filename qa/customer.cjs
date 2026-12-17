const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const base = "http://localhost:5173";
const bundle = process.argv[2] || "dist";
async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 } });
  page.setDefaultTimeout(4500);
  const errors = [];
  let posts = 0;
  let release;
  const pendingStatus = new Promise((resolve) => {
    release = resolve;
  });
  const booking = {
    booking_uuid: "booking1",
    order_id: "GZ-1234567890123",
    payment_uid: "payment1",
    booking_status: "confirmed",
    payment_status: "paid",
    paid_amount_rp: 0,
    quoted_total_rp: 150000,
    play_date: "2035-01-01",
    start_time: "10:00",
    duration_hours: 1,
    booking_code: "QA-01",
  };
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", async (d) => {
    if (!d.message().includes("tidak dikembalikan")) errors.push("missing notice");
    await d.accept();
  });
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url()),
      p = url.pathname;
    if (url.origin === base && req.resourceType() === "document")
      return route.fulfill({ path: path.join(bundle, "index.html") });
    if (url.origin === base && p.startsWith("/assets/")) return route.fulfill({ path: path.join(bundle, p) });
    const headers = {
      "access-control-allow-origin": base,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "GET,POST,OPTIONS",
    };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    let json = { notifications: [], offerings: [], tickets: [], rooms: [], faqs: [], media: [] };
    if (p.endsWith("/facility/offerings"))
      json = {
        offerings: [
          {
            offering_uuid: "room1",
            room_type_name: "VIP",
            equipment_type_name: "GDR",
            outlet_name: "Golfzon Wijaya",
            price_per_hour: 150000,
          },
        ],
      };
    if (p.endsWith("/booking/availability"))
      json = { available: url.searchParams.get("duration_hours") === "1" };
    if (p.endsWith("/auth/me")) json = { user: { user_id: "test", nama: "QA", email: "qa@example.invalid" } };
    if (p.endsWith("/my-bookings")) json = { bookings: [booking] };
    if (p.includes("/payment/status/")) {
      await pendingStatus;
      json = { booking_status: "CONFIRMED", payment_status: "PAID" };
    }
    if (p.includes("/payment/cancel/") && req.method() === "POST") {
      posts++;
      booking.booking_status = "cancelled";
      json = {
        booking_status: "CANCELLED",
        payment_status: "PAID",
        message: "Pembayaran tidak dikembalikan.",
      };
    }
    await route.fulfill({ json, headers });
  });
  await page.goto(base + "/account?section=active");
  await page.locator(".booking-cancel-action").click();
  await page.getByText("Riwayat", { exact: false }).first().click();
  await page.getByText("Tanpa pengembalian dana").waitFor();
  assert.equal(posts, 1);
  assert.equal(await page.locator(".booking-cancel-action").count(), 0);
  assert.doesNotMatch(await page.locator(".my-booking-amount").innerText(), /150/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.goto(base + "/account?section=history");
  await page.getByText("Tanpa pengembalian dana").waitFor();
  await page.evaluate((value) => sessionStorage.setItem("golfzon-pending-qris-v1", JSON.stringify(value)), {
    ...booking,
    booking_status: "confirmed",
    ownerId: "test",
    expires_at_client: Date.now() + 1800000,
    qr_image: "test",
    amount: 150000,
    booking: { date: "2035-01-01", duration: 1, slot: "10:00", room: "GDR", venue: "Wijaya" },
  });
  await page.goto(base + "/booking/payment/payment1");
  await page.locator(".qris-cancel-button").click();
  await page.locator(".qris-cancelled-dialog").waitFor();
  release();
  await page.waitForTimeout(350);
  assert.equal(posts, 2);
  assert.equal(await page.locator("#qris-success-title").count(), 0);
  assert.match(await page.locator(".qris-status-message").innerText(), /tidak dikembalikan/);
  await page.goto(base + "/booking?room=GDR&access=VIP&date=2035-01-01&slot=10:00&venue=wijaya");
  await page.locator(".booking-time-option.is-selected").waitFor();
  const duration = page.getByPlaceholder("Enter hours");
  await duration.fill("2");
  await duration.blur();
  await page.locator("#booking-availability-title").waitFor();
  assert.equal(await page.locator(".booking-time-option.is-selected").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS", width);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const width of [375, 1440]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});

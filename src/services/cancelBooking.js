import { t } from "../i18n/language.js";
export async function cancelBooking(api, orderId, paymentStatus) {
  if (!window.confirm(t("Batalkan pemesanan ini? Pembayaran yang sudah berhasil tidak dikembalikan.")))
    return null;
  const url = `/app/payment/cancel/${encodeURIComponent(orderId)}`;
  let data;
  try {
    ({ data } = await api.post(url, { accept_paid_without_refund: paymentStatus === "paid" }));
  } catch (error) {
    if (error.response?.data?.code !== "PAYMENT_CHANGED") throw error;
    if (!window.confirm(t("Pembayaran baru saja berhasil. Batalkan pemesanan tanpa pengembalian dana?")))
      return null;
    ({ data } = await api.post(url, { accept_paid_without_refund: true }));
  }
  window.dispatchEvent(new Event("golfzon:notifications-updated"));
  return data;
}

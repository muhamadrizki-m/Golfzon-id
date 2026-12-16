export async function cancelBooking(api, orderId) {
  if (!window.confirm("Batalkan booking ini? Pembayaran yang sudah berhasil tidak dikembalikan."))
    return null;
  const { data } = await api.post(`/app/payment/cancel/${encodeURIComponent(orderId)}`);
  window.dispatchEvent(new Event("golfzon:notifications-updated"));
  return data;
}

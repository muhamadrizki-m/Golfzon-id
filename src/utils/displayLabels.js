import { getLocale, t } from "../i18n/language.js";
const paymentLabels = {
  unpaid: "Belum dibayar",
  pending: "Menunggu pembayaran",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
  failed: "Gagal",
};

const supportTerms = {
  "general information general inquiry": "Pertanyaan umum",
  "general information": "Informasi umum",
  "general inquiry": "pertanyaan umum",
  "customer service": "Layanan Pelanggan",
  "golfzon assist": "Asisten GOLFZON",
  "our facility": "Fasilitas",
  "price details": "Rincian harga",
  "my booking": "Pemesanan Saya",
  "contact us": "Hubungi Kami",
  "my account": "Akun Saya",
  "help desk": "Pusat Bantuan",
  "check-in": "lapor hadir",
  "check-out": "lapor selesai",
  "no-show": "tidak hadir",
  booking: "pemesanan",
  outlet: "cabang",
  room: "ruangan",
  refund: "pengembalian dana",
  password: "kata sandi",
  login: "masuk",
  slot: "jadwal",
};

const supportPattern = new RegExp("\\b(?:" + Object.keys(supportTerms).join("|") + ")\\b", "gi");

export function paymentStatusLabel(status) {
  const key = String(status ?? "").toLowerCase();
  return Object.hasOwn(paymentLabels, key) ? paymentLabels[key] : "Status belum tersedia";
}

export function roomLabel(name) {
  if (getLocale() === "en-GB") return t(name);
  return name
    ?.replace(/\bVIP Room\b/gi, "Ruang VIP")
    .replace(/\bOpen Bay\b/gi, "Area Terbuka")
    .replace(/\bPrivate Room\b/gi, "Ruang Privat")
    .replace(/\bStandard Room\b/gi, "Ruang Standar")
    .replace(/\bRoom\b/gi, "Ruang")
    .replace(/\bBay\b/gi, "Area");
}

export function supportText(text) {
  return text?.replace(supportPattern, (term) => {
    const translation = supportTerms[term.toLowerCase()];
    return term[0] === term[0].toUpperCase() ? translation[0].toUpperCase() + translation.slice(1) : translation;
  });
}

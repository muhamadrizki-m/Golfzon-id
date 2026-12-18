import { assetUrl } from "../config/assets.js";

const FACILITIES = [
  {
    id: "simulator-jakarta",
    title: "Sesi simulator GOLFZON",
    category: "Simulator dalam ruangan",
    spaceType: "Ruang VIP",
    outlet: "GOLFZON Jakarta",
    image: assetUrl("facilities/golfzon-lounge.webp"),
    description:
      "Nikmati sesi golf dalam ruangan dengan simulator GOLFZON. Pilih tanggal dan jam kunjungan yang tersedia.",
    duration: "Sesuai kebijakan cabang",
    price: "Belum tersedia",
    capacity: "Maksimal 6 orang",
    details: [
      { icon: "clock", label: "Sesi fleksibel" },
      { icon: "people", label: "Maks. 6 orang" },
      { icon: "indoor", label: "Dalam ruangan" },
      { icon: "simulator", label: "Simulator golf" },
    ],
  },
];

export function getFacilityById(id) {
  return FACILITIES.find((facility) => facility.id === id) ?? null;
}

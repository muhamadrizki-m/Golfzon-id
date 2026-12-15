import { assetUrl } from "../config/assets.js";

export const FACILITIES = [
  {
    id: "simulator-jakarta",
    title: "Sesi simulator GOLFZON",
    category: "Simulator indoor",
    spaceType: "VIP Room",
    outlet: "GOLFZON Jakarta",
    image: assetUrl("facilities/golfzon-lounge.webp"),
    description:
      "Nikmati sesi golf indoor dengan simulator GOLFZON. Pilih tanggal dan jam kunjungan yang tersedia.",
    duration: "Sesuai kebijakan outlet",
    price: "Belum tersedia",
    capacity: "Maksimal 6 orang",
    details: [
      { icon: "clock", label: "Sesi fleksibel" },
      { icon: "people", label: "Maks. 6 orang" },
      { icon: "indoor", label: "Indoor" },
      { icon: "simulator", label: "Golf simulator" },
    ],
  },
];

export function getFacilityById(id) {
  return FACILITIES.find((facility) => facility.id === id) ?? null;
}

import { t, useLanguage } from "../../i18n/language.js";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../../styles/JakartaLocationMap.css";

export default function JakartaLocationMap({ locations }) {
  const language = useLanguage();
  const mapElement = useRef(null);

  useEffect(() => {
    if (!mapElement.current) return;
    const mapsLabel = language === "en" ? "Open in Google Maps" : "Buka di Google Maps";

    const map = L.map(mapElement.current, { scrollWheelZoom: false });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);

    const markers = locations.map((location) => {
      const [latitude, longitude] = location.coordinates;
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

      return L.marker(location.coordinates)
        .addTo(map)
        .bindPopup(
          `<strong>${location.name}</strong><br>${location.address}<br><a href="${directionsUrl}" target="_blank" rel="noopener noreferrer">${mapsLabel}</a>`,
        );
    });

    map.fitBounds(L.featureGroup(markers).getBounds().pad(0.2));

    return () => map.remove();
  }, [locations, language]);

  return (
    <div className="public-home-footer-map">
      <div
        className="public-home-leaflet-map"
        ref={mapElement}
        aria-label={t("Peta interaktif lokasi Golfzon di Jakarta")}
      />
    </div>
  );
}

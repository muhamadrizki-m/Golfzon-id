import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../../styles/JakartaLocationMap.css";

export default function JakartaLocationMap({ locations }) {
  const mapElement = useRef(null);

  useEffect(() => {
    if (!mapElement.current) return;

    const map = L.map(mapElement.current, { scrollWheelZoom: false });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const markers = locations.map((location) => {
      const [latitude, longitude] = location.coordinates;
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

      return L.marker(location.coordinates)
        .addTo(map)
        .bindPopup(
          `<strong>${location.name}</strong><br>${location.address}<br><a href="${directionsUrl}" target="_blank" rel="noopener noreferrer">Buka di Google Maps</a>`,
        );
    });

    map.fitBounds(L.featureGroup(markers).getBounds().pad(0.2));

    return () => map.remove();
  }, [locations]);

  return (
    <div className="public-home-footer-map">
      <div
        className="public-home-leaflet-map"
        ref={mapElement}
        aria-label="Peta interaktif lokasi Golfzon di Jakarta"
      />
    </div>
  );
}

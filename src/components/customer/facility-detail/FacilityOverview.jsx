import { t, useLanguage } from "../../../i18n/language.js";
import "../../../styles/FacilityOverview.css";

const FEATURE_ICONS = {
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20m1-13a3 3 0 0 1 0 5.8m1.5 2.5a4.5 4.5 0 0 1 2.5 4V20" />
    </>
  ),
  indoor: (
    <>
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" />
      <path d="M9 21v-7h6v7" />
    </>
  ),
  simulator: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 1v4m0 14v4M1 12h4m14 0h4" />
    </>
  ),
};

export default function FacilityOverview({ facility }) {
  useLanguage();
  return (
    <>
      <section className="facility-overview" aria-labelledby="facility-title">
        <div className="facility-overview-heading">
          <div>
            <p>
              {t(facility.spaceType)} · {facility.outlet}
            </p>
            <h1 id="facility-title">{t(facility.title)}</h1>
          </div>
          <span className="facility-overview-rating">{t("Ulasan belum tersedia")}</span>
        </div>
        <ul aria-label={t("Fasilitas yang tersedia")} className="facility-overview-features">
          {facility.details.map((detail) => (
            <li key={detail.label}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.6"
              >
                {FEATURE_ICONS[detail.icon]}
              </svg>
              <strong>{t(detail.label)}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="facility-about" aria-labelledby="facility-about-title">
        <h2 id="facility-about-title">{t("Tentang fasilitas")}</h2>
        <p>{t(facility.description)}</p>
      </section>
    </>
  );
}

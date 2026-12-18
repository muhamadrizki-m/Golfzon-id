import { t, useLanguage } from "../../../i18n/language.js";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import FacilityGallery from "../../../components/customer/facility-detail/FacilityGallery.jsx";
import FacilityOverview from "../../../components/customer/facility-detail/FacilityOverview.jsx";
import VisitScheduler from "../../../components/customer/facility-detail/VisitScheduler.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import { getFacilityById } from "../../../data/facilities.js";
import "../../../styles/FacilityDetail.css";

export default function FacilityDetail() {
  const language = useLanguage();
  const { id } = useParams();
  const facility = getFacilityById(id);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("facility-detail-body");
    document.title = facility ? `${t(facility.title)} | GOLFZON ID` : t("Fasilitas tidak ditemukan | GOLFZON ID");
    return () => {
      document.body.classList.remove("facility-detail-body");
      document.title = previousTitle;
    };
  }, [facility, language]);

  if (!facility) {
    return (
      <main className="facility-detail-not-found">
        <h1>{t("Fasilitas tidak ditemukan")}</h1>
        <Link to="/">{t("Kembali ke daftar fasilitas")}</Link>
      </main>
    );
  }

  return (
    <div className="facility-detail-page">
      <NavbarDashboardCustomer />
      <main className="facility-detail-main">
        <Link className="facility-detail-back" to="/">
          {t("← Kembali ke fasilitas")}
        </Link>
        <div className="facility-detail-layout">
          <section aria-label={t("Informasi fasilitas")} className="facility-detail-content">
            <FacilityGallery image={facility.image} title={t(facility.title)} outlet={facility.outlet} />
            <FacilityOverview facility={facility} />
          </section>
          <VisitScheduler />
        </div>
      </main>
    </div>
  );
}

import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import FacilityGallery from "../../../components/customer/facility-detail/FacilityGallery.jsx";
import FacilityOverview from "../../../components/customer/facility-detail/FacilityOverview.jsx";
import VisitScheduler from "../../../components/customer/facility-detail/VisitScheduler.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import { getFacilityById } from "../../../data/facilities.js";
import "../../../styles/FacilityDetail.css";

export default function FacilityDetail() {
  const { id } = useParams();
  const facility = getFacilityById(id);

  useEffect(() => {
    const previousTitle = document.title;
    document.body.classList.add("facility-detail-body");
    document.title = facility ? `${facility.title} | GOLFZON ID` : "Fasilitas tidak ditemukan | GOLFZON ID";
    return () => {
      document.body.classList.remove("facility-detail-body");
      document.title = previousTitle;
    };
  }, [facility]);

  if (!facility) {
    return (
      <main className="facility-detail-not-found">
        <h1>Fasilitas tidak ditemukan</h1>
        <Link to="/">Kembali ke daftar fasilitas</Link>
      </main>
    );
  }

  return (
    <div className="facility-detail-page">
      <NavbarDashboardCustomer />
      <main className="facility-detail-main">
        <Link className="facility-detail-back" to="/">
          ← Kembali ke fasilitas
        </Link>
        <div className="facility-detail-layout">
          <section aria-label="Informasi fasilitas" className="facility-detail-content">
            <FacilityGallery image={facility.image} title={facility.title} outlet={facility.outlet} />
            <FacilityOverview facility={facility} />
          </section>
          <VisitScheduler />
        </div>
      </main>
    </div>
  );
}

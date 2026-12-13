
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import BookingPage from "./pages/booking/Booking.jsx";
import AccountPage from "./pages/customer/account/AccountPage.jsx";
import CsDashboard from "./pages/cs-dashboard/CsDashboard.jsx";
import DashboardCustomer from "./pages/customer/dashboard/DashboardCustomer.jsx";
import FacilityDetail from "./pages/customer/facility/FacilityDetail.jsx";
import OurFacility from "./pages/customer/facility/OurFacility.jsx";
import ContactUs from "./pages/support/ContactUs.jsx";
import HelpDesk from "./pages/support/HelpDesk.jsx";
import PublicHome from "./pages/public-home/PublicHome.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicHome />} path="/" />
          <Route element={<PublicHome initialAuthMode="login" />} path="/login" />
          <Route element={<PublicHome initialAuthMode="register" />} path="/register" />
          <Route element={<OurFacility />} path="/our-facility" />
          <Route element={<HelpDesk />} path="/help-desk" />
          <Route element={<ContactUs />} path="/contact-us" />
          <Route element={<CsDashboard />} path="/cs/dashboard" />
          <Route element={<FacilityDetail />} path="/facility/:id" />
          <Route element={<RequireAuth><DashboardCustomer /></RequireAuth>} path="/dashboard" />
          <Route element={<RequireAuth><BookingPage /></RequireAuth>} path="/booking/payment" />
          <Route element={<RequireAuth><BookingPage /></RequireAuth>} path="/booking" />
          <Route element={<RequireAuth><AccountPage /></RequireAuth>} path="/account" />
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

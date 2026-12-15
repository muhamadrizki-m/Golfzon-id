import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import BookingPage from "./pages/booking/Booking.jsx";
import AccountPage from "./pages/customer/account/AccountPage.jsx";
import MyBookingPage from "./pages/customer/my-booking/MyBookingPage.jsx";
import NotificationsPage from "./pages/customer/notifications/NotificationsPage.jsx";
import FacilityDetail from "./pages/customer/facility/FacilityDetail.jsx";
import OurFacility from "./pages/customer/facility/OurFacility.jsx";
import CsDashboard from "./pages/cs-dashboard/CsDashboard.jsx";
import ContactUs from "./pages/support/ContactUs.jsx";
import HelpDesk from "./pages/support/HelpDesk.jsx";
import PublicHome from "./pages/public-home/PublicHome.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route element={<PublicHome />} path="/" />
          <Route element={<PublicHome initialAuthMode="login" />} path="/login" />
          <Route element={<PublicHome initialAuthMode="register" />} path="/register" />
          <Route element={<OurFacility />} path="/our-facility" />
          <Route element={<HelpDesk />} path="/help-desk" />
          <Route element={<ContactUs />} path="/contact-us" />
          <Route element={<CsDashboard />} path="/cs/dashboard" />
          <Route element={<FacilityDetail />} path="/facility/:id" />
          <Route element={<RequireAuth><BookingPage /></RequireAuth>} path="/booking/payment/:paymentUid" />
          <Route element={<RequireAuth><BookingPage /></RequireAuth>} path="/booking" />
          <Route element={<RequireAuth><AccountPage /></RequireAuth>} path="/account" />
          <Route element={<MyBookingPage />} path="/my-booking" />
          <Route element={<NotificationsPage />} path="/notifications" />
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

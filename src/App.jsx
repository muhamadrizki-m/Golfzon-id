import { t, useLanguage } from "./i18n/language.js";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import PublicHome from "./pages/public-home/PublicHome.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";
import AuthNotice from "./components/auth/AuthNotice.jsx";

const BookingPage = lazy(() => import("./pages/booking/Booking.jsx"));
const AccountPage = lazy(() => import("./pages/customer/account/AccountPage.jsx"));
const MyBookingPage = lazy(() => import("./pages/customer/my-booking/MyBookingPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/customer/notifications/NotificationsPage.jsx"));
const FacilityDetail = lazy(() => import("./pages/customer/facility/FacilityDetail.jsx"));
const OurFacility = lazy(() => import("./pages/customer/facility/OurFacility.jsx"));
const CsDashboard = lazy(() => import("./pages/cs-dashboard/CsDashboard.jsx"));
const ContactUs = lazy(() => import("./pages/support/ContactUs.jsx"));
const HelpDesk = lazy(() => import("./pages/support/HelpDesk.jsx"));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  useLanguage();
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<p role="status">{t("Memuat halaman…")}</p>}>
          <Routes>
            <Route element={<PublicHome />} path="/" />
            <Route element={<PublicHome />} path="/dashboard" />
            <Route element={<PublicHome initialAuthMode="login" />} path="/login" />
            <Route element={<PublicHome initialAuthMode="register" />} path="/register" />
            <Route element={<OurFacility />} path="/our-facility" />
            <Route element={<HelpDesk />} path="/help-desk" />
            <Route element={<ContactUs />} path="/contact-us" />
            <Route element={<CsDashboard />} path="/cs/dashboard" />
            <Route element={<FacilityDetail />} path="/facility/:id" />
            <Route
              element={
                <RequireAuth>
                  <BookingPage />
                </RequireAuth>
              }
              path="/booking/payment/:paymentUid"
            />
            <Route
              element={
                <RequireAuth>
                  <BookingPage />
                </RequireAuth>
              }
              path="/booking"
            />
            <Route
              element={
                <RequireAuth>
                  <AccountPage />
                </RequireAuth>
              }
              path="/account"
            />
            <Route element={<MyBookingPage />} path="/my-booking" />
            <Route element={<NotificationsPage />} path="/notifications" />
            <Route element={<Navigate replace to="/" />} path="*" />
          </Routes>
        </Suspense>
        <AuthNotice />
      </BrowserRouter>
    </AuthProvider>
  );
}

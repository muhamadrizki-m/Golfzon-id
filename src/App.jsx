
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/auth/login/Login.jsx";
import Register from "./pages/auth/register/Register.jsx";
import BookingPage from "./pages/booking/Booking.jsx";
import DashboardCustomer from "./pages/customer/dashboard/DashboardCustomer.jsx";
import FacilityDetail from "./pages/customer/facility/FacilityDetail.jsx";
import OurFacility from "./pages/customer/facility/OurFacility.jsx";
import PublicHome from "./pages/public-home/PublicHome.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicHome />} path="/" />
          <Route element={<Login />} path="/login" />
          <Route element={<Register />} path="/register" />
          <Route element={<OurFacility />} path="/our-facility" />
          <Route element={<FacilityDetail />} path="/facility/:id" />
          <Route element={<RequireAuth><DashboardCustomer /></RequireAuth>} path="/dashboard" />
          <Route element={<RequireAuth><BookingPage /></RequireAuth>} path="/booking" />
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/auth/login/Login.jsx";
import Register from "./pages/auth/register/Register.jsx";
import BookingPage from "./pages/booking/Booking.jsx";
import DashboardCustomer from "./pages/customer/dashboard/DashboardCustomer.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Login />} path="/" />
        <Route element={<Register />} path="/register" />
        <Route element={<DashboardCustomer />} path="/dashboard" />
        <Route element={<BookingPage />} path="/booking" />
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </BrowserRouter>
  );
}

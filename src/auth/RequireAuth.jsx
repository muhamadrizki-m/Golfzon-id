import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth.js";

export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <main className="auth-session-check">Memeriksa sesi…</main>;
  if (!user) return <Navigate replace state={{ from: location }} to="/login" />;
  return children;
}

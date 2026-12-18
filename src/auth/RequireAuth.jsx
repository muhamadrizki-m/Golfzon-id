import { t, useLanguage } from "../i18n/language.js";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth.js";

export default function RequireAuth({ children }) {
  useLanguage();
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <main className="auth-session-check">{t("Memeriksa sesi…")}</main>;
  if (!user) return <Navigate replace state={{ from: location }} to="/login" />;
  return children;
}

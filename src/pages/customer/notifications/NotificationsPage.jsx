import { t, useLanguage, getLocale } from "../../../i18n/language.js";
import { supportText } from "../../../utils/displayLabels.js";
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../../auth/useAuth.js";
import GuestAccessPrompt from "../../../components/customer/GuestAccessPrompt.jsx";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import { API_BASE_URL } from "../../../config/api.js";
import "./NotificationsPage.css";

const notificationsApi = axios.create({ baseURL: API_BASE_URL, timeout: 20000, withCredentials: true });

function formatNotificationDate(value) {
  if (!value) return t("Baru saja");
  return new Intl.DateTimeFormat(getLocale(), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function NotificationsPage() {
  useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingRead, setMarkingRead] = useState(false);

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const { data } = await notificationsApi.get("/app/notifications");
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Notifikasi belum dapat dimuat. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void loadNotifications();
    const refreshInterval = window.setInterval(() => {
      void loadNotifications({ silent: true });
    }, 30_000);
    window.addEventListener("golfzon:notifications-updated", loadNotifications);
    return () => {
      window.clearInterval(refreshInterval);
      window.removeEventListener("golfzon:notifications-updated", loadNotifications);
    };
  }, [authLoading, loadNotifications, user]);

  async function markAllRead() {
    setMarkingRead(true);
    try {
      await notificationsApi.patch("/app/notifications/read");
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || readAt })));
      window.dispatchEvent(new Event("golfzon:notifications-updated"));
    } catch {
      setError("Notifikasi belum dapat diperbarui. Coba lagi.");
    } finally {
      setMarkingRead(false);
    }
  }

  const unreadCount = notifications.filter((item) => !item.read_at).length;

  return (
    <div className="notifications-page">
      <NavbarDashboardCustomer />
      <main className="notifications-page-main">
        {!authLoading && !user ? (
          <GuestAccessPrompt
            description={t("Masuk atau daftar agar tidak ketinggalan pengingat pemesanan kamu.")}
            title={t("Jangan lewatkan pengingat penting!")}
          />
        ) : loading ? (
          <section aria-live="polite" className="notifications-empty-state">
            {t("Memuat notifikasi…")}
          </section>
        ) : error && !notifications.length ? (
          <section className="notifications-empty-state" role="alert">
            <h2>{t("Notifikasi belum dapat dimuat")}</h2>
            <p>{t(error)}</p>
            <button className="notifications-retry" onClick={loadNotifications} type="button">
              {t("Coba lagi")}
            </button>
          </section>
        ) : notifications.length ? (
          <section aria-label={t("Daftar notifikasi")} className="notifications-inbox">
            <div className="notifications-inbox-heading">
              <div>
                <p>{t("KOTAK MASUK")}</p>
                <h1>{t("Notifikasi")}</h1>
              </div>
              {unreadCount > 0 && (
                <button disabled={markingRead} onClick={markAllRead} type="button">
                  {markingRead ? t("Memperbarui…") : t("Tandai semua dibaca")}
                </button>
              )}
            </div>
            {error && (
              <p className="notifications-inline-error" role="alert">
                {t(error)}
              </p>
            )}
            <div className="notifications-list">
              {notifications.map((item) => (
                <article
                  className={`notification-card${item.read_at ? " is-read" : " is-unread"}`}
                  key={item.notification_uuid}
                >
                  <span aria-hidden="true" className="notification-card-icon">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div className="notification-card-copy">
                    <div className="notification-card-title-row">
                      <h2>{t(supportText(item.title))}</h2>
                      <time>{formatNotificationDate(item.created_at)}</time>
                    </div>
                    <p>{t(supportText(item.message))}</p>
                    {item.booking_code && (
                      <span className="notification-booking-code">
                        {t("Kode pemesanan:")} <strong>{item.booking_code}</strong>
                      </span>
                    )}
                  </div>
                  {!item.read_at && <span aria-label={t("Belum dibaca")} className="notification-unread-dot" />}
                </article>
              ))}
            </div>
          </section>
        ) : (
          <section aria-label={t("Daftar notifikasi")} className="notifications-empty-state">
            <span aria-hidden="true" className="notifications-empty-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h2>{t("Belum ada notifikasi")}</h2>
            <p>{t("Pengingat pemesanan akan muncul di sini, termasuk 10 menit sebelum jadwal bermain.")}</p>
          </section>
        )}
      </main>
    </div>
  );
}

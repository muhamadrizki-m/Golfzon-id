import LanguageSwitch from "../../components/customer/LanguageSwitch.jsx";
import { t, useLanguage, getLocale } from "../../i18n/language.js";
import { supportText } from "../../utils/displayLabels.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUp,
  faArrowRightFromBracket,
  faCircleInfo,
  faGlobe,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { supportApi } from "../../services/supportApi.js";
import {
  isSupportRealtimeConfigured,
  subscribeToSupportInbox,
  subscribeToSupportTicket,
} from "../../services/supportRealtime.js";
import "../../styles/CsDashboard.css";

const TOKEN_KEY = "golfzon-cs-agent-token";
const statusLabels = { open: "Menunggu respons", in_progress: "Sedang ditangani", resolved: "Selesai" };

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(getLocale(), {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(getLocale(), {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function CsDashboard() {
  useLanguage();
  const [token, setToken] = useState(() => window.sessionStorage.getItem(TOKEN_KEY) || "");
  const [authenticated, setAuthenticated] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [draftToken, setDraftToken] = useState("");
  const [draft, setDraft] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showInfo, setShowInfo] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const transcriptRef = useRef(null);
  const composerRef = useRef(null);

  const refreshQueue = useCallback(
    async (agentToken = token) => {
      const response = await supportApi.getCsTickets(agentToken);
      setTickets(response.tickets || []);
      setAuthenticated(true);
      setError("");
      return response.tickets || [];
    },
    [token],
  );

  const refreshTicket = useCallback(
    async (ticketId = selectedId, agentToken = token) => {
      if (!ticketId) return;
      const response = await supportApi.getCsTicket(agentToken, ticketId);
      setSelectedTicket(response.ticket);
    },
    [selectedId, token],
  );

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    supportApi
      .getCsTickets(token)
      .then((response) => {
        if (!active) return;
        const nextTickets = response.tickets || [];
        setTickets(nextTickets);
        setSelectedId((current) => current || nextTickets[0]?.ticket_id || "");
        setAuthenticated(true);
        setError("");
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError.message);
        setAuthenticated(false);
        window.sessionStorage.removeItem(TOKEN_KEY);
        setToken("");
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!authenticated || !token) return undefined;
    const refresh = (payload) => {
      void refreshQueue().catch((loadError) => setError(loadError.message));
      if (payload?.ticket_id === selectedId)
        void refreshTicket(selectedId).catch((loadError) => setError(loadError.message));
    };
    const stopRealtime = subscribeToSupportInbox(refresh);
    const interval = window.setInterval(
      () => {
        void refreshQueue().catch((loadError) => setError(loadError.message));
        if (!isSupportRealtimeConfigured && selectedId)
          void refreshTicket(selectedId).catch((loadError) => setError(loadError.message));
      },
      isSupportRealtimeConfigured ? 30000 : 5000,
    );
    return () => {
      stopRealtime();
      window.clearInterval(interval);
    };
  }, [authenticated, refreshQueue, refreshTicket, selectedId, token]);

  useEffect(() => {
    if (!selectedId || !authenticated) {
      setSelectedTicket(null);
      return undefined;
    }
    let active = true;
    supportApi
      .getCsTicket(token, selectedId)
      .then((response) => {
        if (active) setSelectedTicket(response.ticket);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      });
    const stopRealtime = subscribeToSupportTicket(selectedId, (payload) => {
      if (payload?.ticket_id === selectedId)
        void refreshTicket(selectedId).catch((loadError) => setError(loadError.message));
    });
    return () => {
      active = false;
      stopRealtime();
    };
  }, [authenticated, refreshTicket, selectedId, token]);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [selectedTicket?.transcript?.length, selectedId]);

  const filteredTickets = useMemo(
    () =>
      tickets.filter((ticket) => {
        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "ongoing" && ticket.status !== "resolved") ||
          (statusFilter === "closed" && ticket.status === "resolved");
        return matchesStatus;
      }),
    [statusFilter, tickets],
  );

  async function signIn(event) {
    event.preventDefault();
    const candidate = draftToken.trim();
    if (!candidate) return;
    setBusy(true);
    setError("");
    try {
      const response = await supportApi.getCsTickets(candidate);
      window.sessionStorage.setItem(TOKEN_KEY, candidate);
      setToken(candidate);
      setTickets(response.tickets || []);
      setAuthenticated(true);
      setSelectedId(response.tickets?.[0]?.ticket_id || "");
      setDraftToken("");
    } catch (signInError) {
      setError(signInError.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    window.sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setAuthenticated(false);
    setTickets([]);
    setSelectedId("");
    setSelectedTicket(null);
  }

  async function sendReply(event) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !selectedId || busy) return;
    setBusy(true);
    setError("");
    try {
      await supportApi.appendCsMessage(token, selectedId, message);
      setDraft("");
      await Promise.all([refreshQueue(), refreshTicket(selectedId)]);
      composerRef.current?.focus();
    } catch (sendError) {
      setError(sendError.message || "Pesan belum terkirim. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status) {
    if (!selectedId) return;
    setBusy(true);
    setError("");
    try {
      await supportApi.updateCsTicketStatus(token, selectedId, status);
      await Promise.all([refreshQueue(), refreshTicket(selectedId)]);
    } catch (statusError) {
      setError(statusError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <main className="cs-dashboard cs-dashboard-login">
        <div className="dashboard-language"><LanguageSwitch /></div>
        <section className="cs-login-card">
          <img alt="GOLFZON" src="/golfzon-logo.svg" />
          <p className="cs-eyebrow">{t("Layanan Pelanggan")}</p>
          <h1>{t("Panel Layanan Pelanggan")}</h1>
          <p>{t("Masuk menggunakan token agen Layanan Pelanggan.")}</p>
          <form onSubmit={signIn}>
            <label htmlFor="cs-agent-token">{t("Token agen")}</label>
            <input
              autoComplete="current-password"
              id="cs-agent-token"
              onChange={(event) => setDraftToken(event.target.value)}
              placeholder={t("Masukkan token CS")}
              required
              type="password"
              value={draftToken}
            />
            <button disabled={busy} type="submit">
              {busy ? t("Memeriksa…") : t("Masuk ke panel")}
            </button>
          </form>
          {error && (
            <p className="cs-error" role="alert">
              {t(error)}
            </p>
          )}
          <small>{t("Akses ini hanya untuk tim Layanan Pelanggan.")}</small>
        </section>
      </main>
    );
  }

  return (
    <main className="cs-dashboard cs-room-chat">
      <section className="cs-inbox-panel">
        <header className="cs-inbox-heading">
          <h1>{t("Kotak Masuk")}</h1>
          <LanguageSwitch />
          <button
            aria-label={t("Keluar dari panel")}
            className="cs-signout"
            onClick={signOut}
            title={t("Keluar")}
            type="button"
          >
            <FontAwesomeIcon icon={faArrowRightFromBracket} />
          </button>
        </header>
        <nav aria-label={t("Filter tiket")} className="cs-status-filters">
          {[
            { key: "all", label: t("Semua") },
            { key: "ongoing", label: t("Berlangsung") },
            { key: "closed", label: t("Selesai") },
          ].map((filter) => (
            <button
              aria-pressed={statusFilter === filter.key}
              className={statusFilter === filter.key ? "is-active" : ""}
              key={filter.key}
              onClick={() => setStatusFilter(filter.key)}
              type="button"
            >
              {t(filter.label)}
            </button>
          ))}
        </nav>
        {error && (
          <p className="cs-error cs-room-error" role="alert">
            {t(error)}
          </p>
        )}
        <div className="cs-ticket-list-items">
          {filteredTickets.map((ticket) => (
            <button
              aria-pressed={selectedId === ticket.ticket_id}
              className={`cs-ticket-list-item${selectedId === ticket.ticket_id ? " is-selected" : ""}`}
              key={ticket.ticket_id}
              onClick={() => {
                setSelectedId(ticket.ticket_id);
                setShowInfo(false);
              }}
              type="button"
            >
              <span aria-hidden="true" className="cs-ticket-avatar">
                <FontAwesomeIcon icon={faGlobe} />
              </span>
              <span className="cs-ticket-list-copy">
                <span className="cs-ticket-list-item-top">
                  <span className={`cs-status cs-status--${ticket.status}`}>
                    {t(statusLabels[ticket.status])}
                  </span>
                  <span className="cs-case-id">{t("ID tiket")} {ticket.ticket_code}</span>
                  <time>{formatDate(ticket.updated_at)}</time>
                </span>
                <strong className="cs-ticket-list-title">
                  {t(supportText(ticket.issue_category)) || t("Informasi umum")} {ticket.issue_summary}
                </strong>
                <span className="cs-ticket-list-summary">
                  {ticket.latest_message || ticket.issue_summary}
                </span>
              </span>
            </button>
          ))}
          {!filteredTickets.length && (
            <div className="cs-empty-state">
              <span>{t("Belum ada percakapan")}</span>
              <p>{t("Tiket bantuan pelanggan akan muncul di sini.")}</p>
            </div>
          )}
        </div>
        <a className="cs-contact-card" href="/contact-us">
          <strong>{t("Masih ada pertanyaan?")}</strong>
          <span>{t("Kunjungi halaman Hubungi Kami")}</span>
          <b aria-hidden="true">›</b>
        </a>
      </section>

      <section aria-label={t("Ruang chat tiket")} className="cs-chat-panel">
        {selectedTicket ? (
          <>
            <header className="cs-room-header">
              <div>
                <h2>
                  {t(supportText(selectedTicket.issue_category))}{" "}
                  {selectedTicket.issue_summary ? `· ${selectedTicket.issue_summary}` : ""}
                </h2>
                <span>{t("ID tiket")} {selectedTicket.ticket_code}</span>
              </div>
              <div className="cs-room-header-actions">
                <select
                  aria-label={t("Status tiket")}
                  disabled={busy}
                  onChange={(event) => changeStatus(event.target.value)}
                  value={selectedTicket.status}
                >
                  <option value="open">{t("Menunggu respons")}</option>
                  <option value="in_progress">{t("Sedang ditangani")}</option>
                  <option value="resolved">{t("Selesai")}</option>
                </select>
                <button
                  aria-label={t("Informasi tiket")}
                  aria-pressed={showInfo}
                  className="cs-info-button"
                  onClick={() => setShowInfo((current) => !current)}
                  type="button"
                >
                  <FontAwesomeIcon icon={faCircleInfo} />
                </button>
              </div>
            </header>
            {showInfo && (
              <aside className="cs-ticket-info">
                <strong>{t("Detail percakapan")}</strong>
                <span>{selectedTicket.customer_name || t("Pelanggan")}</span>
                <span>{selectedTicket.customer_email || t("Email tidak tersedia")}</span>
                <span>{t("Dibuat")} {formatDate(selectedTicket.created_at)}</span>
              </aside>
            )}
            <div aria-live="polite" className="cs-chat-transcript" ref={transcriptRef} role="log">
              {(selectedTicket.transcript || []).map((message, index) => {
                const sender = message.sender === "user" ? "customer" : message.sender;
                return (
                  <article
                    className={`cs-chat-message cs-chat-message--${sender}`}
                    key={`${message.id || "message"}-${index}`}
                  >
                    {sender !== "customer" && (
                      <strong>
                        {t(supportText(message.sender_name)) || (sender === "agent" ? t("Layanan Pelanggan") : t("Asisten GOLFZON"))}
                      </strong>
                    )}
                    <p>{message.sender === "user" ? message.text : t(message.text)}</p>
                    <time>{formatTime(message.created_at)}</time>
                  </article>
                );
              })}
              {!selectedTicket.transcript?.length && (
                <div className="cs-empty-state">
                  <span>{t("Belum ada pesan")}</span>
                </div>
              )}
            </div>
            <form className="cs-chat-composer" onSubmit={sendReply}>
              <button
                aria-label={t("Tambah lampiran")}
                className="cs-attach-button"
                disabled
                title={t("Lampiran belum tersedia")}
                type="button"
              >
                <FontAwesomeIcon icon={faPlus} />
              </button>
              <textarea
                aria-label={t("Tulis balasan")}
                maxLength={6000}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={t("Ketik pesan di sini…")}
                ref={composerRef}
                rows={1}
                value={draft}
              />
              <button
                aria-label={t("Kirim balasan")}
                className="cs-send-button"
                disabled={busy || !draft.trim() || selectedTicket.status === "resolved"}
                type="submit"
              >
                <FontAwesomeIcon icon={faArrowUp} />
              </button>
            </form>
          </>
        ) : (
          <div className="cs-no-ticket">
            <span>✦</span>
            <h2>{t("Pilih percakapan")}</h2>
            <p>{t("Pilih tiket dari kotak masuk untuk membaca pesan dan membalas pelanggan.")}</p>
          </div>
        )}
      </section>
    </main>
  );
}

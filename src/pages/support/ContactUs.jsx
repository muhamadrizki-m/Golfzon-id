import LanguageSwitch from "../../components/customer/LanguageSwitch.jsx";
import { t, useLanguage, getLocale } from "../../i18n/language.js";
import { supportText } from "../../utils/displayLabels.js";
import { Fragment, useEffect, useEffectEvent, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowUp,
  faCircleCheck,
  faCircleInfo,
  faGlobe,
  faPlus,
  faThumbsDown,
  faThumbsUp,
} from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import SupportLayout from "./SupportLayout.jsx";
import { supportApi } from "../../services/supportApi.js";
import { isSupportRealtimeConfigured, subscribeToSupportTicket } from "../../services/supportRealtime.js";

const ACTIVE_TICKET_KEY = "golfzon-support-active-ticket";
const TICKET_HISTORY_KEY = "golfzon-support-ticket-history";
const ticketStatusLabels = { open: "Menunggu balasan", in_progress: "Sedang ditangani", resolved: "Ditutup" };

function readStoredTicket() {
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(ACTIVE_TICKET_KEY) ||
        window.sessionStorage.getItem(ACTIVE_TICKET_KEY) ||
        "null",
    );
    return stored?.ticket_id ? stored : null;
  } catch {
    return null;
  }
}

function readTicketHistory() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(TICKET_HISTORY_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function mergeTickets(current, additions) {
  const merged = new Map(current.map((item) => [item.ticket_id, item]));
  additions.forEach((item) => merged.set(item.ticket_id, { ...merged.get(item.ticket_id), ...item }));
  return [...merged.values()].sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
}

function formatTicketDate(value) {
  if (!value) return "Baru saja";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Baru saja";
  return new Intl.DateTimeFormat(getLocale(), {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

const messageTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

function getMessageDate(message) {
  const value = message?.created_at ?? (typeof message?.id === "number" && message.id >= 1e12 ? message.id : null);
  if (value === null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toTicketMessage(message) {
  const isAgent = message.sender === "agent";
  const isSystem = message.sender === "system";
  return {
    id: isAgent ? `agent-${message.id}` : isSystem ? `system-${message.id}` : `ticket-${message.id}`,
    sender: isAgent ? "assistant" : message.sender,
    sender_name: isAgent
      ? "Layanan Pelanggan"
      : isSystem
        ? "GOLFZON"
        : message.sender === "assistant"
          ? "Asisten GOLFZON"
          : undefined,
    text: message.text,
    created_at: message.created_at,
  };
}

// Adds CS replies and automatic messages from the server that this device has not shown yet.
function withServerMessages(current, transcript = []) {
  const knownIds = new Set(
    current.flatMap((message) => {
      const id = String(message.id);
      return [id, id.replace(/^(agent|system)-/, "")];
    }),
  );
  const additions = transcript
    .filter(
      (message) =>
        (message.sender === "agent" || message.sender === "system") && !knownIds.has(String(message.id)),
    )
    .map(toTicketMessage);
  return additions.length ? [...current, ...additions] : current;
}

const CLOSURE_TEXT = {
  customer: (code) => `Anda telah menutup tiket ${code}.`,
  agent: (code) => `Tim Layanan Pelanggan telah menyelesaikan tiket ${code}.`,
};

// "Apakah Anda terbantu?" thumbs up / down for a closed ticket. The customer may change their answer.
function TicketRating({ ticket, onRate, onStartNew }) {
  useLanguage();
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState("");
  const questionId = `support-rating-question-${ticket.ticket_id}`;

  async function rate(value) {
    if (saving !== null || ticket.rating === value) return;
    setSaving(value);
    setError("");
    try {
      await onRate(value);
    } catch (failure) {
      setError(failure.message || "Penilaian belum tersimpan. Silakan coba lagi.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="support-rating-block">
      <p className="support-closed-question" id={questionId}>
        {typeof ticket.rating === "boolean" ? t("Penilaian Anda") : t("Apakah Anda terbantu?")}
      </p>
      <div aria-labelledby={questionId} className="support-rating" role="group">
        <button
          aria-pressed={ticket.rating === true}
          className={`support-rating-button support-rating-button--up${ticket.rating === true ? " is-selected" : ""}`}
          disabled={saving !== null}
          onClick={() => rate(true)}
          type="button"
        >
          <FontAwesomeIcon aria-hidden="true" icon={faThumbsUp} />
          {saving === true ? t("Menyimpan…") : t("Ya, terbantu")}
        </button>
        <button
          aria-pressed={ticket.rating === false}
          className={`support-rating-button support-rating-button--down${ticket.rating === false ? " is-selected" : ""}`}
          disabled={saving !== null}
          onClick={() => rate(false)}
          type="button"
        >
          <FontAwesomeIcon aria-hidden="true" icon={faThumbsDown} />
          {saving === false ? t("Menyimpan…") : t("Belum terbantu")}
        </button>
      </div>
      <p aria-live="polite" className={`support-rating-feedback${error ? " is-error" : ""}`} role="status">
        {error ||
          (ticket.rating === true
            ? t("Senang bisa membantu! Terima kasih atas penilaian Anda.")
            : ticket.rating === false
              ? t("Maaf kami belum bisa membantu sepenuhnya. Masukan Anda akan kami gunakan untuk menjadi lebih baik.")
              : "")}
      </p>
      <button className="support-closed-new" onClick={onStartNew} type="button">
        {t("Masih ada pertanyaan? Mulai percakapan baru")}
      </button>
    </div>
  );
}

// Fallback for tickets closed before automatic messages existed.
function TicketClosedCard({ ticket, onRate, onStartNew }) {
  useLanguage();
  const code = ticket.ticket_code || "ini";
  const closureText = (CLOSURE_TEXT[ticket.closed_by] || ((value) => `Tiket ${value} sudah ditutup.`))(code);
  return (
    <section aria-label={t("Tiket ditutup")} className="support-closed-card">
      <span aria-hidden="true" className="support-closed-icon">
        <FontAwesomeIcon icon={faCircleCheck} />
      </span>
      <h3>{t("Terima kasih sudah menghubungi kami!")}</h3>
      <p className="support-closed-text">{closureText}</p>
      <TicketRating onRate={onRate} onStartNew={onStartNew} ticket={ticket} />
    </section>
  );
}

export default function ContactUs() {
  useLanguage();
  const [messages, setMessages] = useState(() => {
    const saved = readStoredTicket();
    if (Array.isArray(saved?.messages) && saved.messages.length) return saved.messages;
    return [
      {
        id: 1,
        sender: "assistant",
        text: "Halo! Saya Asisten GOLFZON. Tanyakan apa saja tentang akun, fasilitas, pemesanan, atau pembayaran.",
      },
    ];
  });
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [ticket, setTicket] = useState(() => readStoredTicket());
  const [ticketHistory, setTicketHistory] = useState(() => {
    const saved = readTicketHistory();
    const active = readStoredTicket();
    return active?.ticket_id ? mergeTickets(saved, [{ ...active, transcript: active.messages }]) : saved;
  });
  const [startingNewConversation, setStartingNewConversation] = useState(false);
  const ticketHydratedRef = useRef(false);
  const [ticketCreating, setTicketCreating] = useState(false);
  const [ticketError, setTicketError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showTicketInfo, setShowTicketInfo] = useState(false);
  const [mobileView, setMobileView] = useState("chat");
  const layoutRef = useRef(null);
  const inboxHeadingRef = useRef(null);
  const roomTitleRef = useRef(null);

  useEffect(() => {
    const page = layoutRef.current?.closest(".support-contact-room-page");
    const viewport = window.visualViewport;
    if (!page || !viewport || mobileView !== "chat") return undefined;
    const mobile = window.matchMedia("(max-width: 760px)");
    function syncHeight() {
      if (mobile.matches) page.style.setProperty("--support-room-viewport-height", viewport.height + "px");
      else page.style.removeProperty("--support-room-viewport-height");
    }
    syncHeight();
    viewport.addEventListener("resize", syncHeight);
    mobile.addEventListener("change", syncHeight);
    return () => {
      viewport.removeEventListener("resize", syncHeight);
      mobile.removeEventListener("change", syncHeight);
      page.style.removeProperty("--support-room-viewport-height");
    };
  }, [mobileView]);

  function showMobileView(view) {
    setMobileView(view);
    if (!window.matchMedia("(max-width: 760px)").matches) return;
    const heading = view === "chat" ? roomTitleRef : inboxHeadingRef;
    window.requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  const messageListRef = useRef(null);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages, isTyping, mobileView]);

  useEffect(() => {
    if (!ticket) return;
    const savedTicket = { ...ticket, messages, transcript: messages };
    try {
      window.localStorage.setItem(ACTIVE_TICKET_KEY, JSON.stringify(savedTicket));
      const nextHistory = mergeTickets(readTicketHistory(), [savedTicket]);
      window.localStorage.setItem(TICKET_HISTORY_KEY, JSON.stringify(nextHistory));
      setTicketHistory(nextHistory);
    } catch {
      /* browser storage may be unavailable */
    }
  }, [ticket, messages]);

  useEffect(() => {
    if (!ticket) return undefined;
    let active = true;
    const shouldRestoreTranscript = !ticketHydratedRef.current;
    const syncTicketMessages = async () => {
      try {
        const response = await supportApi.getCustomerTicket(ticket.ticket_id, ticket.access_token);
        if (!active) return;
        if (shouldRestoreTranscript && !ticketHydratedRef.current) {
          setMessages((response.ticket.transcript || []).map(toTicketMessage));
          ticketHydratedRef.current = true;
        } else {
          setMessages((current) => withServerMessages(current, response.ticket.transcript));
        }
        setTicket((current) => {
          if (!current) return current;
          const serverTicket = response.ticket;
          if (
            current.ticket_code &&
            current.status === serverTicket.status &&
            current.closed_by === serverTicket.closed_by &&
            current.rating === serverTicket.rating
          )
            return current;
          return { ...current, ...serverTicket, access_token: current.access_token || null };
        });
      } catch {
        try {
          const { tickets = [] } = await supportApi.getMyTickets();
          if (!active) return;
          const serverTicket = tickets.find((item) => item.ticket_id === ticket.ticket_id);
          if (serverTicket) {
            setMessages((serverTicket.transcript || []).map(toTicketMessage));
            setTicket((current) =>
              current ? { ...current, ...serverTicket, access_token: current.access_token || null } : current,
            );
            ticketHydratedRef.current = true;
            setTicketError("");
            return;
          }
        } catch {
          /* keep the locally cached conversation visible */
        }
        if (active)
          setTicketError("Percakapan tersimpan. Koneksi ke server terputus.");
      }
    };
    const stopRealtime = subscribeToSupportTicket(ticket.ticket_id, syncTicketMessages);
    void syncTicketMessages();
    const interval = isSupportRealtimeConfigured ? null : window.setInterval(syncTicketMessages, 5000);
    return () => {
      active = false;
      stopRealtime();
      if (interval) window.clearInterval(interval);
    };
  }, [ticket]);

  const restoreLatestTicket = useEffectEvent((tickets, localTickets) => {
    if (!ticket && !startingNewConversation && tickets.length) {
      const saved = readStoredTicket();
      const selected = tickets[0];
      setTicket({
        ...selected,
        access_token:
          localTickets.find((item) => item.ticket_id === selected.ticket_id)?.access_token ||
          (saved?.ticket_id === selected.ticket_id ? saved.access_token : null),
      });
    }
  });

  useEffect(() => {
    let active = true;
    supportApi
      .getMyTickets()
      .then(({ tickets = [] }) => {
        if (!active) return;
        const localTickets = readTicketHistory();
        const merged = mergeTickets(
          localTickets,
          tickets.map((item) => ({
            ...item,
            access_token:
              localTickets.find((saved) => saved.ticket_id === item.ticket_id)?.access_token || null,
          })),
        );
        setTicketHistory(merged);
        try {
          window.localStorage.setItem(TICKET_HISTORY_KEY, JSON.stringify(merged));
        } catch {
          /* optional cache */
        }
        restoreLatestTicket(tickets, localTickets);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function selectTicket(historyTicket) {
    showMobileView("chat");
    if (window.matchMedia("(max-width: 760px)").matches) {
      setShowTicketInfo(false);
      if (historyTicket.ticket_id !== ticket?.ticket_id) setDraft("");
    }
    setStartingNewConversation(false);
    ticketHydratedRef.current = true;
    setTicket(historyTicket);
    const transcript = historyTicket.transcript || historyTicket.messages || [];
    setMessages(
      transcript.map((message) =>
        typeof message.id === "number" || /^(?:ticket|agent|system)-/.test(String(message.id))
          ? message
          : toTicketMessage(message),
      ),
    );
    setTicketError("");
  }

  async function closeTicket() {
    if (!ticket || ticket.status === "resolved") return;
    setTicketError("");
    try {
      const response = await supportApi.closeCustomerTicket(ticket.ticket_id, ticket.access_token);
      if (response.ticket?.transcript)
        setMessages((current) => withServerMessages(current, response.ticket.transcript));
      const now = new Date().toISOString();
      setTicket((current) =>
        current
          ? {
              ...current,
              status: "resolved",
              closed_by: response.ticket?.closed_by ?? "customer",
              closed_at: response.ticket?.closed_at ?? now,
              rating: response.ticket?.rating ?? null,
              updated_at: response.ticket?.updated_at ?? now,
            }
          : current,
      );
    } catch (error) {
      setTicketError(error.message || "Tiket belum dapat ditutup. Silakan coba lagi.");
    }
  }

  async function rateTicket(value) {
    if (!ticket) return;
    const response = await supportApi.rateCustomerTicket(ticket.ticket_id, ticket.access_token, value);
    setTicket((current) =>
      current?.ticket_id === ticket.ticket_id
        ? {
            ...current,
            rating: response.ticket?.rating ?? value,
            rated_at: response.ticket?.rated_at ?? new Date().toISOString(),
          }
        : current,
    );
  }

  function startNewConversation() {
    showMobileView("chat");
    if (window.matchMedia("(max-width: 760px)").matches) {
      setShowTicketInfo(false);
      setStatusFilter("all");
    }
    setStartingNewConversation(true);
    ticketHydratedRef.current = false;
    setTicket(null);
    setDraft("");
    setTicketError("");
    setMessages([
      {
        id: Date.now(),
        sender: "assistant",
        text: "Halo! Saya Asisten GOLFZON. Tanyakan apa saja tentang akun, fasilitas, pemesanan, atau pembayaran.",
      },
    ]);
  }

  async function sendMessage(text = draft) {
    const cleanText = text.trim();
    if (!cleanText || isTyping || ticketCreating) return;
    const userMessage = { id: Date.now(), sender: "user", text: cleanText };
    setMessages((current) => [...current, userMessage]);
    setDraft("");

    // Once a ticket exists, route customer messages only to the CS ticket.
    // Do not call GOLFZON Assist again after handoff.
    if (ticket) {
      try {
        await supportApi.appendMessage(ticket.ticket_id, ticket.access_token, userMessage);
      } catch {
        setTicketError("Pesan belum terkirim ke tiket. Periksa koneksi internet lalu coba lagi.");
      }
      return;
    }

    setIsTyping(true);
    const history = [...messages, userMessage]
      .filter((message) => message.sender === "user" || message.sender === "assistant")
      .map((message) => ({ role: message.sender, content: message.text }))
      .slice(-10);

    try {
      const answer = await supportApi.chatAssistant(cleanText, history.slice(0, -1));
      const assistantMessage = {
        id: Date.now() + 1,
        sender: "assistant",
        text: answer.reply,
        askIfHelpful: true,
      };
      setMessages((current) => [...current, assistantMessage]);
    } catch (error) {
      const assistantMessage = {
        id: Date.now() + 1,
        sender: "assistant",
        text:
          error.message ||
          "Asisten AI sedang tidak tersedia. Anda tetap bisa menghubungkan chat ke Layanan Pelanggan.",
        showHandoff: true,
      };
      setMessages((current) => [...current, assistantMessage]);
    } finally {
      setIsTyping(false);
    }
  }

  function markHelpful() {
    const response = {
      id: Date.now(),
      sender: "assistant",
      text: "Senang bisa membantu. Silakan tanyakan hal lain kapan saja.",
    };
    setMessages((current) => [...current, response]);
    if (ticket) {
      supportApi
        .appendMessage(ticket.ticket_id, ticket.access_token, response)
        .catch(() =>
          setTicketError("Jawaban terbaru belum tersinkron ke tiket. Periksa koneksi internet Anda."),
        );
    }
  }

  async function createSupportTicket() {
    if (ticket || ticketCreating) return;
    setTicketCreating(true);
    setTicketError("");
    try {
      const response = await supportApi.createTicket(messages.map(({ sender, text }) => ({ sender, text })));
      const createdTicket = {
        ...response.ticket,
        access_token: response.access_token || response.accessToken,
      };
      try {
        window.localStorage.setItem(
          ACTIVE_TICKET_KEY,
          JSON.stringify({
            ticket_id: createdTicket.ticket_id,
            access_token: createdTicket.access_token,
          }),
        );
      } catch {
        /* ticket remains active until this page is closed */
      }
      ticketHydratedRef.current = true;
      setTicket(createdTicket);
      const confirmation = {
        id: Date.now(),
        sender: "assistant",
        text: `Tiket ${createdTicket.ticket_code} sudah dibuat. Tim Layanan Pelanggan dapat melihat percakapan kita dari awal dan akan menindaklanjutinya. Anda tidak perlu membuat akun.`,
      };
      setMessages((current) => [...current, confirmation]);
      supportApi
        .appendMessage(createdTicket.ticket_id, createdTicket.access_token, confirmation)
        .catch(() =>
          setTicketError(
            "Tiket sudah dibuat, tetapi konfirmasi belum tersinkron. Percakapan sebelumnya tetap tersimpan.",
          ),
        );
    } catch (error) {
      setTicketError(error.message || "Tiket belum berhasil dibuat. Coba lagi.");
    } finally {
      setTicketCreating(false);
    }
  }

  const lastSystemIndex = messages.findLastIndex((message) => message.sender === "system");
  const today = formatTicketDate(new Date());

  return (
    <SupportLayout pageTitle={t("GOLFZON ID | Hubungi Kami")} pageClassName="support-contact-room-page">
      <div className="support-room-layout" data-mobile-view={mobileView} ref={layoutRef}>
        <aside aria-label={t("Daftar percakapan")} className="support-inbox-panel">
          <header className="support-inbox-heading">
            <h1 ref={inboxHeadingRef} tabIndex={-1}>{t("Kotak Masuk")}</h1>
            <button className="support-mobile-inbox-new" onClick={startNewConversation} type="button">{t("Tiket baru")}</button>
          </header>
          <nav aria-label={t("Filter percakapan")} className="support-inbox-filters">
            {[
              { id: "all", label: t("Semua") },
              { id: "ongoing", label: t("Berlangsung") },
              { id: "closed", label: t("Ditutup") },
            ].map((filter) => (
              <button
                aria-pressed={statusFilter === filter.id}
                className={statusFilter === filter.id ? "is-active" : ""}
                key={filter.id}
                onClick={() => setStatusFilter(filter.id)}
                type="button"
              >
                {t(filter.label)}
              </button>
            ))}
          </nav>
          <div className="support-inbox-history" aria-label={t("Riwayat tiket")}>
            {!ticket && startingNewConversation && statusFilter !== "closed" && (
              <button aria-current="page" className="support-inbox-ticket is-selected" onClick={() => showMobileView("chat")} type="button">
                <span aria-hidden="true" className="support-inbox-avatar">
                  <FontAwesomeIcon icon={faGlobe} />
                </span>
                <span className="support-inbox-ticket-content">
                  <span className="support-inbox-case">{t("Asisten GOLFZON")}</span>
                  <strong>{t("Percakapan baru")}</strong>
                  <span className="support-inbox-preview">
                    {t("Tanyakan sesuatu atau teruskan ke Layanan Pelanggan.")}
                  </span>
                </span>
              </button>
            )}
            {ticketHistory
              .filter(
                (item) =>
                  statusFilter === "all" ||
                  (statusFilter === "closed" ? item.status === "resolved" : item.status !== "resolved"),
              )
              .map((item) => (
                <button
                  aria-current={ticket?.ticket_id === item.ticket_id ? "page" : undefined}
                  className={`support-inbox-ticket${ticket?.ticket_id === item.ticket_id ? " is-selected" : ""}`}
                  key={item.ticket_id}
                  onClick={() => selectTicket(item)}
                  type="button"
                >
                  <span aria-hidden="true" className="support-inbox-avatar">
                    <FontAwesomeIcon icon={faGlobe} />
                  </span>
                  <span className="support-inbox-ticket-content">
                    <span className="support-inbox-ticket-meta">
                      <span className={`support-inbox-status support-inbox-status--${item.status || "open"}`}>
                        {item.status === "resolved"
                          ? t("Ditutup")
                          : item.status === "in_progress"
                            ? t("Berlangsung")
                            : t("Menunggu balasan CS")}
                      </span>
                      <span className="support-inbox-case">{t("ID tiket")} {item.ticket_code || t("Bantuan")}</span>
                      <time>{formatTicketDate(item.updated_at)}</time>
                    </span>
                    <strong>{t(supportText(item.issue_category)) || t("Pertanyaan umum")}</strong>
                    <span className="support-inbox-preview">
                      {item.latest_message ||
                        item.messages?.at(-1)?.text ||
                        item.transcript?.at(-1)?.text ||
                        item.issue_summary ||
                        t("Percakapan dengan Layanan Pelanggan")}
                    </span>
                  </span>
                </button>
              ))}
            {ticketHistory.filter(
              (item) =>
                statusFilter === "all" ||
                (statusFilter === "closed" ? item.status === "resolved" : item.status !== "resolved"),
            ).length === 0 && <p className="support-inbox-empty">{t("Belum ada tiket di riwayat ini.")}</p>}
            {!ticket && !startingNewConversation && ticketHistory.length === 0 && (
              <button className="support-inbox-ticket support-inbox-desktop-empty" onClick={() => setStatusFilter("all")} type="button">
                <span aria-hidden="true" className="support-inbox-avatar">
                  <FontAwesomeIcon icon={faGlobe} />
                </span>
                <span className="support-inbox-ticket-content">
                  <span className="support-inbox-case">{t("Asisten GOLFZON")}</span>
                  <strong>{t("Pertanyaan umum")}</strong>
                  <span className="support-inbox-preview">{t("Mulai percakapan dengan Asisten GOLFZON.")}</span>
                </span>
              </button>
            )}
          </div>
          <Link className="support-inbox-contact-card" to="/help-desk">
            <strong>{t("Masih ada pertanyaan?")}</strong>
            <span>{t("Lihat jawaban di Pusat Bantuan")}</span>
            <b aria-hidden="true">›</b>
          </Link>
        </aside>

        <section aria-label={t("Percakapan Asisten GOLFZON")} className="support-room-panel">
          <header className="support-room-header">
            <div className="support-room-heading">
              <h2 ref={roomTitleRef} tabIndex={-1}>
                <span className="support-room-desktop-title">{t("Pertanyaan umum")}</span>
                <span className="support-room-mobile-title">{ticket ? t("Layanan Pelanggan") : t("Asisten GOLFZON")}</span>
              </h2>
              <span>{ticket ? t("ID tiket") + " " + ticket.ticket_code : t("Asisten GOLFZON · Bantuan Pelanggan")}</span>
            </div>
            <button
              aria-label={t("Kembali ke riwayat tiket")}
              className="support-room-back"
              onClick={() => {
                setShowTicketInfo(false);
                showMobileView("inbox");
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
            </button>
            <span className="support-room-mobile-avatar" aria-hidden="true">G</span>
            <div className="support-room-header-actions">
              <span
                className={`support-inbox-status${ticket ? ` support-inbox-status--${ticket.status}` : ""}`}
              >
                <span className="support-room-desktop-status">{ticket?.status === "resolved" ? t("Ditutup") : ticket ? t("Menunggu balasan CS") : t("Daring")}</span>
                <span className="support-room-mobile-status">{ticket?.status === "resolved" ? t("Tiket ditutup") : ticket ? t("Tiket aktif") : t("Asisten virtual")}</span>
              </span>
              {ticket?.status !== "resolved" && ticket && (
                <button
                  className="support-ticket-action support-ticket-action--close"
                  disabled={ticketCreating}
                  onClick={closeTicket}
                  type="button"
                >
                  {t("Tutup tiket")}
                </button>
              )}
              {ticket?.status === "resolved" && (
                <button className="support-ticket-action" onClick={startNewConversation} type="button">
                  {t("Tiket baru")}
                </button>
              )}
              {!ticket && ticketHistory.length > 0 && (
                <button className="support-ticket-action" onClick={startNewConversation} type="button">
                  {t("Tiket baru")}
                </button>
              )}
              <button
                aria-label={t("Informasi percakapan")}
                className="support-room-info-button"
                aria-expanded={showTicketInfo}
                onClick={() => setShowTicketInfo((current) => !current)}
                type="button"
              >
                <FontAwesomeIcon icon={faCircleInfo} />
              </button>
            </div>
            {showTicketInfo && (
              <aside className="support-room-info">
                <strong>{t("Detail percakapan")}</strong>
                <LanguageSwitch />
                <span>{ticket ? `ID tiket ${ticket.ticket_code}` : t("Percakapan Asisten GOLFZON")}</span>
                <span>{ticket ? `Status: ${ticketStatusLabels[ticket.status] || t("Belum tersedia")}` : t("Asisten virtual · tersedia sekarang")}</span>
              </aside>
            )}
          </header>

          <div
            aria-live="polite"
            aria-relevant="additions"
            className="support-room-messages"
            ref={messageListRef}
            role="log"
          >
            <p className="support-room-date">{t("HARI INI")}</p>
            {messages.map((message, index) => {
              const date = getMessageDate(message);
              const day = date && formatTicketDate(date);
              const previousDate = getMessageDate(messages[index - 1]);
              return (
                <Fragment key={message.id}>
                  {day && (!previousDate || day !== formatTicketDate(previousDate)) && (
                    <p className="support-room-date support-room-mobile-date">{day === today ? t("Hari ini") : day}</p>
                  )}
                  <article
                    className={`support-chat-message support-chat-message--${message.sender}`}
                  >
                    {(message.sender === "assistant" || message.sender === "system") && (
                      <span className="support-chat-message-avatar">G</span>
                    )}
                    <div className="support-chat-bubble-wrap">
                      {message.sender === "assistant" && (
                        <span className="support-chat-sender">{t(supportText(message.sender_name)) || t("Asisten GOLFZON")}</span>
                      )}
                      {message.sender === "system" && (
                        <span className="support-chat-sender">{t("GOLFZON · Pesan otomatis")}</span>
                      )}
                      <div className="support-chat-bubble">
                        {message.relatedQuestion && (
                          <strong className="support-chat-related">{message.relatedQuestion}</strong>
                        )}
                        <p>{message.sender === "user" ? message.text : t(message.text)}</p>
                        {date && <time className="support-room-message-time" dateTime={date.toISOString()}>{messageTimeFormatter.format(date)}</time>}
                        {ticket?.status === "resolved" && index === lastSystemIndex && (
                          <TicketRating onRate={rateTicket} onStartNew={startNewConversation} ticket={ticket} />
                        )}
                      </div>
                      {message.askIfHelpful && (
                        <div className="support-chat-feedback">
                          <button onClick={markHelpful} type="button">
                            <FontAwesomeIcon aria-hidden="true" icon={faCircleCheck} /> {t("Membantu")}
                          </button>
                          <button
                            disabled={Boolean(ticket) || ticketCreating}
                            onClick={createSupportTicket}
                            type="button"
                          >
                            {ticketCreating
                              ? t("Membuat tiket…")
                              : ticket
                                ? `Tiket ${ticket.ticket_code}`
                                : t("Belum terbantu · hubungi CS")}
                          </button>
                        </div>
                      )}
                      {message.showHandoff && (
                        <button
                          className="support-chat-handoff-link"
                          disabled={Boolean(ticket) || ticketCreating}
                          onClick={createSupportTicket}
                          type="button"
                        >
                          {ticketCreating
                            ? t("Membuat tiket…")
                            : ticket
                              ? `Tiket ${ticket.ticket_code}`
                              : t("Teruskan percakapan ke CS")}{" "}
                          <span aria-hidden="true">→</span>
                        </button>
                      )}
                    </div>
                  </article>
                </Fragment>
              );
            })}
            {ticket?.status === "resolved" && lastSystemIndex === -1 && (
              <TicketClosedCard
                key={ticket.ticket_id}
                onRate={rateTicket}
                onStartNew={startNewConversation}
                ticket={ticket}
              />
            )}
            {isTyping && (
              <div className="support-chat-typing">
                <span />
                <span />
                <span />
                <small>{t("Asisten GOLFZON sedang mengetik")}</small>
              </div>
            )}
          </div>

          <div className="support-room-composer-wrap">
            <form
              className="support-room-composer"
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
            >
              <button
                aria-label={t("Lampiran")}
                className="support-room-attach"
                disabled
                title={t("Lampiran belum tersedia")}
                type="button"
              >
                <FontAwesomeIcon icon={faPlus} />
              </button>
              <input
                aria-label={t("Tulis pesan")}
                disabled={ticket?.status === "resolved"}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={
                  ticket?.status === "resolved"
                    ? t("Tiket sudah ditutup. Mulai tiket baru untuk melanjutkan.")
                    : t("Tulis pesan…")
                }
                value={draft}
              />
              <span className="support-room-mobile-placeholder" aria-hidden="true">
                {ticket?.status === "resolved" ? t("Tiket sudah ditutup") : t("Tulis pesan…")}
              </span>
              <button
                aria-label={t("Kirim pesan")}
                disabled={!draft.trim() || isTyping || ticketCreating || ticket?.status === "resolved"}
                type="submit"
              >
                <FontAwesomeIcon icon={faArrowUp} />
              </button>
            </form>
            {ticketError && (
              <p aria-live="polite" className="support-ticket-error" role="status">
                {t(ticketError)}
              </p>
            )}
          </div>
        </section>
      </div>
    </SupportLayout>
  );
}

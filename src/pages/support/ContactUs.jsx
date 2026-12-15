import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp, faCircleCheck, faCircleInfo, faGlobe, faPlus } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import SupportLayout from "./SupportLayout.jsx";
import { supportApi } from "../../services/supportApi.js";
import { isSupportRealtimeConfigured, subscribeToSupportTicket } from "../../services/supportRealtime.js";

const ACTIVE_TICKET_KEY = "golfzon-support-active-ticket";
const TICKET_HISTORY_KEY = "golfzon-support-ticket-history";

function readStoredTicket() {
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(ACTIVE_TICKET_KEY)
      || window.sessionStorage.getItem(ACTIVE_TICKET_KEY)
      || "null",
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
  if (!value) return "Now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Now";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function toTicketMessage(message) {
  const isAgent = message.sender === "agent";
  return {
    id: isAgent ? `agent-${message.id}` : `ticket-${message.id}`,
    sender: isAgent ? "assistant" : message.sender,
    sender_name: isAgent ? "Customer Service" : message.sender === "assistant" ? "GOLFZON Assist" : undefined,
    text: message.text,
  };
}

export default function ContactUs() {
  const [messages, setMessages] = useState(() => {
    const saved = readStoredTicket();
    if (Array.isArray(saved?.messages) && saved.messages.length) return saved.messages;
    return [{
      id: 1,
      sender: "assistant",
      text: "Halo! Saya GOLFZON Assist. Tanyakan apa saja tentang akun, fasilitas, booking, atau pembayaran.",
    }];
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
  const messageListRef = useRef(null);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    if (!ticket) return;
    const savedTicket = { ...ticket, messages, transcript: messages };
    try {
      window.localStorage.setItem(ACTIVE_TICKET_KEY, JSON.stringify(savedTicket));
      const nextHistory = mergeTickets(readTicketHistory(), [savedTicket]);
      window.localStorage.setItem(TICKET_HISTORY_KEY, JSON.stringify(nextHistory));
      setTicketHistory(nextHistory);
    } catch { /* browser storage may be unavailable */ }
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
          const agentMessages = (response.ticket.transcript || []).filter((message) => message.sender === "agent");
          setMessages((current) => {
            const knownIds = new Set(current.flatMap((message) => {
              const id = String(message.id);
              return [id, id.replace(/^agent-/, "")];
            }));
            const additions = agentMessages
              .filter((message) => !knownIds.has(String(message.id)))
              .map((message) => ({ ...message, id: `agent-${message.id}`, sender: "assistant", sender_name: "Customer Service" }));
            return additions.length ? [...current, ...additions] : current;
          });
        }
        setTicket((current) => {
          if (!current) return current;
          const serverTicket = response.ticket;
          if (current.ticket_code && current.status === serverTicket.status) return current;
          return { ...current, ...serverTicket, access_token: current.access_token || null };
        });
      } catch {
        try {
          const { tickets = [] } = await supportApi.getMyTickets();
          if (!active) return;
          const serverTicket = tickets.find((item) => item.ticket_id === ticket.ticket_id);
          if (serverTicket) {
            setMessages((serverTicket.transcript || []).map(toTicketMessage));
            setTicket((current) => current ? { ...current, ...serverTicket, access_token: current.access_token || null } : current);
            ticketHydratedRef.current = true;
            setTicketError("");
            return;
          }
        } catch { /* keep the locally cached conversation visible */ }
        if (active) setTicketError("Chat tetap tersimpan di perangkat ini, tetapi belum tersambung ke server.");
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

  useEffect(() => {
    let active = true;
    supportApi.getMyTickets()
      .then(({ tickets = [] }) => {
        if (!active) return;
        const localTickets = readTicketHistory();
        const merged = mergeTickets(localTickets, tickets.map((item) => ({
          ...item,
          access_token: localTickets.find((saved) => saved.ticket_id === item.ticket_id)?.access_token || null,
        })));
        setTicketHistory(merged);
        try { window.localStorage.setItem(TICKET_HISTORY_KEY, JSON.stringify(merged)); } catch { /* optional cache */ }
        if (!ticket && !startingNewConversation && tickets.length) {
          const saved = readStoredTicket();
          const selected = tickets[0];
          setTicket({ ...selected, access_token: localTickets.find((item) => item.ticket_id === selected.ticket_id)?.access_token || saved?.access_token || null });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  function selectTicket(historyTicket) {
    setStartingNewConversation(false);
    ticketHydratedRef.current = true;
    setTicket(historyTicket);
    const transcript = historyTicket.transcript || historyTicket.messages || [];
    setMessages(transcript.map((message) => message.id && String(message.id).startsWith("ticket-")
      ? message
      : toTicketMessage(message)));
    setTicketError("");
  }

  async function closeTicket() {
    if (!ticket || ticket.status === "resolved") return;
    setTicketError("");
    try {
      await supportApi.closeCustomerTicket(ticket.ticket_id, ticket.access_token);
      setTicket((current) => current ? { ...current, status: "resolved", updated_at: new Date().toISOString() } : current);
    } catch (error) {
      setTicketError(error.message || "Tiket belum dapat ditutup. Silakan coba lagi.");
    }
  }

  function startNewConversation() {
    setStartingNewConversation(true);
    ticketHydratedRef.current = false;
    setTicket(null);
    setDraft("");
    setTicketError("");
    setMessages([{
      id: Date.now(),
      sender: "assistant",
      text: "Halo! Saya GOLFZON Assist. Tanyakan apa saja tentang akun, fasilitas, booking, atau pembayaran.",
    }]);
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
        text: error.message || "Asisten AI sedang tidak tersedia. Anda tetap bisa menghubungkan chat ke Customer Service.",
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
      supportApi.appendMessage(ticket.ticket_id, ticket.access_token, response)
        .catch(() => setTicketError("Jawaban terbaru belum tersinkron ke tiket. Periksa koneksi internet Anda."));
    }
  }

  async function createSupportTicket() {
    if (ticket || ticketCreating) return;
    setTicketCreating(true);
    setTicketError("");
    try {
      const response = await supportApi.createTicket(messages.map(({ sender, text }) => ({ sender, text })));
      const createdTicket = { ...response.ticket, access_token: response.access_token || response.accessToken };
      try {
        window.localStorage.setItem(ACTIVE_TICKET_KEY, JSON.stringify({
          ticket_id: createdTicket.ticket_id,
          access_token: createdTicket.access_token,
        }));
      } catch { /* ticket remains active until this page is closed */ }
      ticketHydratedRef.current = true;
      setTicket(createdTicket);
      const confirmation = {
        id: Date.now(),
        sender: "assistant",
        text: `Tiket ${createdTicket.ticket_code} sudah dibuat. Tim Customer Service dapat melihat percakapan kita dari awal dan akan menindaklanjutinya. Anda tidak perlu membuat akun.`,
      };
      setMessages((current) => [...current, confirmation]);
      supportApi.appendMessage(createdTicket.ticket_id, createdTicket.access_token, confirmation)
        .catch(() => setTicketError("Tiket sudah dibuat, tetapi konfirmasi belum tersinkron. Percakapan sebelumnya tetap tersimpan."));
    } catch (error) {
      setTicketError(error.message || "Tiket belum berhasil dibuat. Coba lagi.");
    } finally {
      setTicketCreating(false);
    }
  }

  return (
    <SupportLayout
      pageTitle="GOLFZON ID | Contact Us"
      pageClassName="support-contact-room-page"
    >
      <div className="support-room-layout">
        <aside aria-label="Daftar percakapan" className="support-inbox-panel">
          <header className="support-inbox-heading"><h1>Inbox</h1></header>
          <nav aria-label="Filter percakapan" className="support-inbox-filters">
            {[{ id: "all", label: "All" }, { id: "ongoing", label: "Ongoing" }, { id: "closed", label: "Closed" }].map((filter) => (
              <button aria-pressed={statusFilter === filter.id} className={statusFilter === filter.id ? "is-active" : ""} key={filter.id} onClick={() => setStatusFilter(filter.id)} type="button">{filter.label}</button>
            ))}
          </nav>
          <div className="support-inbox-history" aria-label="Riwayat tiket">
            {!ticket && startingNewConversation && statusFilter !== "closed" && (
              <button aria-current="page" className="support-inbox-ticket is-selected" type="button">
                <span aria-hidden="true" className="support-inbox-avatar"><FontAwesomeIcon icon={faGlobe} /></span>
                <span className="support-inbox-ticket-content"><span className="support-inbox-case">GOLFZON Assist</span><strong>Percakapan baru</strong><span className="support-inbox-preview">Tanyakan sesuatu atau teruskan ke Customer Service.</span></span>
              </button>
            )}
            {ticketHistory
              .filter((item) => statusFilter === "all" || (statusFilter === "closed" ? item.status === "resolved" : item.status !== "resolved"))
              .map((item) => (
                <button aria-current={ticket?.ticket_id === item.ticket_id ? "page" : undefined} className={`support-inbox-ticket${ticket?.ticket_id === item.ticket_id ? " is-selected" : ""}`} key={item.ticket_id} onClick={() => selectTicket(item)} type="button">
                  <span aria-hidden="true" className="support-inbox-avatar"><FontAwesomeIcon icon={faGlobe} /></span>
                  <span className="support-inbox-ticket-content">
                    <span className="support-inbox-ticket-meta">
                      <span className={`support-inbox-status support-inbox-status--${item.status || "open"}`}>{item.status === "resolved" ? "Closed" : item.status === "in_progress" ? "Ongoing" : "Menunggu balasan CS"}</span>
                      <span className="support-inbox-case">Case ID {item.ticket_code || "Support"}</span>
                      <time>{formatTicketDate(item.updated_at)}</time>
                    </span>
                    <strong>{item.issue_category || "General Information general inquiry"}</strong>
                    <span className="support-inbox-preview">{item.latest_message || item.messages?.at(-1)?.text || item.transcript?.at(-1)?.text || item.issue_summary || "Percakapan dengan Customer Service"}</span>
                  </span>
                </button>
              ))}
            {ticketHistory.filter((item) => statusFilter === "all" || (statusFilter === "closed" ? item.status === "resolved" : item.status !== "resolved")).length === 0 && (
              <p className="support-inbox-empty">Belum ada tiket di riwayat ini.</p>
            )}
            {!ticket && !startingNewConversation && ticketHistory.length === 0 && (
              <button className="support-inbox-ticket" onClick={() => setStatusFilter("all")} type="button">
                <span aria-hidden="true" className="support-inbox-avatar"><FontAwesomeIcon icon={faGlobe} /></span>
                <span className="support-inbox-ticket-content"><span className="support-inbox-case">GOLFZON Assist</span><strong>General Information general inquiry</strong><span className="support-inbox-preview">Mulai percakapan dengan GOLFZON Assist.</span></span>
              </button>
            )}
          </div>
          <Link className="support-inbox-contact-card" to="/help-desk"><strong>Still have questions?</strong><span>Visit our Help Desk for more answers</span><b aria-hidden="true">›</b></Link>
        </aside>

        <section aria-label="Room Chat GOLFZON Assist" className="support-room-panel">
          <header className="support-room-header">
            <div><h2>General Information general inquiry</h2><span>{ticket ? `Case ID ${ticket.ticket_code}` : "GOLFZON Assist · Customer Support"}</span></div>
            <div className="support-room-header-actions">
              <span className={`support-inbox-status${ticket ? ` support-inbox-status--${ticket.status}` : ""}`}>{ticket?.status === "resolved" ? "Closed" : ticket ? "Menunggu balasan CS" : "Online"}</span>
              {ticket?.status !== "resolved" && ticket && <button className="support-ticket-action support-ticket-action--close" disabled={ticketCreating} onClick={closeTicket} type="button">Tutup tiket</button>}
              {ticket?.status === "resolved" && <button className="support-ticket-action" onClick={startNewConversation} type="button">Tiket baru</button>}
              {!ticket && ticketHistory.length > 0 && <button className="support-ticket-action" onClick={startNewConversation} type="button">Tiket baru</button>}
              <button aria-label="Informasi percakapan" aria-expanded={showTicketInfo} onClick={() => setShowTicketInfo((current) => !current)} type="button"><FontAwesomeIcon icon={faCircleInfo} /></button>
            </div>
            {showTicketInfo && <aside className="support-room-info"><strong>Conversation details</strong><span>{ticket ? `Case ID ${ticket.ticket_code}` : "Chat with GOLFZON Assist"}</span><span>{ticket ? `Status: ${ticket.status}` : "Asisten virtual · tersedia sekarang"}</span></aside>}
          </header>

          <div aria-live="polite" aria-relevant="additions" className="support-room-messages" ref={messageListRef} role="log">
            <p className="support-room-date">TODAY</p>
            {messages.map((message) => (
              <article className={`support-chat-message support-chat-message--${message.sender}`} key={message.id}>
                {message.sender === "assistant" && <span className="support-chat-message-avatar">G</span>}
                <div className="support-chat-bubble-wrap">
                  {message.sender === "assistant" && <span className="support-chat-sender">{message.sender_name || "GOLFZON ASSIST"}</span>}
                  <div className="support-chat-bubble">
                    {message.relatedQuestion && <strong className="support-chat-related">{message.relatedQuestion}</strong>}
                    <p>{message.text}</p>
                  </div>
                  {message.askIfHelpful && <div className="support-chat-feedback"><button onClick={markHelpful} type="button"><FontAwesomeIcon aria-hidden="true" icon={faCircleCheck} /> Membantu</button><button disabled={Boolean(ticket) || ticketCreating} onClick={createSupportTicket} type="button">{ticketCreating ? "Membuat tiket…" : ticket ? `Tiket ${ticket.ticket_code}` : "Belum terbantu · hubungi CS"}</button></div>}
                  {message.showHandoff && <button className="support-chat-handoff-link" disabled={Boolean(ticket) || ticketCreating} onClick={createSupportTicket} type="button">{ticketCreating ? "Membuat tiket…" : ticket ? `Tiket ${ticket.ticket_code}` : "Teruskan percakapan ke CS"} <span aria-hidden="true">→</span></button>}
                </div>
              </article>
            ))}
            {isTyping && <div className="support-chat-typing"><span /><span /><span /><small>GOLFZON Assist sedang mengetik</small></div>}
          </div>

          <div className="support-room-composer-wrap">
            <form className="support-room-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <button aria-label="Attachments" className="support-room-attach" disabled title="Lampiran belum tersedia" type="button"><FontAwesomeIcon icon={faPlus} /></button>
              <input aria-label="Type your message" disabled={ticket?.status === "resolved"} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder={ticket?.status === "resolved" ? "Tiket sudah ditutup. Mulai tiket baru untuk melanjutkan." : "Type your message here..."} value={draft} />
              <button aria-label="Send message" disabled={!draft.trim() || isTyping || ticketCreating || ticket?.status === "resolved"} type="submit"><FontAwesomeIcon icon={faArrowUp} /></button>
            </form>
            {ticketError && <p aria-live="polite" className="support-ticket-error" role="status">{ticketError}</p>}
          </div>
        </section>
      </div>
    </SupportLayout>
  );
}

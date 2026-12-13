import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLocationDot, faPaperPlane, faHeadset, faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import SupportLayout from "./SupportLayout.jsx";
import { supportApi } from "../../services/supportApi.js";

const outlets = [
  {
    name: "GOLFZON Jalan Wijaya",
    address: "Grand Wijaya Center Blok H No. 5, Lantai 3, Jl. Wijaya II No. 122, Jakarta Selatan 12160.",
  },
  {
    name: "GOLFZON Ritz-Carlton Kuningan",
    address: "The Ritz-Carlton Jakarta, Mega Kuningan, Jl. Dr. Ide Anak Agung Gde Agung No. 1, Kav. E.1.1, Jakarta Selatan 12950.",
  },
];

const suggestions = ["Cara booking room", "Pembayaran", "Kode OTP", "Kapasitas room"];

function mapsUrl(address) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export default function ContactUs() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: "assistant",
      text: "Halo! Saya GOLFZON Assist. Tanyakan apa saja tentang akun, fasilitas, booking, atau pembayaran.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [ticketCreating, setTicketCreating] = useState(false);
  const [ticketError, setTicketError] = useState("");
  const messageListRef = useRef(null);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  async function sendMessage(text = draft) {
    const cleanText = text.trim();
    if (!cleanText || isTyping || ticketCreating) return;
    const userMessage = { id: Date.now(), sender: "user", text: cleanText };
    setMessages((current) => [...current, userMessage]);
    if (ticket) {
      supportApi.appendMessage(ticket.ticket_id, ticket.access_token, userMessage)
        .catch(() => setTicketError("Pesan baru belum tersinkron ke tiket. Periksa koneksi internet Anda."));
    }
    setDraft("");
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
      if (ticket) {
        supportApi.appendMessage(ticket.ticket_id, ticket.access_token, assistantMessage)
          .catch(() => setTicketError("Jawaban terbaru belum tersinkron ke tiket. Periksa koneksi internet Anda."));
      }
    } catch (error) {
      const assistantMessage = {
        id: Date.now() + 1,
        sender: "assistant",
        text: error.message || "Asisten AI sedang tidak tersedia. Anda tetap bisa menghubungkan chat ke Customer Service.",
        showHandoff: true,
      };
      setMessages((current) => [...current, assistantMessage]);
      if (ticket) {
        supportApi.appendMessage(ticket.ticket_id, ticket.access_token, assistantMessage)
          .catch(() => setTicketError("Jawaban terbaru belum tersinkron ke tiket. Periksa koneksi internet Anda."));
      }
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
      const createdTicket = { ...response.ticket, access_token: response.access_token };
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
      description="Mulai dari GOLFZON Assist. Jika jawaban otomatis belum membantu, teruskan percakapan ke Customer Service."
      eyebrow="CONTACT US · GOLFZON ASSIST"
      pageTitle="GOLFZON ID | Contact Us"
      title={<>Kami siap<br />membantu Anda.</>}
    >
      <div className="support-chat-layout">
        <section aria-label="Chat dengan GOLFZON Assist" className="support-chat-card">
          <header className="support-chat-header">
            <div className="support-chat-avatar"><FontAwesomeIcon aria-hidden="true" icon={faHeadset} /></div>
            <div className="support-chat-title">
              <h2>GOLFZON Assist</h2>
              <span><i aria-hidden="true" /> Asisten virtual · tersedia sekarang</span>
            </div>
            <span className="support-chat-ai-badge">AI GOLFZON</span>
          </header>

          <div aria-live="polite" aria-relevant="additions" className="support-chat-messages" ref={messageListRef} role="log">
            <p className="support-chat-date">MULAI PERCAKAPAN</p>
            {messages.map((message) => (
              <article className={`support-chat-message support-chat-message--${message.sender}`} key={message.id}>
                {message.sender === "assistant" && <span className="support-chat-message-avatar">G</span>}
                <div className="support-chat-bubble-wrap">
                  {message.sender === "assistant" && <span className="support-chat-sender">GOLFZON ASSIST</span>}
                  <div className="support-chat-bubble">
                    {message.relatedQuestion && <strong className="support-chat-related">{message.relatedQuestion}</strong>}
                    <p>{message.text}</p>
                  </div>
                  {message.askIfHelpful && (
                    <div className="support-chat-feedback">
                      <button onClick={markHelpful} type="button"><FontAwesomeIcon aria-hidden="true" icon={faCircleCheck} /> Membantu</button>
                      <button disabled={ticket || ticketCreating} onClick={createSupportTicket} type="button">{ticketCreating ? "Membuat tiket…" : ticket ? `Tiket ${ticket.ticket_code}` : "Belum terbantu · buat tiket CS"}</button>
                    </div>
                  )}
                  {message.showHandoff && (
                    <button className="support-chat-handoff-link" disabled={ticket || ticketCreating} onClick={createSupportTicket} type="button">{ticketCreating ? "Membuat tiket…" : ticket ? `Tiket ${ticket.ticket_code}` : "Buat tiket & hubungkan ke CS"} <span aria-hidden="true">→</span></button>
                  )}
                </div>
              </article>
            ))}
            {isTyping && (
              <div className="support-chat-typing"><span /> <span /> <span /><small>GOLFZON Assist sedang mengetik</small></div>
            )}
          </div>

          <div className="support-chat-composer-wrap">
            {!ticket && (
              <div className="support-chat-suggestions" aria-label="Pertanyaan populer">
                {suggestions.map((suggestion) => <button key={suggestion} onClick={() => sendMessage(suggestion)} type="button">{suggestion}</button>)}
              </div>
            )}
            <form className="support-chat-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <input aria-label="Tulis pertanyaan" onChange={(event) => setDraft(event.target.value)} placeholder="Tulis pertanyaan Anda di sini..." value={draft} />
              <button aria-label="Kirim pesan" disabled={!draft.trim() || isTyping || ticketCreating} type="submit"><FontAwesomeIcon aria-hidden="true" icon={faPaperPlane} /></button>
            </form>
            <p className="support-chat-disclaimer">Hindari membagikan password, kode OTP, atau data pembayaran melalui chat.</p>
          </div>

          {ticketError && <p aria-live="polite" className="support-ticket-error" role="status">{ticketError}</p>}
          {ticket && <div className="support-ticket-receipt" role="status"><span className="support-ticket-receipt-dot" /><div><strong>Tiket {ticket.ticket_code} · Open</strong><p>Transkrip chat ini sudah diteruskan ke antrean Customer Service. Percakapan setelah tiket dibuat tetap akan tercatat.</p></div></div>}
        </section>

        <aside className="support-chat-sidebar">
          <section className="support-chat-help-card">
            <p className="support-section-kicker">PUSAT BANTUAN</p>
            <h2>Butuh jawaban cepat?</h2>
            <p>Jelajahi pertanyaan umum seputar akun, room, booking, dan pembayaran.</p>
            <Link to="/help-desk">Buka Help Desk <span aria-hidden="true">↗</span></Link>
          </section>
          <section className="support-chat-outlets">
            <p className="support-section-kicker">LOKASI OUTLET</p>
            <h2>Temukan outlet kami</h2>
            {outlets.map((outlet) => (
              <article key={outlet.name}>
                <FontAwesomeIcon aria-hidden="true" icon={faLocationDot} />
                <div><h3>{outlet.name}</h3><p>{outlet.address}</p><a href={mapsUrl(outlet.address)} rel="noreferrer" target="_blank">Lihat peta <span aria-hidden="true">↗</span></a></div>
              </article>
            ))}
          </section>
        </aside>
      </div>
    </SupportLayout>
  );
}

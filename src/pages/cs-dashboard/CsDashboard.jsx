import { useCallback, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRightFromBracket, faMagnifyingGlass, faTicket } from "@fortawesome/free-solid-svg-icons";
import { supportApi } from "../../services/supportApi.js";
import "../../styles/CsDashboard.css";

const TOKEN_KEY = "golfzon-cs-agent-token";
const statusLabels = { open: "Baru", in_progress: "Diproses", resolved: "Selesai" };

function formatDate(value) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function CsDashboard() {
  const [token, setToken] = useState(() => window.sessionStorage.getItem(TOKEN_KEY) || "");
  const [authenticated, setAuthenticated] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [draftToken, setDraftToken] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refreshQueue = useCallback(async (agentToken = token) => {
    const response = await supportApi.getCsTickets(agentToken);
    setTickets(response.tickets || []);
    setAuthenticated(true);
    setError("");
    return response.tickets || [];
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    supportApi.getCsTickets(token)
      .then((response) => {
        if (!active) return;
        setTickets(response.tickets || []);
        setSelectedId((current) => current || response.tickets?.[0]?.ticket_id || "");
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
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated || !token) return undefined;
    const timer = window.setInterval(async () => {
      try {
        await refreshQueue();
        if (selectedId) {
          const response = await supportApi.getCsTicket(token, selectedId);
          setSelectedTicket(response.ticket);
        }
      } catch (loadError) {
        setError(loadError.message);
      }
    }, 20000);
    return () => window.clearInterval(timer);
  }, [authenticated, refreshQueue, selectedId, token]);

  useEffect(() => {
    if (!selectedId || !authenticated) {
      setSelectedTicket(null);
      return undefined;
    }
    let active = true;
    supportApi.getCsTicket(token, selectedId)
      .then((response) => { if (active) setSelectedTicket(response.ticket); })
      .catch((loadError) => { if (active) setError(loadError.message); });
    return () => { active = false; };
  }, [authenticated, selectedId, token]);

  const filteredTickets = useMemo(() => tickets.filter((ticket) => {
    const matchesStatus = statusFilter === "all" || ticket.status === statusFilter;
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesSearch = !query || `${ticket.ticket_code} ${ticket.issue_category} ${ticket.issue_summary} ${ticket.customer_email || ""}`.toLocaleLowerCase("id-ID").includes(query);
    return matchesStatus && matchesSearch;
  }), [search, statusFilter, tickets]);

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

  async function setTicketStatus(status) {
    if (!selectedId) return;
    setBusy(true);
    setError("");
    try {
      await supportApi.updateCsTicketStatus(token, selectedId, status);
      await refreshQueue();
      const response = await supportApi.getCsTicket(token, selectedId);
      setSelectedTicket(response.ticket);
    } catch (statusError) {
      setError(statusError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <main className="cs-dashboard cs-dashboard-login">
        <section className="cs-login-card">
          <img alt="GOLFZON" src="/golfzon-logo.svg" />
          <p className="cs-eyebrow">CUSTOMER SERVICE</p>
          <h1>Dashboard CS</h1>
          <p>Masuk menggunakan token agen Customer Service.</p>
          <form onSubmit={signIn}>
            <label htmlFor="cs-agent-token">Token agen</label>
            <input autoComplete="current-password" id="cs-agent-token" onChange={(event) => setDraftToken(event.target.value)} placeholder="Masukkan token CS" required type="password" value={draftToken} />
            <button disabled={busy} type="submit">{busy ? "Memeriksa…" : "Masuk ke dashboard"}</button>
          </form>
          {error && <p className="cs-error" role="alert">{error}</p>}
          <small>Akses ini hanya untuk tim Customer Service.</small>
        </section>
      </main>
    );
  }

  const openCount = tickets.filter((ticket) => ticket.status === "open").length;
  const processingCount = tickets.filter((ticket) => ticket.status === "in_progress").length;

  return (
    <main className="cs-dashboard">
      <header className="cs-dashboard-header">
        <div className="cs-dashboard-brand"><img alt="GOLFZON" src="/golfzon-logo.svg" /><span>SUPPORT DESK</span></div>
        <div className="cs-dashboard-header-actions"><span><i /> CS workspace</span><button onClick={signOut} type="button"><FontAwesomeIcon aria-hidden="true" icon={faArrowRightFromBracket} /> Keluar</button></div>
      </header>

      <section className="cs-dashboard-content">
        <div className="cs-dashboard-title-row">
          <div><p className="cs-eyebrow">CUSTOMER SERVICE</p><h1>Inbox tiket</h1><p>Percakapan pelanggan dari GOLFZON Assist, tersusun untuk ditindaklanjuti.</p></div>
          <button className="cs-refresh-button" onClick={() => refreshQueue().catch((loadError) => setError(loadError.message))} type="button">Muat ulang</button>
        </div>

        <div className="cs-dashboard-stats">
          <article><span>Tiket baru</span><strong>{openCount}</strong></article>
          <article><span>Sedang diproses</span><strong>{processingCount}</strong></article>
          <article><span>Total tiket</span><strong>{tickets.length}</strong></article>
        </div>

        {error && <p className="cs-error cs-dashboard-error" role="alert">{error}</p>}

        <div className="cs-inbox-layout">
          <section className="cs-ticket-list" aria-label="Daftar tiket CS">
            <div className="cs-ticket-list-heading"><h2><FontAwesomeIcon aria-hidden="true" icon={faTicket} /> Antrean</h2><span>{filteredTickets.length}</span></div>
            <label className="cs-ticket-search"><FontAwesomeIcon aria-hidden="true" icon={faMagnifyingGlass} /><input onChange={(event) => setSearch(event.target.value)} placeholder="Cari tiket atau masalah" value={search} /></label>
            <div aria-label="Filter status tiket" className="cs-status-filters">
              {[{ key: "all", label: "Semua" }, { key: "open", label: "Baru" }, { key: "in_progress", label: "Diproses" }, { key: "resolved", label: "Selesai" }].map((filter) => <button aria-pressed={statusFilter === filter.key} className={statusFilter === filter.key ? "is-active" : ""} key={filter.key} onClick={() => setStatusFilter(filter.key)} type="button">{filter.label}</button>)}
            </div>
            <div className="cs-ticket-list-items">
              {filteredTickets.map((ticketItem) => (
                <button aria-pressed={selectedId === ticketItem.ticket_id} className={`cs-ticket-list-item${selectedId === ticketItem.ticket_id ? " is-selected" : ""}`} key={ticketItem.ticket_id} onClick={() => setSelectedId(ticketItem.ticket_id)} type="button">
                  <span className="cs-ticket-list-item-top"><strong>{ticketItem.ticket_code}</strong><span className={`cs-status cs-status--${ticketItem.status}`}>{statusLabels[ticketItem.status]}</span></span>
                  <span className="cs-ticket-list-category">{ticketItem.issue_category}{ticketItem.priority === "high" && <b>Prioritas tinggi</b>}</span>
                  <span className="cs-ticket-list-summary">{ticketItem.issue_summary}</span>
                  <span className="cs-ticket-list-bottom"><span>{ticketItem.message_count} pesan</span><time>{formatDate(ticketItem.updated_at)}</time></span>
                </button>
              ))}
              {!filteredTickets.length && <p className="cs-empty-state">Belum ada tiket pada filter ini.</p>}
            </div>
          </section>

          <section className="cs-ticket-detail" aria-label="Detail tiket terpilih">
            {selectedTicket ? (
              <>
                <header className="cs-ticket-detail-header">
                  <div><p className="cs-eyebrow">DETAIL TIKET</p><h2>{selectedTicket.ticket_code}</h2><span>Dibuat {formatDate(selectedTicket.created_at)}</span></div>
                  <select aria-label="Ubah status tiket" disabled={busy} onChange={(event) => setTicketStatus(event.target.value)} value={selectedTicket.status}>
                    <option value="open">Baru</option><option value="in_progress">Diproses</option><option value="resolved">Selesai</option>
                  </select>
                </header>
                <div className="cs-ticket-analysis">
                  <div className="cs-ticket-analysis-title"><span>RINGKASAN AWAL</span><span className={`cs-priority cs-priority--${selectedTicket.priority}`}>{selectedTicket.priority === "high" ? "Prioritas tinggi" : "Normal"}</span></div>
                  <strong>{selectedTicket.issue_category}</strong>
                  <p>{selectedTicket.issue_summary}</p>
                  <small>Ringkasan otomatis dari kata kunci percakapan. Baca transkrip lengkap sebelum merespons.</small>
                </div>
                <div className="cs-ticket-customer"><span className="cs-ticket-customer-avatar">{selectedTicket.customer_name?.[0] || "P"}</span><div><strong>{selectedTicket.customer_name || "Pelanggan tanpa akun"}</strong><span>{selectedTicket.customer_email || "Tiket dibuat tanpa registrasi"}</span></div></div>
                <div className="cs-ticket-transcript-heading"><h3>Transkrip percakapan</h3><span>{selectedTicket.transcript?.length || 0} pesan</span></div>
                <div className="cs-ticket-transcript">
                  {(selectedTicket.transcript || []).map((message, index) => (
                    <article className={`cs-transcript-message cs-transcript-message--${message.sender}`} key={`${message.created_at || "message"}-${index}`}>
                      <div className="cs-transcript-message-meta"><strong>{message.sender === "user" ? "Pelanggan" : "GOLFZON Assist"}</strong><time>{message.created_at ? formatDate(message.created_at) : ""}</time></div>
                      <p>{message.text}</p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="cs-no-ticket"><span><FontAwesomeIcon aria-hidden="true" icon={faTicket} /></span><h2>Pilih tiket untuk ditinjau</h2><p>Ringkasan masalah dan seluruh percakapan bot-pelanggan akan tampil di sini.</p></div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}

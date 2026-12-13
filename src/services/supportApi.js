const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/$/, "");

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Tidak dapat terhubung ke server. Coba lagi sebentar.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "Permintaan tiket gagal.");
  return payload;
}

export const supportApi = {
  chatAssistant: (message, history) => request("/app/support/assistant/chat", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  }),
  createTicket: (transcript) => request("/app/support/tickets", {
    method: "POST",
    body: JSON.stringify({ transcript }),
  }),
  appendMessage: (ticketId, accessToken, message) => request(`/app/support/tickets/${encodeURIComponent(ticketId)}/messages`, {
    method: "POST",
    body: JSON.stringify({ access_token: accessToken, message }),
  }),
  getCsTickets: (token) => request("/app/support/cs/tickets", {
    headers: { Authorization: `Bearer ${token}` },
  }),
  getCsTicket: (token, ticketId) => request(`/app/support/cs/tickets/${encodeURIComponent(ticketId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  }),
  updateCsTicketStatus: (token, ticketId, status) => request(`/app/support/cs/tickets/${encodeURIComponent(ticketId)}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  }),
};

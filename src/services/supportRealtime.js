const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const isConfigured = Boolean(supabaseUrl && supabaseAnonKey);
let clientPromise;

function getClient() {
  if (!isConfigured) return Promise.resolve(null);
  clientPromise ||= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    }),
  );
  return clientPromise;
}

function subscribe(channelName, onChange) {
  if (!isConfigured) return () => {};
  let active = true;
  let channel;
  void getClient()
    .then((supabase) => {
      if (!active || !supabase) return;
      channel = supabase
        .channel(channelName)
        .on("broadcast", { event: "ticket_changed" }, ({ payload }) => onChange(payload))
        .subscribe();
    })
    .catch(() => {});
  return () => {
    active = false;
    if (channel) void getClient().then((supabase) => supabase?.removeChannel(channel));
  };
}

export const subscribeToSupportInbox = (onChange) => subscribe("support:events", onChange);
export const subscribeToSupportTicket = (ticketId, onChange) =>
  subscribe("support:events", (payload) => {
    if (payload?.ticket_id === ticketId) onChange(payload);
  });
export const isSupportRealtimeConfigured = isConfigured;

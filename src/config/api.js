const configuredApiUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
const browserProtocol = typeof window !== "undefined" && window.location.protocol === "https:"
  ? "https:"
  : "http:";
const browserHostname = typeof window !== "undefined" && window.location.hostname
  ? window.location.hostname
  : "localhost";

export const API_BASE_URL = (configuredApiUrl || `${browserProtocol}//${browserHostname}:8000`).replace(/\/$/, "");

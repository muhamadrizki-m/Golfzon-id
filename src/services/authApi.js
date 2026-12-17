import axios from "axios";
import { API_BASE_URL } from "../config/api.js";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
});

async function request(path, options = {}) {
  try {
    const response = await api.request({
      url: path,
      method: options.method || "GET",
      data: options.body === undefined ? undefined : JSON.parse(options.body),
      headers: { "Content-Type": "application/json", ...options.headers },
    });
    return response.data;
  } catch (error) {
    const message =
      error.response?.data?.message ||
      (error.code === "ECONNABORTED"
        ? "Koneksi ke server melewati batas waktu."
        : "Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.");
    throw new Error(message, { cause: error });
  }
}

export const authApi = {
  requestPasswordReset: (email) =>
    request("/app/auth/password-reset/request-otp", { method: "POST", body: JSON.stringify({ email }) }),
  completePasswordReset: (email, code, password) =>
    request("/app/auth/password-reset/complete", { method: "POST", body: JSON.stringify({ email, code, password }) }),
  login: (credentials) => request("/app/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  verifyLoginOtp: (email, code) =>
    request("/app/auth/login/verify-otp", { method: "POST", body: JSON.stringify({ email, code }) }),
  resendLoginOtp: (email) =>
    request("/app/auth/login/resend-otp", { method: "POST", body: JSON.stringify({ email }) }),
  register: (details) =>
    request("/app/auth/register/request-otp", { method: "POST", body: JSON.stringify(details) }),
  verifyRegistrationOtp: (email, code) =>
    request("/app/auth/register/verify-otp", { method: "POST", body: JSON.stringify({ email, code }) }),
  resendRegistrationOtp: (email) =>
    request("/app/auth/register/resend-otp", { method: "POST", body: JSON.stringify({ email }) }),
  googleLogin: (credential) =>
    request("/app/auth/google", { method: "POST", body: JSON.stringify({ credential, flow: "login" }) }),
  googleRegister: (credential, password) =>
    request("/app/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential, password, flow: "register" }),
    }),
  requestAccountChangeOtp: (details) =>
    request("/app/auth/account-change/request-otp", { method: "POST", body: JSON.stringify(details) }),
  verifyAccountChangeOtp: (details) =>
    request("/app/auth/account-change/verify-otp", { method: "POST", body: JSON.stringify(details) }),
  uploadAvatar: (imageData) =>
    request("/app/auth/profile/avatar", { method: "POST", body: JSON.stringify(imageData) }),
  me: () => request("/app/auth/me"),
  logout: () => request("/app/auth/logout", { method: "POST", body: "{}" }),
};

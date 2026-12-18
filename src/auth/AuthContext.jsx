import { useEffect, useRef, useState } from "react";
import { authApi } from "../services/authApi";

import { AuthContext } from "./useAuth.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authRevision = useRef(0);

  function beginAuthTransition() {
    authRevision.current += 1;
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    const revision = authRevision.current;
    authApi
      .me()
      .then(({ user: currentUser }) => {
        if (active && revision === authRevision.current) setUser(currentUser);
      })
      .catch(() => {
        if (active && revision === authRevision.current) setUser(null);
      })
      .finally(() => {
        if (active && revision === authRevision.current) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    beginAuthTransition();
    const result = await authApi.login(credentials);
    if (result.user) setUser(result.user);
    return result;
  }

  async function verifyLoginOtp(email, code) {
    beginAuthTransition();
    const result = await authApi.verifyLoginOtp(email, code);
    setUser(result.user);
    return result;
  }

  async function resendLoginOtp(email) {
    return authApi.resendLoginOtp(email);
  }

  async function register(details) {
    return authApi.register(details);
  }

  async function verifyRegistrationOtp(email, code) {
    return authApi.verifyRegistrationOtp(email, code);
  }

  async function resendRegistrationOtp(email) {
    return authApi.resendRegistrationOtp(email);
  }

  async function googleLogin(credential) {
    beginAuthTransition();
    const result = await authApi.googleLogin(credential);

    if (!result.user?.user_id) {
      throw new Error("Masuk Google berhasil, tetapi data akun tidak lengkap.");
    }

    let session;
    try {
      session = await authApi.me();
    } catch {
      setUser(null);
      await authApi.logout().catch(() => {});
      throw new Error(
        "Masuk Google berhasil, tetapi sesi browser tidak dapat diverifikasi. Coba masuk kembali.",
      );
    }

    if (session.user?.user_id !== result.user.user_id) {
      setUser(null);
      await authApi.logout().catch(() => {});
      throw new Error(
        "Sesi browser tidak cocok dengan akun Google yang dipilih. Sesi lama sudah dibersihkan; silakan masuk kembali.",
      );
    }

    setUser(session.user);
    return result;
  }

  async function googleRegister(credential, password) {
    return authApi.googleRegister(credential, password);
  }

  async function logout() {
    beginAuthTransition();
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      try {
        window.sessionStorage.removeItem("golfzon-pending-qris-v1");
      } catch {
        /* Storage may be disabled. */
      }
    }
  }

  function updateUser(updatedUser) {
    setUser(updatedUser);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        verifyLoginOtp,
        resendLoginOtp,
        register,
        verifyRegistrationOtp,
        resendRegistrationOtp,
        googleLogin,
        googleRegister,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

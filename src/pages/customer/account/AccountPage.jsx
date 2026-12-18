import { t, useLanguage } from "../../../i18n/language.js";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCamera,
  faChevronRight,
  faShieldHalved,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../../../auth/useAuth.js";
import { authApi } from "../../../services/authApi.js";
import NavbarDashboardCustomer from "../../../components/customer/navbar/NavbarDashboardCustomer.jsx";
import "../../../styles/AccountPage.css";

const PROFILE_STORAGE_KEY = "golfzon-user-profile";

function readProfile() {
  try {
    const savedProfile = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) || "null");
    return savedProfile && typeof savedProfile === "object" ? savedProfile : {};
  } catch {
    return {};
  }
}

export default function AccountPage() {
  const language = useLanguage();
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const activeSection = ["info", "history", "active"].includes(searchParams.get("section"))
    ? searchParams.get("section")
    : "info";
  const [profile, setProfile] = useState(readProfile);
  const [savedMessage, setSavedMessage] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const avatarInputRef = useRef(null);
  const [accountChangeMode, setAccountChangeMode] = useState("");
  const [accountChangeStep, setAccountChangeStep] = useState("notice");
  const [accountChangeEmail, setAccountChangeEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [accountChangeOtp, setAccountChangeOtp] = useState("");
  const [accountChangeMessage, setAccountChangeMessage] = useState("");
  const [accountChangeBusy, setAccountChangeBusy] = useState(false);
  const [form, setForm] = useState(() => {
    const savedProfile = readProfile();
    return {
      name: user?.nama || user?.name || savedProfile.name || "",
      email: user?.email || savedProfile.email || "",
      phone: user?.phone || savedProfile.phone || "",
    };
  });

  useEffect(() => {
    const previousTitle = document.title;
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const previousViewportContent = viewportMeta?.content;
    const isMobileViewport = window.matchMedia("(max-width: 700px)").matches;
    document.body.classList.add("account-page-body");
    if (isMobileViewport) {
      document.documentElement.classList.add("account-page-no-zoom");
      if (viewportMeta) {
        viewportMeta.content = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
      }
    }
    document.title = t("GOLFZON ID | Informasi Akun");

    return () => {
      document.body.classList.remove("account-page-body");
      document.documentElement.classList.remove("account-page-no-zoom");
      if (viewportMeta && previousViewportContent) viewportMeta.content = previousViewportContent;
      document.title = previousTitle;
    };
  }, [language]);

  function saveProfile(event) {
    event.preventDefault();
    const nextProfile = {
      ...profile,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    setProfile(nextProfile);
    setSavedMessage("Informasi tersimpan di browser ini.");
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoMessage("Pilih file foto dengan format gambar.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoMessage("Ukuran foto maksimal 5 MB.");
      return;
    }

    try {
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 512 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();

      const { user: updatedUser } = await authApi.uploadAvatar({
        image_data: canvas.toDataURL("image/webp", 0.82),
      });
      updateUser(updatedUser);
      const nextProfile = {
        ...profile,
        avatarUrl: updatedUser.avatar_url,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      };
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      setProfile(nextProfile);
      setPhotoMessage("Foto profil diperbarui.");
      window.dispatchEvent(new Event("storage"));
    } catch {
      setPhotoMessage("Foto tidak dapat diproses. Coba pilih file gambar lain.");
    }
  }

  function openAccountChange(mode) {
    setAccountChangeMode(mode);
    setAccountChangeStep("notice");
    setAccountChangeEmail("");
    setNewPassword("");
    setConfirmNewPassword("");
    setAccountChangeOtp("");
    setAccountChangeMessage("");
  }

  async function sendAccountChangeOtp(event) {
    event?.preventDefault?.();
    if (accountChangeMode === "password" && newPassword !== confirmNewPassword) {
      setAccountChangeMessage("Konfirmasi kata sandi belum sama.");
      return;
    }
    setAccountChangeBusy(true);
    setAccountChangeMessage("");
    try {
      const payload = { purpose: accountChangeMode };
      if (accountChangeMode === "email") payload.email = accountChangeEmail.trim();
      if (accountChangeMode === "password") payload.password = newPassword;
      await authApi.requestAccountChangeOtp(payload);
      setAccountChangeStep("otp");
      setAccountChangeMessage("");
    } catch (error) {
      setAccountChangeMessage(error.message);
    } finally {
      setAccountChangeBusy(false);
    }
  }

  async function verifyAccountChangeOtp(event) {
    event.preventDefault();
    setAccountChangeBusy(true);
    setAccountChangeMessage("");
    try {
      const result = await authApi.verifyAccountChangeOtp({
        purpose: accountChangeMode,
        code: accountChangeOtp.trim(),
      });
      updateUser(result.user);
      if (accountChangeMode === "email") {
        setForm((current) => ({ ...current, email: result.user.email }));
        const nextProfile = { ...profile, email: result.user.email };
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
        setProfile(nextProfile);
      }
      setAccountChangeMode("");
      setSavedMessage(
        accountChangeMode === "email" ? "Email berhasil diperbarui." : "Kata sandi berhasil diperbarui.",
      );
    } catch (error) {
      setAccountChangeMessage(error.message);
    } finally {
      setAccountChangeBusy(false);
    }
  }

  const avatarUrl = user?.avatar_url || profile.avatarUrl || profile.photoUrl || profile.picture || "";

  if (activeSection !== "info")
    return (
      <Navigate
        replace
        to={activeSection === "history" ? "/my-booking?tab=history" : "/my-booking?tab=upcoming"}
      />
    );
  return (
    <div className="account-page">
      <NavbarDashboardCustomer hideMobileTopBar />
      <main className="account-page-main">
        <div className="account-mobile-header">
          <strong>{t("Akun Saya")}</strong>
          {mobileProfileOpen && (
            <button
              className="account-mobile-profile-back account-mobile-profile-back--header"
              onClick={() => setMobileProfileOpen(false)}
              type="button"
            >
              {t("‹ Kembali ke akun")}
            </button>
          )}
        </div>
        <Link className="account-page-back" to="/dashboard">
          <FontAwesomeIcon aria-hidden="true" icon={faArrowLeft} />
          {t("Kembali ke beranda")}
        </Link>
        {!mobileProfileOpen && (
          <section aria-label={t("Ringkasan akun")} className="account-mobile-overview">
            <article className="account-mobile-profile-card">
              <div aria-hidden="true" className="account-mobile-avatar">
                <FontAwesomeIcon icon={faUser} />
                {avatarUrl && (
                  <img
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                    src={avatarUrl}
                  />
                )}
              </div>
              <div className="account-mobile-profile-copy">
                <strong>{form.name || t("Nama akun")}</strong>
                <span>{form.email || user?.email || "Email"}</span>
              </div>
            </article>
            <nav aria-label={t("Menu akun")} className="account-mobile-links">
              <button
                className="account-mobile-link"
                onClick={() => setMobileProfileOpen(true)}
                type="button"
              >
                <span>
                  <strong>{t("Informasi Profil")}</strong>
                  <small>{t("Kelola data pribadi")}</small>
                </span>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className="account-mobile-chevron"
                  icon={faChevronRight}
                />
              </button>
              <Link className="account-mobile-link" to="/">
                <span>
                  <strong>{t("Tentang Kami")}</strong>
                  <small>{t("Kenali GOLFZON")}</small>
                </span>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className="account-mobile-chevron"
                  icon={faChevronRight}
                />
              </Link>
              <Link className="account-mobile-link" to="/help-desk">
                <span>
                  <strong>{t("Pusat Bantuan")}</strong>
                  <small>{t("Cari jawaban dan bantuan")}</small>
                </span>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className="account-mobile-chevron"
                  icon={faChevronRight}
                />
              </Link>
              <Link className="account-mobile-link" to="/contact-us">
                <span>
                  <strong>{t("Hubungi Kami")}</strong>
                  <small>{t("Hubungi tim kami")}</small>
                </span>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className="account-mobile-chevron"
                  icon={faChevronRight}
                />
              </Link>
              <button
                className="account-mobile-link"
                onClick={async () => {
                  await logout().catch(() => {});
                  navigate("/", { replace: true });
                }}
                type="button"
              >
                <span>
                  <strong>{t("Keluar")}</strong>
                  <small>{t("Keluar dari akun")}</small>
                </span>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className="account-mobile-chevron"
                  icon={faChevronRight}
                />
              </button>
            </nav>
          </section>
        )}
        <div
          className={`account-page-layout${!mobileProfileOpen ? " account-page-layout--mobile-hidden" : ""}`}
        >
          <section className="account-page-panel">
            <div className="account-profile-summary">
              <div aria-hidden="true" className="account-profile-avatar">
                <FontAwesomeIcon icon={faUser} />
                {avatarUrl && (
                  <img
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                    src={avatarUrl}
                  />
                )}
              </div>
              <div className="account-profile-identity">
                <strong>{form.name || t("Nama akun")}</strong>
                <span>{form.email || t("Akun GOLFZON")}</span>
              </div>
              <input
                accept="image/*"
                aria-label={t("Pilih foto profil")}
                className="account-photo-input"
                onChange={handlePhotoChange}
                ref={avatarInputRef}
                type="file"
              />
              <button
                className="account-change-photo"
                onClick={() => avatarInputRef.current?.click()}
                type="button"
              >
                <FontAwesomeIcon aria-hidden="true" icon={faCamera} />
                {t("Ganti Foto")}
              </button>
            </div>
            {photoMessage && (
              <p aria-live="polite" className="account-photo-message" role="status">
                {photoMessage}
              </p>
            )}
            <form className="account-info-form" onSubmit={saveProfile}>
              <h3 className="account-info-subheading">{t("Data Pribadi")}</h3>
              <div className="account-info-fields">
                <label>
                  <span>{t("Nama")}</span>
                  <input
                    autoComplete="name"
                    maxLength="100"
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    required
                    value={form.name}
                  />
                </label>
                <label>
                  <span>{t("Alamat email")}</span>
                  <input
                    aria-label={t("Ubah email dengan verifikasi OTP")}
                    onClick={() => openAccountChange("email")}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openAccountChange("email");
                      }
                    }}
                    readOnly
                    value={form.email}
                  />
                </label>
                <label>
                  <span>{t("Nomor telepon")}</span>
                  <input
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength="20"
                    onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                    placeholder={t("Masukkan nomor telepon")}
                    type="tel"
                    value={form.phone}
                  />
                </label>
                <label className="account-password-field">
                  <span>{t("Kata sandi")}</span>
                  <input
                    aria-label={t("Ubah kata sandi dengan verifikasi OTP")}
                    onClick={() => openAccountChange("password")}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openAccountChange("password");
                      }
                    }}
                    readOnly
                    type="text"
                    value="••••••••"
                  />
                </label>
              </div>
              <div aria-live="polite" className="account-info-form-footer">
                <p>{savedMessage || ""}</p>
                <button type="submit">{t("Simpan perubahan")}</button>
              </div>
            </form>
            <p className="account-page-storage-note">
              <FontAwesomeIcon aria-hidden="true" icon={faShieldHalved} />
              {t("Perubahan profil dari halaman ini saat ini disimpan di browser ini.")}
            </p>
          </section>
        </div>
      </main>
      {accountChangeMode && (
        <div
          className="account-change-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !accountChangeBusy) setAccountChangeMode("");
          }}
        >
          <section
            aria-labelledby="account-change-title"
            aria-modal="true"
            className="account-change-dialog"
            role="dialog"
          >
            <button
              aria-label={t("Tutup")}
              className="account-change-close"
              disabled={accountChangeBusy}
              onClick={() => setAccountChangeMode("")}
              type="button"
            >
              ×
            </button>
            <p className="account-change-eyebrow">{t("VERIFIKASI AKUN")}</p>
            <h2 id="account-change-title">{t("Pemberitahuan!")}</h2>
            <p className="account-change-copy">
              {accountChangeStep === "notice"
                ? t`Untuk mengubah ${accountChangeMode === "email" ? "email" : t("kata sandi")}, masukkan kode OTP dari email Anda (${user?.email || form.email}).`
                : t`Kode OTP sudah dikirim ke email akunmu (${user?.email || form.email}). Masukkan kode untuk melanjutkan perubahan.`}
            </p>
            {accountChangeStep === "notice" ? (
              <form onSubmit={sendAccountChangeOtp}>
                {accountChangeMode === "email" ? (
                  <label className="account-change-field">
                    <span>{t("Email baru")}</span>
                    <input
                      autoComplete="email"
                      onChange={(event) => setAccountChangeEmail(event.target.value)}
                      placeholder="nama@email.com"
                      required
                      type="email"
                      value={accountChangeEmail}
                    />
                  </label>
                ) : (
                  <>
                    <label className="account-change-field">
                      <span>{t("Kata sandi baru")}</span>
                      <input
                        autoComplete="new-password"
                        minLength="8"
                        onChange={(event) => setNewPassword(event.target.value)}
                        required
                        type="password"
                        value={newPassword}
                      />
                    </label>
                    <label className="account-change-field">
                      <span>{t("Konfirmasi kata sandi baru")}</span>
                      <input
                        autoComplete="new-password"
                        minLength="8"
                        onChange={(event) => setConfirmNewPassword(event.target.value)}
                        required
                        type="password"
                        value={confirmNewPassword}
                      />
                    </label>
                  </>
                )}
                {accountChangeMessage && (
                  <p aria-live="polite" className="account-change-message" role="status">
                    {t(accountChangeMessage)}
                  </p>
                )}
                <button className="account-change-submit" disabled={accountChangeBusy} type="submit">
                  {accountChangeBusy ? t("Mengirim OTP…") : t("Kirim OTP")}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyAccountChangeOtp}>
                <label className="account-change-field">
                  <span>{t("Kode OTP")}</span>
                  <input
                    autoComplete="one-time-code"
                    autoFocus
                    inputMode="numeric"
                    maxLength="6"
                    minLength="6"
                    onChange={(event) => setAccountChangeOtp(event.target.value.replace(/\D/g, ""))}
                    pattern="[0-9]{6}"
                    placeholder="000000"
                    required
                    value={accountChangeOtp}
                  />
                </label>
                {accountChangeMessage && (
                  <p aria-live="polite" className="account-change-message" role="status">
                    {t(accountChangeMessage)}
                  </p>
                )}
                <button className="account-change-submit" disabled={accountChangeBusy} type="submit">
                  {accountChangeBusy ? t("Memverifikasi…") : t("Verifikasi dan ubah")}
                </button>
                <button
                  className="account-change-resend"
                  disabled={accountChangeBusy}
                  onClick={() => sendAccountChangeOtp()}
                  type="button"
                >
                  {t("Kirim ulang OTP")}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

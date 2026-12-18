import { supportText } from "../../utils/displayLabels.js";
import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../config/api.js";
import { useSiteMedia } from "../../services/siteMedia.js";
import SupportLayout from "./SupportLayout.jsx";

const ALL_FAQS = "Semua pertanyaan";

export default function HelpDesk() {
  const [category, setCategory] = useState(ALL_FAQS);
  const siteImage = useSiteMedia();
  const [supportQuestions, setSupportQuestions] = useState([]);
  const [supportCategories, setSupportCategories] = useState([ALL_FAQS]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const resultsRef = useRef(null);
  const helpTopics = supportCategories.slice(1);

  useEffect(() => {
    let active = true;
    axios
      .get(`${API_BASE_URL}/app/support/faqs`)
      .then(({ data }) => {
        if (!active) return;
        const faqs = Array.isArray(data.faqs) ? data.faqs : [];
        const categoryOrder = ["Akun", "Fasilitas", "Booking", "Pembayaran"];
        const availableCategories = new Set(faqs.map((item) => item.category).filter(Boolean));
        setSupportQuestions(faqs);
        setSupportCategories([ALL_FAQS, ...categoryOrder.filter((item) => availableCategories.has(item))]);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredQuestions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
    return supportQuestions.filter((item) => {
      const matchesCategory = category === ALL_FAQS || item.category === category;
      const matchesSearch =
        !normalizedSearch ||
        `${supportText(item.question)} ${supportText(item.answer)} ${supportText(item.category)} ${item.question} ${item.answer}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });
  }, [category, search, supportQuestions]);

  function selectCategory(nextCategory) {
    setCategory(nextCategory);
    setSearch("");
    window.requestAnimationFrame(() => {
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      resultsRef.current?.scrollIntoView({ behavior, block: "start" });
    });
  }

  const heroContent = (
    <div className="helpdesk-hero-tools">
      <label className="helpdesk-hero-search">
        <span className="helpdesk-visually-hidden">Cari pertanyaan</span>
        <FontAwesomeIcon aria-hidden="true" icon={faMagnifyingGlass} />
        <input
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari jawaban, misalnya kode OTP atau pembayaran"
          type="search"
          value={search}
        />
        {search && (
          <button aria-label="Hapus pencarian" onClick={() => setSearch("")} type="button">
            ×
          </button>
        )}
      </label>
      <div aria-label="Topik populer" className="helpdesk-popular-topics">
        <span>Topik populer</span>
        <button aria-pressed={category === ALL_FAQS} onClick={() => selectCategory(ALL_FAQS)} type="button">
          Semua pertanyaan
        </button>
        {helpTopics.map((topic) => (
          <button
            aria-pressed={category === topic}
            key={topic}
            onClick={() => selectCategory(topic)}
            type="button"
          >
            {supportText(topic)}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <SupportLayout
      description="Cari jawaban seputar akun, fasilitas, pemesanan, dan pembayaran GOLFZON."
      heroClassName="support-hero--helpdesk"
      heroContent={heroContent}
      heroImage={siteImage("help-desk.hero")}
      heroImageAlt="Ilustrasi pegolf yang sedang mencari jawaban"
      heroImageAsBackground
      pageClassName="support-page--helpdesk"
      pageTitle="GOLFZON ID | Pusat Bantuan"
      title="Pusat Bantuan"
    >
      <section aria-label="Daftar pertanyaan dan jawaban" className="helpdesk-results" ref={resultsRef}>
        <div className="helpdesk-results-heading">
          <div>
            <p className="support-section-kicker">PERTANYAAN UMUM</p>
            <h2>{category === ALL_FAQS ? "Bagaimana kami bisa membantu?" : supportText(category)}</h2>
          </div>
          <span>{filteredQuestions.length} pertanyaan</span>
        </div>
        {loading ? (
          <div aria-live="polite" className="helpdesk-empty">
            <p>Memuat pertanyaan umum…</p>
          </div>
        ) : loadError ? (
          <div className="helpdesk-empty" role="alert">
            <h3>Pertanyaan belum dapat dimuat.</h3>
            <p>Coba lagi nanti atau hubungi tim kami.</p>
            <Link className="support-primary-link" to="/contact-us">
              Hubungi kami <span aria-hidden="true">↗</span>
            </Link>
          </div>
        ) : filteredQuestions.length ? (
          <div className="helpdesk-list">
            {filteredQuestions.map((item) => (
              <details className="helpdesk-item" key={item.question}>
                <summary>
                  <span className="helpdesk-item-question">{supportText(item.question)}</span>
                  <span aria-hidden="true" className="helpdesk-item-toggle">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="m7 10 5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </summary>
                <div className="helpdesk-answer">
                  <p>{supportText(item.answer)}</p>
                </div>
              </details>
            ))}
          </div>
        ) : (
          <div className="helpdesk-empty">
            <h3>Belum menemukan jawaban yang cocok.</h3>
            <p>Coba kata kunci lain atau hubungi kami untuk melihat lokasi cabang.</p>
            <Link className="support-primary-link" to="/contact-us">
              Hubungi kami <span aria-hidden="true">↗</span>
            </Link>
          </div>
        )}
      </section>

      <section className="helpdesk-contact-cta">
        <div>
          <p className="support-section-kicker">MASIH PERLU BANTUAN?</p>
          <h2>Kami siap membantu Anda menemukan cabang.</h2>
          <p>Lihat alamat dan arah menuju lokasi GOLFZON di Jakarta.</p>
        </div>
        <Link className="support-dark-link" to="/contact-us">
          Hubungi Kami <span aria-hidden="true">→</span>
        </Link>
      </section>
    </SupportLayout>
  );
}

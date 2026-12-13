import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import SupportLayout from "./SupportLayout.jsx";
import { supportCategories, supportQuestions } from "./supportFaqs.js";

export default function HelpDesk() {
  const [category, setCategory] = useState(supportCategories[0]);
  const [search, setSearch] = useState("");
  const filteredQuestions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
    return supportQuestions.filter((item) => {
      const matchesCategory = category === supportCategories[0] || item.category === category;
      const matchesSearch = !normalizedSearch || `${item.question} ${item.answer} ${item.category}`.toLocaleLowerCase("id-ID").includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });
  }, [category, search]);

  return (
    <SupportLayout
      description="Temukan jawaban untuk pertanyaan seputar akun, fasilitas, booking, dan pembayaran GOLFZON."
      eyebrow="BANTUAN GOLFZON"
      pageTitle="GOLFZON ID | Help Desk"
      title={<>Ada yang ingin<br />Anda tanyakan?</>}
    >
      <section aria-label="Cari jawaban Help Desk" className="helpdesk-search-panel">
        <div className="helpdesk-search-label">
          <p className="support-section-kicker">HELP DESK</p>
          <p>{supportQuestions.length} jawaban untuk membantu rencana bermain Anda.</p>
        </div>
        <label className="helpdesk-search">
          <FontAwesomeIcon aria-hidden="true" icon={faMagnifyingGlass} />
          <input onChange={(event) => setSearch(event.target.value)} placeholder="Cari topik, misalnya OTP atau pembayaran" type="search" value={search} />
          {search && <button aria-label="Hapus pencarian" onClick={() => setSearch("")} type="button">×</button>}
        </label>
      </section>

      <div aria-label="Kategori pertanyaan" className="helpdesk-categories" role="group">
        {supportCategories.map((item) => (
          <button aria-pressed={category === item} className={category === item ? "is-active" : ""} key={item} onClick={() => setCategory(item)} type="button">{item}</button>
        ))}
      </div>

      <section aria-label="Daftar pertanyaan dan jawaban" className="helpdesk-results">
        <div className="helpdesk-results-heading">
          <div>
            <p className="support-section-kicker">PERTANYAAN UMUM</p>
            <h2>{category === supportCategories[0] ? "Bagaimana kami bisa membantu?" : category}</h2>
          </div>
          <span>{filteredQuestions.length} pertanyaan</span>
        </div>
        {filteredQuestions.length ? (
          <div className="helpdesk-list">
            {filteredQuestions.map((item, index) => (
              <details className="helpdesk-item" key={item.question}>
                <summary>
                  <span className="helpdesk-item-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="helpdesk-item-question">{item.question}</span>
                  <span aria-hidden="true" className="helpdesk-item-toggle" />
                </summary>
                <div className="helpdesk-answer"><p>{item.answer}</p></div>
              </details>
            ))}
          </div>
        ) : (
          <div className="helpdesk-empty">
            <h3>Belum menemukan jawaban yang cocok.</h3>
            <p>Coba kata kunci lain atau hubungi kami untuk melihat lokasi outlet.</p>
            <Link className="support-primary-link" to="/contact-us">Buka Contact Us <span aria-hidden="true">↗</span></Link>
          </div>
        )}
      </section>

      <section className="helpdesk-contact-cta">
        <div>
          <p className="support-section-kicker">MASIH PERLU BANTUAN?</p>
          <h2>Kami siap membantu Anda menemukan outlet.</h2>
          <p>Lihat alamat dan arah menuju lokasi GOLFZON di Jakarta.</p>
        </div>
        <Link className="support-dark-link" to="/contact-us">Contact Us <span aria-hidden="true">→</span></Link>
      </section>
    </SupportLayout>
  );
}

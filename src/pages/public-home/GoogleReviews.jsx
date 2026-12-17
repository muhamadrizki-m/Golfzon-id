import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faBolt, faBullseye, faQuoteRight } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "../../config/api.js";

function ExternalLink({ href, children }) {
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    children
  );
}

function mapsUrl(outlet) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(outlet.name + " Jakarta");
}

const icons = [faHouse, faBolt, faBullseye];

async function loadReviews(outlet, signal) {
  try {
    const response = await fetch(API_BASE_URL + "/app/facility/reviews/" + outlet.sourceOutletId, { signal });
    if (!response.ok) return null;
    const data = await response.json();
    return { outlet, data };
  } catch {
    return null;
  }
}

function selectCards(results) {
  const places = results.filter(Boolean);
  const comments = places
    .flatMap(({ outlet, data }) =>
      (data.reviews ?? []).map((review, rank) => ({ review, rank, outlet, data })),
    )
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3);
  return comments.length ? comments : places.filter(({ data }) => Number.isFinite(data.rating));
}

function ReviewCards({ locations }) {
  const [cards, setCards] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(locations.map((outlet) => loadReviews(outlet, controller.signal))).then((results) => {
      if (!controller.signal.aborted) setCards(selectCards(results));
    });
    return () => controller.abort();
  }, [locations]);
  if (!cards) return <p role="status">Memuat ulasan…</p>;
  if (!cards.length)
    return (
      <div className="public-home-testimonial-figure">
        <p role="status">Ulasan belum tersedia. Lihat di Google Maps untuk cabang berikut.</p>
        {locations.map((item) => (
          <ExternalLink key={item.id} href={mapsUrl(item)}>
            {item.name} ↗
          </ExternalLink>
        ))}
      </div>
    );
  return (
    <div className="public-home-testimonial-figure">
      {cards.map(({ review, outlet, data }, index) => (
        <article className="public-home-testimonial-card" key={outlet.id + index}>
          <span className="public-home-testimonial-icon" aria-hidden="true">
            <FontAwesomeIcon icon={icons[index]} />
          </span>
          <div>
            {review ? (
              <>
                <p dir="auto">{review.text}</p>
                <div className="testimonial-byline">
                  <ExternalLink href={review.profile}>{review.author}</ExternalLink> · ★ {review.rating}/5{" "}
                  {review.when && " · " + review.when}
                </div>
              </>
            ) : (
              <p>
                <strong>★ {data.rating}/5</strong> · {data.total?.toLocaleString("id-ID")} penilaian
              </p>
            )}
            <div className="testimonial-source">
              {outlet.name} ·{" "}
              <ExternalLink href={review?.url || data.url || mapsUrl(outlet)}>Google Maps ↗</ExternalLink>
              {data.providers?.map(({ name, url }) => (
                <ExternalLink key={name} href={url}>
                  {" "}
                  {name}
                </ExternalLink>
              ))}
            </div>
          </div>
          {review && (
            <FontAwesomeIcon
              className="public-home-testimonial-quote"
              icon={faQuoteRight}
              aria-hidden="true"
            />
          )}
        </article>
      ))}
    </div>
  );
}

export default function GoogleReviews({ locations }) {
  const [visible, setVisible] = useState(false);
  const section = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={section} className="public-home-testimonial" aria-labelledby="testimonial-title">
      <div className="public-home-testimonial-copy">
        <h2 id="testimonial-title">What Our Clients Say</h2>
        <p>Pengalaman pelanggan di cabang GOLFZON Jakarta.</p>
      </div>
      {visible && <ReviewCards locations={locations} />}
    </section>
  );
}

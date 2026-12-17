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

async function loadReviews(outlet, signal) {
  try {
    const response = await fetch(API_BASE_URL + "/app/facility/reviews/" + outlet.sourceOutletId, { signal });
    if (!response.ok) return [];
    const data = await response.json();
    return data.reviews.map((review, rank) => ({ review, rank, outlet, data }));
  } catch {
    return [];
  }
}

function ReviewCards({ locations }) {
  const [cards, setCards] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(locations.map((outlet) => loadReviews(outlet, controller.signal))).then((groups) => {
      if (!controller.signal.aborted)
        setCards(
          groups
            .flat()
            .sort((a, b) => a.rank - b.rank)
            .slice(0, 3),
        );
    });
    return () => controller.abort();
  }, [locations]);
  if (!cards) return <p role="status">Memuat ulasan…</p>;
  if (!cards.length)
    return (
      <div className="review-attribution">
        {" "}
        {locations.map((item) => (
          <ExternalLink key={item.id} href={mapsUrl(item)}>
            {item.name} di Google Maps ↗
          </ExternalLink>
        ))}{" "}
      </div>
    );
  return (
    <div className="google-review-grid">
      {cards.map(({ review, rank, outlet, data }) => (
        <article key={outlet.id + rank} className="google-review-panel">
          <div className="review-summary">
            <strong>{outlet.name}</strong>
          </div>
          <figure>
            <figcaption>
              <ExternalLink href={review.profile}>{review.author}</ExternalLink>
              <span>{review.when}</span>
            </figcaption>
            <div className="review-stars" aria-label={`${review.rating} dari 5 bintang`}>
              {"★".repeat(review.rating)}
              {"☆".repeat(5 - review.rating)}
            </div>
            <blockquote dir="auto">{review.text}</blockquote>
            {review.url && <ExternalLink href={review.url}>Lihat ulasan asli ↗</ExternalLink>}
          </figure>
          <div className="review-attribution">
            <ExternalLink href={data?.url || mapsUrl(outlet)}>Buka di Google Maps ↗</ExternalLink>
            {data?.providers?.map(({ name, url }) => (
              <ExternalLink key={name} href={url}>
                {name}
              </ExternalLink>
            ))}
          </div>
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

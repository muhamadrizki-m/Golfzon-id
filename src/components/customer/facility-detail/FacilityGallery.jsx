import "../../../styles/FacilityGallery.css";

export default function FacilityGallery({ image, title, outlet }) {
  return (
    <figure className="facility-gallery">
      <img src={image} alt={`Interior ${title}`} />
      <div className="facility-gallery-label">{outlet}</div>
      <figcaption>1 / 1</figcaption>
    </figure>
  );
}

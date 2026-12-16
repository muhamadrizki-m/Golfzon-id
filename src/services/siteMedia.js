import { useEffect, useState } from "react";
import { API_BASE_URL } from "../config/api.js";
import { assetUrl } from "../config/assets.js";

// Shown until /app/media answers (and if it fails). They point at the same
// Storage files the API returns, so the image does not change on load.
const FALLBACK_MEDIA = {
  "home.hero": assetUrl("facilities/dashboard-golf-hero.png"),
  "home.gallery.main": assetUrl("facilities/golfzon-lounge.webp"),
  "home.gallery.course": assetUrl("facilities/dashboard-golf-hero.png"),
  "home.gallery.wide": assetUrl("pages/register-golfzon-bg-hq.webp"),
  "our-facility.hero": assetUrl("facilities/golfzon-lounge.webp"),
  "support.hero": assetUrl("facilities/golfzon-lounge.webp"),
  "help-desk.hero": assetUrl("pages/helpdesk-faq-hero.png"),
};

let cachedMedia = null;
let pendingRequest = null;

function loadSiteMedia() {
  if (cachedMedia) return Promise.resolve(cachedMedia);
  if (!pendingRequest) {
    pendingRequest = fetch(`${API_BASE_URL}/app/media`)
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error(String(response.status))),
      )
      .then(({ media = {} }) => {
        cachedMedia = media;
        return media;
      })
      .catch(() => {
        pendingRequest = null;
        return {};
      });
  }
  return pendingRequest;
}

export function useSiteMedia() {
  const [media, setMedia] = useState(() => cachedMedia || {});

  useEffect(() => {
    let active = true;
    loadSiteMedia().then((loaded) => {
      if (active) setMedia(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return (key) => media[key] || FALLBACK_MEDIA[key];
}

// Public Supabase Storage bucket for Golfzon images. Only a public URL, no key.
const configuredAssetUrl = import.meta.env.VITE_ASSET_BASE_URL;

export const ASSET_BASE_URL = (
  configuredAssetUrl || "https://zxsaifjtvvktuxljqtdx.supabase.co/storage/v1/object/public/golfzon-assets"
).replace(/\/$/, "");

export function assetUrl(storagePath) {
  return `${ASSET_BASE_URL}/${storagePath}`;
}

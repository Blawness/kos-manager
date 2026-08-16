import {
  OG_ALT,
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgImage,
} from "@/lib/marketing/og-image";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Pratinjau tautan untuk seluruh halaman publik (`/`, `/privasi`, `/syarat`). */
export default function OpengraphImage() {
  return renderOgImage();
}

import {
  OG_ALT,
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgImage,
} from "@/lib/marketing/og-image";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/**
 * X/Twitter tidak memakai `og:image` kalau `twitter:image` tersedia, dan Next
 * tidak menurunkan berkas `opengraph-image` menjadi `twitter-image` secara
 * otomatis. Berkas ini merender kartu yang sama persis.
 */
export default function TwitterImage() {
  return renderOgImage();
}

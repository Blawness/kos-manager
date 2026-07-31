import type { MetadataRoute } from "next";

import { env } from "@/env";

/**
 * Sitemap for the public marketing site. The authenticated sections
 * (dashboard, portal, properties, …) deliberately do not appear here: those
 * URLs are behind sign-in and we already mark them `noindex` via segment
 * metadata. Listing them would invite crawlers to waste requests on auth
 * walls.
 *
 * NOTE: the privacy and terms pages are listed even though their content is
 * still placeholder — see PRD §10 Open Decisions (final copy before launch).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.NEXT_PUBLIC_APP_URL;
  const now = new Date();
  return [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/privasi`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/syarat`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}

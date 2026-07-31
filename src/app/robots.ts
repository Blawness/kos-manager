import type { MetadataRoute } from "next";

import { env } from "@/env";

/**
 * Robots policy. Only the marketing route group is indexable — the auth,
 * owner, and tenant groups set `robots: noindex` via segment metadata, so a
 * crawler that respects the meta tag will skip them too. This file is the
 * belt-and-suspenders crawl barrier for crawlers that ignore `<meta
 * name="robots">` (e.g. AI scrapers).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/portal",
          "/properties",
          "/tenants",
          "/invoices",
          "/settings",
          "/invitation",
          "/sign-in",
          "/sign-up",
        ],
      },
    ],
    sitemap: `${env.NEXT_PUBLIC_APP_URL}/sitemap.xml`,
    host: env.NEXT_PUBLIC_APP_URL,
  };
}

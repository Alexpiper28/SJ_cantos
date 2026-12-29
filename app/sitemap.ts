import type { MetadataRoute } from "next";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cantasjb.vercel.app";

type CancionSlugRow = {
  slug: string;
};

function buildUrl(pathname: string) {
  return new URL(pathname, siteUrl).toString();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: buildUrl("/"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: buildUrl("/canciones"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: buildUrl("/repertorio"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  try {
    const { rows } = await pool.query<CancionSlugRow>(
      "SELECT slug FROM canciones WHERE slug IS NOT NULL AND slug <> '' ORDER BY id DESC"
    );

    const songRoutes: MetadataRoute.Sitemap = (rows ?? []).map((row) => ({
      url: buildUrl(`/canciones/${row.slug}`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...songRoutes];
  } catch {
    return staticRoutes;
  }
}

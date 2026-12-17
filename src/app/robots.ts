import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fanglamarque.com";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/panier", "/api/", "/admin"] }], sitemap: `${base}/sitemap.xml` };
}

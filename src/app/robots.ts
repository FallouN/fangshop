import type { MetadataRoute } from "next";
import { ESSAI, SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (ESSAI) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/panier", "/compte", "/equipe", "/avance/", "/suivi/", "/api/", "/s/"] }], sitemap: `${SITE}/sitemap.xml` };
}

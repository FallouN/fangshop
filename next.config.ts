import type { NextConfig } from "next";
import { politique } from "./src/lib/securite";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const UN_AN = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/webp"],
    deviceSizes: [420, 640, 828, 1200, 1920, 2560],
    imageSizes: [64, 128, 256],
    minimumCacheTTL: 31536000,
    remotePatterns: supabase ? [{ protocol: supabase.protocol.replace(":", "") as "https" | "http", hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/boutique/**" }] : [],
  },
  /** Les anciennes adresses de fanglamarque.com mènent à la bonne page */
  async redirects() {
    return [
      { source: "/archetype", destination: "/archetypes", permanent: true },
      { source: "/collection", destination: "/boutique", permanent: true },
      { source: "/collection/:chapitre/casting/:x", destination: "/chapitres/:chapitre", permanent: true },
      { source: "/collection/:chapitre/:archetype([^.]+)", destination: "/boutique/catalogue?chapitre=:chapitre&archetype=:archetype", permanent: true },
      { source: "/collection/:chapitre([^.]+)", destination: "/chapitres/:chapitre", permanent: true },
      { source: "/personnages/:slug", destination: "/archetypes/:slug", permanent: true },
      { source: "/archetypes", has: [{ type: "query", key: "perso", value: "(?<perso>[a-z0-9-]+)" }], destination: "/archetypes/:perso", permanent: true },
      { source: "/pages/about", destination: "/", permanent: true },
      { source: "/pages/mentions-legales", destination: "/mentions-legales", permanent: true },
      { source: "/boutique/:chapitre(tambali|passage|exposition|feu|ge-am|racine|mbougir)-:archetype(gue-am|jant|miik|djalann|panda|diaak|yaranka|racine|mossane|fod|sukox)", destination: "/boutique/catalogue?chapitre=:chapitre&archetype=:archetype", permanent: true },
      { source: "/commande", destination: "/panier", permanent: false },
      { source: "/admin", destination: "/equipe", permanent: false },
      { source: "/compte/:path((?!mot-de-passe$).+)", destination: "/compte", permanent: true },
      { source: "/evenements", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      // Les pages personnelles reçoivent la leur, plus stricte, dans src/middleware.ts
      { source: "/((?!compte|equipe|avance|suivi).*)", headers: [{ key: "Content-Security-Policy", value: politique(supabase?.origin ?? "", null, process.env.NODE_ENV === "development") }] },
      { source: "/:dossier(models|photos|fonts|video|audio)/:reste*", headers: UN_AN },
    ];
  },
};

export default nextConfig;

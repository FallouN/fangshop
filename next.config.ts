import type { NextConfig } from "next";

/** Les anciennes adresses de fanglamarque.com mènent à la bonne page */
const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  async redirects() {
    return [
      { source: "/archetype", destination: "/archetypes", permanent: true },
      { source: "/collection", destination: "/boutique", permanent: true },
      { source: "/collection/:chapitre/casting/:x", destination: "/chapitres/:chapitre", permanent: true },
      { source: "/collection/:chapitre/:archetype", destination: "/boutique/catalogue?chapitre=:chapitre&archetype=:archetype", permanent: true },
      { source: "/collection/:chapitre", destination: "/chapitres/:chapitre", permanent: true },
      { source: "/personnages/:slug", destination: "/archetypes?perso=:slug", permanent: true },
      { source: "/pages/about", destination: "/", permanent: true },
      { source: "/pages/mentions-legales", destination: "/mentions-legales", permanent: true },
      { source: "/commande", destination: "/panier", permanent: false },
      { source: "/compte/:path((?!mot-de-passe$).+)", destination: "/compte", permanent: true },
      { source: "/evenements", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/models/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/collection/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default nextConfig;

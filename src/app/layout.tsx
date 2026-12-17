import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CartProvider } from "@/components/CartProvider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://fanglamarque.com"),
  title: { default: "FANG, maison de luxe créatif à Dakar", template: "%s, FANG" },
  description:
    "Maison de luxe créatif à Dakar. Saison 0, Nell Fang : des archétypes tirés de vraies vies, des pièces faites à la main au Sénégal.",
  icons: { icon: "/favicon.svg" },
};

/** Les pages relisent le catalogue au plus toutes les 60 secondes : un prix changé par l'équipe apparaît vite. */
export const revalidate = 60;

export const viewport: Viewport = { themeColor: "#1e1917", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <CartProvider>
          <a href="#contenu" className="visually-hidden">Aller au contenu</a>
          <SiteHeader />
          <main id="contenu">{children}</main>
          <SiteFooter />
        </CartProvider>
      </body>
    </html>
  );
}

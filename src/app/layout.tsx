import type { Metadata, Viewport } from "next";
import { Tete } from "@/components/Tete";
import { Pied } from "@/components/Pied";
import { CartProvider } from "@/components/CartProvider";
import { Passage } from "@/components/Passage";
import { Source } from "@/components/Source";
import { getCatalogue } from "@/lib/catalogue";
import { apercu, ESSAI, SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "FANG, maison de luxe créatif à Dakar", template: "%s, FANG" },
  description: "Maison de luxe créatif à Dakar. Des archétypes tirés de vraies vies, des chapitres, et des pièces faites à la main au Sénégal.",
  icons: { icon: "/favicon.svg", apple: "/icone-180.png" },
  openGraph: { siteName: "FANG", locale: "fr_SN", type: "website", images: [apercu("photos/chapitres/tambali/couverture.webp")] },
  robots: ESSAI ? { index: false, follow: false } : undefined,
};
export const viewport: Viewport = { themeColor: "#1e1917", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Les pages relisent le catalogue au plus toutes les 60 secondes, et tout de suite quand l'équipe enregistre. */
export const revalidate = 60;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { chapters, textes, whatsapp } = await getCatalogue();
  const enCours = chapters.find((c) => c.isCurrent) ?? null;
  return (
    <html lang="fr">
      <head>
        <link rel="preload" href="/fonts/Messapia-Bold.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/InstrumentSans.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <a href="#contenu" className="cache">Aller au contenu</a>
        <CartProvider>
          <Passage>
            {textes.annonce ? <p className="annonce">{textes.annonce}</p> : null}
            <Tete chapitre={enCours ? { slug: enCours.slug } : null} />
            <main id="contenu">{children}</main>
            <Pied whatsapp={whatsapp} />
            <Source />
          </Passage>
        </CartProvider>
      </body>
    </html>
  );
}

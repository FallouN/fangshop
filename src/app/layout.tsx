import type { Metadata, Viewport } from "next";
import { Tete } from "@/components/Tete";
import { Pied } from "@/components/Pied";
import { CartProvider } from "@/components/CartProvider";
import { PrixProvider } from "@/components/Prix";
import { Passage } from "@/components/Passage";
import { Source } from "@/components/Source";
import { getCatalogue } from "@/lib/catalogue";
import { LIVRE } from "@/lib/contenu";
import { resoudre } from "@/lib/liens";
import { apercu, ESSAI, SITE } from "@/lib/site";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t, chapters } = await getCatalogue();
  const couverture = chapters.find((c) => c.cover)?.cover;
  return {
    metadataBase: new URL(SITE),
    title: { default: t("seo.titre"), template: "%s, FANG" },
    description: t("seo.description"),
    icons: { icon: "/favicon.svg", apple: "/icone-180.png" },
    openGraph: { siteName: "FANG", locale: "fr_SN", type: "website", images: couverture ? [apercu(couverture)] : undefined },
    robots: ESSAI ? { index: false, follow: false } : undefined,
  };
}
export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getCatalogue()).couleurs.nuit, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

/** Les pages relisent le catalogue au plus toutes les 60 secondes, et tout de suite quand l'équipe enregistre. */
export const revalidate = 60;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { chapters, textes, whatsapp, menu, couleurs, pages, soutien, prixPays, t } = await getCatalogue();
  const ou = { chapitre: chapters.find((c) => c.isCurrent)?.slug ?? null, whatsapp };
  const pied = menu.pied.map((g) => ({ titre: g.titre, liens: resoudre(g.liens, ou) }));
  if (pied[0] && pages.some((p) => p.genre === "journal")) pied[0].liens.push({ label: "Le journal", href: "/journal" });
  if (pied[0] && soutien) pied[0].liens.push({ label: "La carte FANG", href: "/soutien" });
  const legales = [["cgv", "Conditions de vente"], ["conditions-utilisation", "Conditions d'utilisation"], ["conditions-cartes", "Conditions des cartes"], ["confidentialite", "Confidentialité"], ["cookies", "Cookies"]]
    .filter(([slug]) => pages.some((p) => p.slug === slug)).map(([slug, label]) => ({ label, href: `/pages/${slug}` }));
  const teintes = Object.entries(couleurs).filter(([k, v]) => v !== LIVRE.couleurs[k as keyof typeof couleurs]).map(([k, v]) => [`--${k}`, v]);
  return (
    <html lang="fr" style={teintes.length ? (Object.fromEntries(teintes) as React.CSSProperties) : undefined}>
      <head>
        <link rel="preload" href="/fonts/Messapia-Bold.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/InstrumentSans.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <a href="#contenu" className="cache">Aller au contenu</a>
        <noscript><style>{`[data-prix]{visibility:visible!important}`}</style></noscript>
        <PrixProvider regles={prixPays}>
        <CartProvider>
          <Passage>
            {textes.annonce ? <p className="annonce">{textes.annonce}</p> : null}
            <Tete entrees={resoudre(menu.haut, ou)} />
            <main id="contenu">{children}</main>
            <Pied groupes={pied} phrase={t("pied.phrase")} legales={[...legales, { label: "Mentions légales", href: "/mentions-legales" }]} />
            <Source />
          </Passage>
        </CartProvider>
        </PrixProvider>
      </body>
    </html>
  );
}

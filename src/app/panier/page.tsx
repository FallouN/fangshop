import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { Panier } from "./Panier";

export const metadata: Metadata = { title: "Mon panier", robots: { index: false } };

export default async function PagePanier() {
  const { zones, textes, whatsapp, t } = await getCatalogue();
  return <Panier zones={zones} consigne={textes.consigne_paiement ?? ""} whatsapp={whatsapp} mots={{ vide: t("panier.vide"), phraseVide: t("panier.vide.phrase"), moyens: t("panier.moyens"), fait: t("panier.fait") }} />;
}

import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { Panier } from "./Panier";

export const metadata: Metadata = { title: "Mon panier", robots: { index: false } };

export default async function PagePanier() {
  const { zones, textes, whatsapp } = await getCatalogue();
  return <Panier zones={zones} consigne={textes.consigne_paiement ?? ""} whatsapp={whatsapp} />;
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { RendezVous } from "./RendezVous";

export const metadata: Metadata = { title: "Passer à la boutique", description: "Prends rendez vous à la boutique FANG de Ouakam pour essayer une pièce ou faire prendre tes mesures." };

export default async function PageRendezVous() {
  const { textes, whatsapp, t } = await getCatalogue();
  return (
    <div className="page page--texte">
      <h1 className="titre">{t("rdv.titre")}</h1>
      <p className="chapeau">{t("rdv.phrase")}</p>
      {textes.adresse ? <p className="chapeau">{textes.adresse}</p> : null}
      <Suspense><RendezVous whatsapp={whatsapp} /></Suspense>
    </div>
  );
}

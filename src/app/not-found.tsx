import Link from "next/link";
import { getCatalogue } from "@/lib/catalogue";

export default async function Introuvable() {
  const { t } = await getCatalogue();
  return (
    <div className="page page--texte">
      <h1 className="titre">{t("perdu.titre")}</h1>
      <p className="chapeau">{t("perdu.phrase")}</p>
      <div className="rangee"><Link href="/boutique" className="bouton">Voir les chapitres</Link><Link href="/recherche" className="bouton bouton--sombre">Chercher une pièce</Link></div>
    </div>
  );
}

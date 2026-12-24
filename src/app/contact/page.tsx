import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogue } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Écrire à l'atelier" };

export default async function Contact() {
  const { whatsapp, textes, menu, reglages, t } = await getCatalogue();
  const instagram = menu.pied.flatMap((g) => g.liens).find((l) => l.href.includes("instagram.com"))?.href;
  return (
    <div className="page page--texte">
      <h1 className="titre">{t("contact.titre")}</h1>
      <p className="chapeau">{t("contact.phrase")}</p>
      <div className="rangee">
        <a className="bouton" href={`https://wa.me/${whatsapp}`}>Ouvrir WhatsApp</a>
        {reglages.rdv_ouverts === 1 ? <Link className="bouton bouton--sombre" href="/rendez-vous">Prendre rendez vous</Link> : null}
        {textes.email ? <a className="bouton bouton--sombre" href={`mailto:${textes.email}`}>{textes.email}</a> : null}
        {instagram ? <a className="bouton bouton--sombre" href={instagram}>Instagram</a> : null}
      </div>
      {textes.adresse ? <p className="chapeau">{textes.adresse}</p> : null}
    </div>
  );
}

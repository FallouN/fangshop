import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Écrire à l'atelier" };

export default async function Contact() {
  const { whatsapp, textes } = await getCatalogue();
  return (
    <div className="page page--texte">
      <h1 className="titre">Écrire à l&apos;atelier</h1>
      <p className="chapeau">Une question sur une pièce, une taille, une commande ou le sur mesure : on répond sur WhatsApp.</p>
      <div className="rangee">
        <a className="bouton" href={`https://wa.me/${whatsapp}`}>Ouvrir WhatsApp</a>
        {textes.email ? <a className="bouton bouton--sombre" href={`mailto:${textes.email}`}>{textes.email}</a> : null}
        <a className="bouton bouton--sombre" href="https://www.instagram.com/fanglamarque/">Instagram</a>
      </div>
      {textes.adresse ? <p className="chapeau">{textes.adresse}</p> : null}
    </div>
  );
}

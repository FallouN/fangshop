import Link from "next/link";

export default function Introuvable() {
  return (
    <div className="page page--texte">
      <h1 className="titre">Derrière cette porte, il n&apos;y a rien</h1>
      <p className="chapeau">Le lien est peut être ancien. Toutes les pièces sont dans la boutique.</p>
      <div className="rangee"><Link href="/boutique" className="bouton">Voir les chapitres</Link><Link href="/recherche" className="bouton bouton--sombre">Chercher une pièce</Link></div>
    </div>
  );
}

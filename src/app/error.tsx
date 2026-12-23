"use client";

export default function Erreur({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page page--texte">
      <h1 className="titre">La page n&apos;a pas pu s&apos;ouvrir</h1>
      <p className="chapeau">Vérifie ta connexion, puis réessaie. Ton panier est gardé.</p>
      <div className="rangee"><button type="button" className="bouton" onClick={reset}>Réessayer</button></div>
    </div>
  );
}

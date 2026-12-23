"use client";

/** Demander l'avis d'un proche : le menu de partage du téléphone, sinon WhatsApp. */
export function Partager({ nom, className }: { nom: string; className?: string }) {
  async function partager() {
    const url = window.location.href.split(/[?#]/)[0];
    const text = `Tu en penses quoi ? ${nom}, chez FANG.`;
    if (navigator.share) { try { await navigator.share({ title: nom, text, url }); } catch { /* partage annulé */ } return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
  }
  return <button type="button" className={className} onClick={() => void partager()}>Demander l&apos;avis d&apos;un proche</button>;
}

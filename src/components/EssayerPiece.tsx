"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { lireConnecte } from "@/lib/supabase/leger";

const Cabine = dynamic(() => import("./Cabine").then((m) => m.Cabine), { ssr: false });

/** Le bouton de l'essayage. Tant que c'est fermé aux clients, seule l'équipe connectée le voit. */
export function EssayerPiece({ slug, nom, ouvert }: { slug: string; nom: string; ouvert: boolean }) {
  const [equipe, setEquipe] = useState(false);
  const [ouverte, setOuverte] = useState(false);
  useEffect(() => { if (!ouvert) void lireConnecte<{ role: string | null }>("boutique_mon_role").then((r) => setEquipe(r?.role === "admin" || r?.role === "cm")); }, [ouvert]);
  if (!ouvert && !equipe) return null;
  return (
    <div>
      <button type="button" className="bouton bouton--creme bouton--large" onClick={() => setOuverte(true)}>L&apos;essayer sur ma photo{ouvert ? "" : ", équipe seulement"}</button>
      {ouverte ? <Cabine slug={slug} nom={nom} fermer={() => setOuverte(false)} /> : null}
    </div>
  );
}

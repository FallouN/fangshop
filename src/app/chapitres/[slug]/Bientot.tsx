"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PieceCarte } from "@/components/PieceCarte";
import { lireConnecte } from "@/lib/supabase/leger";
import type { Catalogue, Piece } from "@/lib/types";
import styles from "./Bientot.module.css";

/** Un drop : le compte à rebours pour tout le monde, les pièces tout de suite pour ceux qui ont l'accès en avance. */
export function Bientot({ date, chapitre }: { date: string; chapitre: string }) {
  const router = useRouter();
  const [reste, setReste] = useState<number | null>(null);
  const [avance, setAvance] = useState<Piece[]>([]);
  const [connecte, setConnecte] = useState(true);

  useEffect(() => {
    const maj = () => {
      const r = new Date(date).getTime() - Date.now();
      setReste(r);
      if (r <= 0) router.refresh();
    };
    maj();
    const t = window.setInterval(maj, 1000);
    return () => window.clearInterval(t);
  }, [date, router]);

  useEffect(() => {
    void lireConnecte<Catalogue>("boutique_catalogue").then((c) => {
      setConnecte(c !== null);
      setAvance((c?.products ?? []).filter((p) => p.chapterId === chapitre));
    });
  }, [chapitre]);

  const s = Math.max(0, Math.floor((reste ?? 0) / 1000));
  const parts: [number, string][] = [[Math.floor(s / 86400), "jours"], [Math.floor((s % 86400) / 3600), "heures"], [Math.floor((s % 3600) / 60), "minutes"], [s % 60, "secondes"]];
  const quand = new Date(date).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Dakar" });

  if (avance.length) {
    return (
      <section className={styles.bientot}>
        <p className={styles.phrase}>Tu es en avance. Ces pièces ouvrent au public {quand}.</p>
        <div className={styles.grille}>{avance.map((p) => <PieceCarte key={p.slug} piece={p} base="/avance" />)}</div>
      </section>
    );
  }
  return (
    <section className={styles.bientot}>
      <p className={styles.phrase}>La porte s&apos;ouvre {quand}, heure de Dakar.</p>
      <div className={styles.compte} role="timer" aria-label="Temps restant" data-pret={reste !== null || undefined}>
        {parts.map(([n, u]) => <p key={u}><strong>{String(n).padStart(2, "0")}</strong>{u}</p>)}
      </div>
      <p>{connecte ? "Gagne des points en jouant ou en parrainant pour entrer avant tout le monde. " : "Avec un compte et assez de points, tu entres avant tout le monde. "}<Link href="/compte">{connecte ? "Voir mes points" : "Créer mon compte"}</Link></p>
    </section>
  );
}

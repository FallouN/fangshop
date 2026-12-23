"use client";
import { useEffect, useRef, useState } from "react";

type Reseau = { saveData?: boolean; effectiveType?: string };

/** Vidéo d'accueil : version légère sur téléphone, image fixe si l'appareil économise les données ou réduit les animations. */
export function Film({ className, large, leger, affiche }: { className: string; large: string; leger: string; affiche: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    const r = (navigator as Navigator & { connection?: Reseau }).connection;
    if (r?.saveData || /2g/.test(r?.effectiveType ?? "") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setSrc(window.innerWidth < 760 ? leger : large);
  }, [large, leger]);

  // La vidéo s'arrête quand elle n'est plus à l'écran : rien ne tourne pour rien.
  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    v.muted = true;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, [src]);

  return <video ref={ref} className={className} src={src} poster={affiche} muted playsInline loop preload="metadata" aria-hidden="true" tabIndex={-1} />;
}

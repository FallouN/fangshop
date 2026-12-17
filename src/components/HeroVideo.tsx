"use client";
import { useEffect, useRef, useState } from "react";

type NetInfo = { saveData?: boolean; effectiveType?: string };

/** Vidéo d'accueil : version légère sur téléphone, rien que l'image fixe si l'appareil économise les données ou réduit les animations. */
export function HeroVideo({ className }: { className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const net = (navigator as Navigator & { connection?: NetInfo }).connection;
    const slow = net?.saveData || net?.effectiveType === "2g" || net?.effectiveType === "slow-2g";
    if (slow || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setSrc(window.innerWidth < 760 ? "/video/fang-hero-720.mp4" : "/video/fang-hero.mp4");
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    v.muted = true;
    void v.play().catch(() => {});
  }, [src]);

  return (
    <video
      ref={ref}
      className={className}
      src={src ?? undefined}
      poster="/video/fang-hero-poster.webp"
      muted
      playsInline
      autoPlay
      loop
      preload="metadata"
      aria-hidden="true"
    />
  );
}

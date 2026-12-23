"use client";
import { useEffect } from "react";

/** Retient le lien suivi (?s=code) le temps de la visite, pour savoir quel post a fait vendre. Rien ne reste après. */
export function Source() {
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("s");
    if (s && /^[a-z0-9-]{2,30}$/.test(s)) try { window.sessionStorage.setItem("fang.source", s); } catch { /* tant pis */ }
  }, []);
  return null;
}

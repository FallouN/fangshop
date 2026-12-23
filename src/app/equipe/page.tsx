import type { Metadata } from "next";
import { EspaceEquipe } from "./EspaceEquipe";

export const metadata: Metadata = { title: "Espace équipe", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic"; // jamais en cache, avec la politique de sécurité la plus stricte

export default function PageEquipe() {
  return <EspaceEquipe />;
}

import type { Metadata } from "next";
import { EspaceEquipe } from "./EspaceEquipe";

export const metadata: Metadata = { title: "Espace équipe", robots: { index: false, follow: false } };

export default function Equipe() {
  return <EspaceEquipe />;
}

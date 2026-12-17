import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact" };

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "221773063356";

export default function ContactPage() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "clamp(2rem, 6vh, 4rem) var(--pad) 0" }}>
      <h1 style={{ fontFamily: "var(--font-titre)", fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}>Écrire à FANG</h1>
      <p style={{ color: "var(--muted)" }}>Une question sur une pièce, une taille, une commande ou le sur mesure : l&apos;atelier répond sur WhatsApp.</p>
      <p style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1.5rem" }}>
        <a className="btn btn--plein" href={`https://wa.me/${WHATSAPP}`}>WhatsApp, +221 77 306 33 56</a>
        <a className="btn" href="https://www.instagram.com/fanglamarque/">Instagram, @fanglamarque</a>
      </p>
    </div>
  );
}

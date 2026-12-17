import Link from "next/link";
export default function NotFound() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "6rem var(--pad)" }}>
      <h1 style={{ fontFamily: "var(--font-titre)" }}>Cette page n&apos;existe pas</h1>
      <p style={{ color: "var(--muted)" }}>Le lien est peut-être ancien. Les pièces sont toutes dans la boutique.</p>
      <Link href="/boutique" className="btn btn--plein">Aller à la boutique</Link>
    </div>
  );
}

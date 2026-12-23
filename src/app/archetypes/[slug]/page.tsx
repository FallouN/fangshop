import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchetypeShowcase } from "@/components/ArchetypeShowcase";
import { apercu } from "@/lib/site";
import { lireRoster } from "../roster";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await lireRoster()).roster.map((a) => ({ slug: a.slug }));
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const a = (await lireRoster()).roster.find((x) => x.slug === slug);
  if (!a) return {};
  return { title: `${a.name}, archétype`, description: [a.meaning, a.story].filter(Boolean).join(". "), alternates: { canonical: `/archetypes/${a.slug}` }, openGraph: { images: [apercu(a.coverPath)] } };
}

export default async function PageArchetype({ params }: { params: Params }) {
  const { slug } = await params;
  const { roster, bientot } = await lireRoster();
  if (!roster.some((a) => a.slug === slug)) notFound();
  return <ArchetypeShowcase key={slug} roster={roster} bientot={bientot} depart={slug} />;
}

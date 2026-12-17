import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { INFO_PAGES, getInfoPage } from "@/content/pages";
import styles from "./info.module.css";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return INFO_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = getInfoPage((await params).slug);
  return p ? { title: p.title, description: p.intro } : {};
}

export default async function InfoPage({ params }: { params: Params }) {
  const p = getInfoPage((await params).slug);
  if (!p) notFound();
  const blocks = p.body.split("\n\n");
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>{p.title}</h1>
      <p className={styles.intro}>{p.intro}</p>
      {blocks.map((b, i) => {
        const [first, ...rest] = b.split("\n");
        if (first.startsWith("## ")) {
          return (
            <section key={i} className={styles.section}>
              <h2>{first.slice(3)}</h2>
              {rest.map((line, j) => <p key={j}>{line}</p>)}
            </section>
          );
        }
        return <p key={i}>{b}</p>;
      })}
    </article>
  );
}

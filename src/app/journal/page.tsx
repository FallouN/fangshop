import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCatalogue } from "@/lib/catalogue";
import { photo } from "@/lib/format";
import styles from "./journal.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getCatalogue();
  return { title: t("journal.titre"), description: t("journal.phrase") };
}

export default async function Journal() {
  const { pages, t } = await getCatalogue();
  const articles = pages.filter((p) => p.genre === "journal");
  return (
    <div className="page">
      <h1 className="titre">{t("journal.titre")}</h1>
      <p className="chapeau">{t("journal.phrase")}</p>
      {articles.length ? (
        <ul className={styles.liste}>
          {articles.map((a) => (
            <li key={a.slug}><Link href={`/journal/${a.slug}`}>
              {a.image ? <span className={styles.photo}><Image src={photo(a.image)} alt="" fill sizes="(max-width: 860px) 100vw, 40vw" /></span> : null}
              <strong>{a.titre}</strong>{a.intro ? <span>{a.intro}</span> : null}
            </Link></li>
          ))}
        </ul>
      ) : <p className="chapeau">Le premier article arrive.</p>}
    </div>
  );
}

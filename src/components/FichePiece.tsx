import Image from "next/image";
import Link from "next/link";
import { encreSur, nomPiece, photo } from "@/lib/format";
import { estOuvert, type Archetype, type Chapitre, type Piece } from "@/lib/types";
import { Achat, type MotsAchat } from "./Achat";
import { EssayerPiece } from "./EssayerPiece";
import { Ohaso } from "./Ohaso";
import { Partager } from "./Partager";
import { PieceCarte } from "./PieceCarte";
import styles from "./FichePiece.module.css";

type Props = { piece: Piece; archetype?: Archetype; chapitre?: Chapitre; voisines: Piece[]; whatsapp: string; acompte: number; mots: MotsAchat; rdv: boolean; essayage: boolean };

export function FichePiece({ piece, archetype, chapitre, voisines, whatsapp, acompte, mots, rdv, essayage }: Props) {
  const { nom, note } = nomPiece(piece.name);
  const question = encodeURIComponent(`Bonjour FANG, j'ai une question sur ${nom}.`);
  const attente = chapitre && !estOuvert(chapitre) ? `le ${new Date(chapitre.opensAt!).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Dakar" })}` : null;
  const couleur = chapitre?.couleur ?? "#93c5ce";
  return (
    <>
      <div className={styles.fiche}>
        <div className={styles.photos} data-photos="" data-n={Math.min(piece.images.length, 5)} tabIndex={0} role="group" aria-label={`Photos de ${nom}`}>
          {piece.images.map((img, i) => (
            <div key={img}><Image src={photo(img)} alt={i === 0 ? `${nom}, pièce portée` : `${nom}, vue ${i + 1}`} fill sizes={i === 0 || piece.images.length === 2 ? "(max-width: 860px) 88vw, 58vw" : "(max-width: 860px) 88vw, 30vw"} priority={i === 0} /></div>
          ))}
        </div>
        <div className={styles.infos}>
          <div className={styles.nom} style={{ background: couleur, color: encreSur(couleur) }}>
            {archetype ? <Ohaso mot={archetype.name} className={styles.ohaso} /> : null}
            <h1>{nom}</h1>
            {note ? <p>{note.charAt(0).toUpperCase() + note.slice(1)}</p> : null}
            {chapitre ? <p>Chapitre <Link href={`/chapitres/${chapitre.slug}`}>{chapitre.name}</Link></p> : null}
          </div>
          <Achat piece={piece} nom={nom} acompte={acompte} mots={mots} precommande={attente} rdv={rdv} />
          {piece.essai !== false ? <EssayerPiece slug={piece.slug} nom={nom} ouvert={essayage} /> : null}
          <a className={styles.question} href={`https://wa.me/${whatsapp}?text=${question}`}>Poser une question sur WhatsApp</a>
          <Partager nom={nom} className={styles.question} />
          <div className={styles.dit}>
            {piece.description ? <p>{piece.description}</p> : null}
            {piece.material ? <p>{piece.material}.</p> : null}
            {archetype ? <p><Link href={`/archetypes/${archetype.slug}`}>Rencontrer {archetype.name}</Link></p> : null}
          </div>
        </div>
      </div>
      {voisines.length ? (
        <section className={styles.voisines} aria-labelledby="voisines">
          <h2 id="voisines">{archetype ? `D'autres pièces de ${archetype.name}` : "Dans le même chapitre"}</h2>
          <div>{voisines.map((p) => <PieceCarte key={p.slug} piece={p} />)}</div>
        </section>
      ) : null}
    </>
  );
}

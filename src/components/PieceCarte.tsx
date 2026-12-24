import Image from "next/image";
import Link from "next/link";
import { nomPiece, photo } from "@/lib/format";
import { variantePrincipale, type Piece } from "@/lib/types";
import { Prix } from "./Prix";
import styles from "./PieceCarte.module.css";

/** Une pièce dans une liste. Détourée, elle est posée sur son nom écrit en Ohaso et la photo portée vient au survol. Sinon, la photo portée, puis un autre angle. Ni cadre ni ombre, la photo fait le travail. */
export function PieceCarte({ piece, sousTitre, sizes = "(max-width: 860px) 50vw, 25vw", priorite = false, base = "/boutique" }: { piece: Piece; sousTitre?: string; sizes?: string; priorite?: boolean; base?: string }) {
  const { nom, note } = nomPiece(piece.name);
  // « Fod 3 » dit déjà que c'est Fod : on ne répète pas l'archétype
  const detail = [note, sousTitre && !nom.startsWith(sousTitre) ? sousTitre : null].filter(Boolean).join(", ");
  const v = variantePrincipale(piece);
  const epuisee = !piece.madeToOrder && piece.sizes.length > 0 && piece.sizes.every((t) => v.stock[t] === "epuise");
  return (
    <Link href={`${base}/${piece.slug}`} className={styles.carte}>
      <span className={styles.photo} data-decoupe={piece.decoupe ? "" : undefined}>
        {piece.decoupe && piece.fond ? <span className={`ohaso ${styles.fond}`} aria-hidden="true">{`${piece.fond} `.repeat(24)}</span> : null}
        <Image src={photo(piece.decoupe ?? piece.images[0])} alt="" fill sizes={sizes} priority={priorite} />
        {(piece.decoupe ? piece.images[0] : piece.images[1]) ? <Image src={photo(piece.decoupe ? piece.images[0] : piece.images[1])} alt="" fill sizes={sizes} className={styles.autre} loading="lazy" /> : null}
      </span>
      <span className={styles.texte}>
        <strong>{nom}</strong>
        <span>{epuisee ? "Épuisée" : piece.variants.length > 1 ? <>Dès <Prix xof={Math.min(...piece.variants.map((x) => x.priceXof))} /></> : <Prix xof={v.priceXof} />}</span>
        {detail ? <em>{detail}</em> : null}
      </span>
    </Link>
  );
}

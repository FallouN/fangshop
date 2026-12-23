import Image from "next/image";
import Link from "next/link";
import { nomPiece, photo, prix } from "@/lib/format";
import { variantePrincipale, type Piece } from "@/lib/types";
import styles from "./PieceCarte.module.css";

/** Une pièce dans une liste : la photo portée, puis un autre angle au survol. Ni cadre ni ombre, la photo fait le travail. */
export function PieceCarte({ piece, sousTitre, sizes = "(max-width: 860px) 50vw, 25vw", priorite = false, base = "/boutique" }: { piece: Piece; sousTitre?: string; sizes?: string; priorite?: boolean; base?: string }) {
  const { nom, note } = nomPiece(piece.name);
  // « Fod 3 » dit déjà que c'est Fod : on ne répète pas l'archétype
  const detail = [note, sousTitre && !nom.startsWith(sousTitre) ? sousTitre : null].filter(Boolean).join(", ");
  const v = variantePrincipale(piece);
  const epuisee = !piece.madeToOrder && piece.sizes.length > 0 && piece.sizes.every((t) => v.stock[t] === "epuise");
  return (
    <Link href={`${base}/${piece.slug}`} className={styles.carte}>
      <span className={styles.photo}>
        <Image src={photo(piece.images[0])} alt="" fill sizes={sizes} priority={priorite} />
        {piece.images[1] ? <Image src={photo(piece.images[1])} alt="" fill sizes={sizes} className={styles.autre} loading="lazy" /> : null}
      </span>
      <span className={styles.texte}>
        <strong>{nom}</strong>
        <span>{epuisee ? "Épuisée" : piece.variants.length > 1 ? `Dès ${prix(Math.min(...piece.variants.map((x) => x.priceXof)))}` : prix(v.priceXof)}</span>
        {detail ? <em>{detail}</em> : null}
      </span>
    </Link>
  );
}

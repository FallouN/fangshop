"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { envoyer, preparerPhoto } from "@/lib/photoPerso";
import { ChoixPhoto } from "./ChoixPhoto";
import styles from "./Cabine.module.css";

/** La cabine : une photo, un accord, une image. Rien n'est gardé une fois la fenêtre fermée. */
export function Cabine({ slug, nom, fermer }: { slug: string; nom: string; fermer: () => void }) {
  const boite = useRef<HTMLDialogElement>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [accord, setAccord] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const connecte = document.cookie.includes("sb-");
  useEffect(() => { boite.current?.showModal(); }, []);

  async function essayer(e: React.FormEvent) {
    e.preventDefault();
    if (!fichier) { setErreur("Choisis d'abord une photo."); return; }
    if (!accord) { setErreur("Donne ton accord pour utiliser ta photo."); return; }
    setErreur(null);
    setEnvoi(true);
    try {
      setImage((await envoyer<{ image: string }>("/api/essayage", { slug, photo: await preparerPhoto(fichier, "libre"), accord })).image);
    } catch (x) {
      setErreur((x as Error).message);
    }
    setEnvoi(false);
    setAccord(false); // l'accord vaut pour une photo, on le redemande à la suivante
  }

  return (
    <dialog ref={boite} className={styles.cabine} aria-labelledby="cabine" onClose={fermer} onCancel={(e) => { if (envoi) e.preventDefault(); }}>
      <header><h2 id="cabine">{image ? `Toi, en ${nom}` : `Essayer ${nom}`}</h2><button type="button" className="bouton bouton--sombre" disabled={envoi} onClick={() => boite.current?.close()}>Fermer</button></header>
      {!connecte ? (
        <><p>Il faut un compte pour essayer une pièce. C&apos;est gratuit.</p><Link href={`/compte?suite=/boutique/${slug}`} className="bouton">Me connecter ou créer un compte</Link></>
      ) : image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- l'image n'existe que dans cette page */}
          <img src={image} alt={`Toi, avec ${nom}`} />
          <p>Image faite par ordinateur, dans le tissu des photos. Le tombé réel peut changer.</p>
          <div className="rangee"><a className="bouton" href={image} download={`fang-${slug}.jpg`}>Garder l&apos;image</a><button type="button" className="bouton bouton--sombre" onClick={() => { setImage(null); setFichier(null); }}>Une autre photo</button></div>
        </>
      ) : (
        <form onSubmit={(e) => void essayer(e)}>
          <p>Une photo de toi seul, de face, debout, avec une bonne lumière et des vêtements près du corps.</p>
          <ChoixPhoto nom="Ta photo" fichier={fichier} choisir={(f) => { setFichier(f); setErreur(null); }} bloque={envoi} />
          <label className="case"><input type="checkbox" checked={accord} disabled={envoi} onChange={(e) => setAccord(e.target.checked)} /><span>C&apos;est ma photo et j&apos;ai 18 ans ou plus. J&apos;accepte qu&apos;elle parte chez FASHN, au Royaume Uni, pour faire cette image. FANG ne la garde pas. <Link href="/pages/confidentialite" target="_blank">En savoir plus</Link></span></label>
          {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
          <button type="submit" className="bouton bouton--large" disabled={envoi}>{envoi ? "On t'habille, environ 20 secondes" : "M'essayer"}</button>
        </form>
      )}
    </dialog>
  );
}

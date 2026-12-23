"use client";
import { useState } from "react";
import { photo } from "@/lib/format";
import { ADRESSE, LIVRE, type Couleurs, type Medias, type Menu } from "@/lib/contenu";
import { useAtelier } from "./atelier";
import { Album } from "./Album";
import { ChoixMedia } from "./ChoixMedia";
import { useContenu } from "./contenu";
import { Versions } from "./Versions";
import styles from "./equipe.module.css";

export function Apparence() {
  return (
    <>
      <h1>Apparence</h1>
      <Accueil />
      <MenuSite />
      <Teintes />
    </>
  );
}

/** Suit la base tant que rien n'est en cours de modification. */
function useBrouillon<T>(source: T) {
  const [v, setV] = useState(source);
  const [vu, setVu] = useState(source);
  if (vu !== source) { setVu(source); setV(source); }
  return [v, setV, v !== source] as const;
}

function Accueil() {
  const { contenu, change, poser } = useContenu();
  const m = contenu.medias;
  const maj = (x: Partial<Medias>) => void poser("medias", { ...m, ...x });
  return (
    <section>
      <h2>Vidéo, musique et photo de l&apos;accueil</h2>
      <div className={styles.deux}>
        <div className={styles.fiche}><h3>Vidéo sur ordinateur</h3><video src={photo(m.film)} poster={photo(m.affiche)} muted controls playsInline preload="none" /><p className={styles.dit}>En largeur, 30 Mo au plus.</p><ChoixMedia sorte="video" label="Changer la vidéo" onChange={(film) => maj({ film })} /></div>
        <div className={styles.fiche}><h3>Vidéo sur téléphone</h3><video src={photo(m.filmLeger)} poster={photo(m.affiche)} muted controls playsInline preload="none" /><p className={styles.dit}>La même en plus légère, 5 Mo si possible.</p><ChoixMedia sorte="video" label="Changer la vidéo" onChange={(filmLeger) => maj({ filmLeger })} /></div>
      </div>
      <div className={styles.deux}>
        <Album titre="Image avant la vidéo" aide="Elle s'affiche pendant le chargement, et à la place de la vidéo quand la connexion est faible." format="paysage" dossier="accueil" max={1} valeur={[m.affiche]} vide={false} onChange={(l) => { if (l[0]) maj({ affiche: l[0] }); }} />
        <Album titre="Photo de l'atelier" aide="À côté de « Fait à la main ». Vide, le site prend une photo du premier chapitre." format="paysage" dossier="accueil" max={1} valeur={m.atelier ? [m.atelier] : []} onChange={(l) => maj({ atelier: l[0] ?? null })} />
      </div>
      <div className={styles.fiche}>
        <h3>Musique</h3>
        <p className={styles.dit}>Un morceau par jour, à tour de rôle dans cet ordre. Elle reste coupée tant que le visiteur ne la met pas.</p>
        <ul className={styles.liste}>
          {m.sons.map((s, i) => (
            <li key={s.url}><span><b>{s.nom}</b><audio src={photo(s.url)} controls preload="none" /></span>
              {i > 0 ? <button type="button" className="bouton bouton--sombre" onClick={() => { const l = [...m.sons]; l.splice(i - 1, 0, l.splice(i, 1)[0]); maj({ sons: l }); }}>Avancer</button> : null}
              <button type="button" className="bouton bouton--sombre" onClick={() => maj({ sons: m.sons.filter((_, k) => k !== i) })}>Retirer</button></li>
          ))}
        </ul>
        <ChoixMedia sorte="audio" label="Ajouter un morceau" onChange={(url, nom) => maj({ sons: [...m.sons, { nom: nom || "Morceau", url }] })} />
      </div>
      <div className={styles.sous}>
        {change("medias") ? <button type="button" className={styles.retour} onClick={() => void poser("medias", null)}>Remettre la vidéo et la musique d&apos;origine</button> : null}
        <Versions objet="contenu" cle="medias" resume={(x) => { const v = x.valeur as Partial<Medias>; return `${v.sons?.length ?? 0} morceaux, vidéo ${v.film?.split("/").pop() ?? ""}`; }} />
      </div>
    </section>
  );
}

function MenuSite() {
  const { a } = useAtelier();
  const { contenu, change, poser } = useContenu();
  const [m, setM, modifie] = useBrouillon<Menu>(contenu.menu);
  const pages: [string, string][] = [
    ["/boutique", "Les chapitres"], ["/boutique/catalogue", "Toutes les pièces"], ["/archetypes", "Les archétypes"], ["chapitre", "Le chapitre en cours"], ["/compte", "Le compte"], ["/trouve-ton-archetype", "Trouve ton archétype"], ["/jeu", "Le jeu"], ["/recherche", "La recherche"], ["/journal", "Le journal"], ["/contact", "Contact"], ["whatsapp", "WhatsApp"],
    ...a.chapitres.filter((c) => c.visible).map((c): [string, string] => [`/chapitres/${c.slug}`, `Chapitre ${c.name}`]),
    ...a.pages.filter((p) => p.visible).map((p): [string, string] => [`/${p.genre === "journal" ? "journal" : "pages"}/${p.slug}`, p.titre]),
  ];
  type L = Menu["haut"];
  const editeur = (liens: L, poserLiens: (l: L) => void, max: number) => (
    <>
      {liens.map((l, i) => {
        const connue = pages.some(([h]) => h === l.href);
        const un = (x: Partial<L[number]>) => poserLiens(liens.map((y, k) => (k === i ? { ...y, ...x } : y)));
        return (
          <div key={i} className={styles.version}>
            <label className="champ"><span>Mot affiché</span><input value={l.label} maxLength={40} onChange={(e) => un({ label: e.target.value })} /></label>
            <label className="champ"><span>Il mène à</span><select value={connue ? l.href : "autre"} onChange={(e) => un({ href: e.target.value === "autre" ? "https://" : e.target.value })}>{pages.map(([h, n]) => <option key={h} value={h}>{n}</option>)}<option value="autre">Une autre adresse</option></select></label>
            {connue ? null : <label className="champ"><span>Adresse</span><input value={l.href} onChange={(e) => un({ href: e.target.value.trim() })} aria-invalid={!ADRESSE.test(l.href)} placeholder="https://" /></label>}
            {i > 0 ? <button type="button" onClick={() => { const x = [...liens]; x.splice(i - 1, 0, x.splice(i, 1)[0]); poserLiens(x); }}>Avancer</button> : null}
            <button type="button" onClick={() => poserLiens(liens.filter((_, k) => k !== i))}>Retirer</button>
          </div>
        );
      })}
      {liens.length < max ? <button type="button" className={styles.retour} onClick={() => poserLiens([...liens, { label: "", href: "/boutique" }])}>Ajouter un lien</button> : null}
    </>
  );
  return (
    <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void poser("menu", m); }}>
      <h2>Menu</h2>
      <p className={styles.dit}>En haut, quatre liens au plus : au delà, on ne lit plus.</p>
      {editeur(m.haut, (haut) => setM({ ...m, haut }), 4)}
      <h2>Bas de page</h2>
      {m.pied.map((g, i) => (
        <fieldset key={i} className={styles.question}><legend>{g.titre || "Colonne"}</legend>
          <label className="champ"><span>Nom de la colonne</span><input value={g.titre} maxLength={40} onChange={(e) => setM({ ...m, pied: m.pied.map((y, k) => (k === i ? { ...y, titre: e.target.value } : y)) })} /></label>
          {editeur(g.liens, (liens) => setM({ ...m, pied: m.pied.map((y, k) => (k === i ? { ...y, liens } : y)) }), 10)}
        </fieldset>
      ))}
      <div className={styles.enligne}>
        <button type="submit" className="bouton" disabled={!modifie}>Mettre le menu en ligne</button>
        {change("menu") ? <button type="button" className="bouton bouton--sombre" onClick={() => void poser("menu", null)}>Remettre l&apos;original</button> : null}
      </div>
      <Versions objet="contenu" cle="menu" resume={(x) => (x.valeur as Partial<Menu>).haut?.map((l) => l.label).join(", ") ?? ""} />
    </form>
  );
}

const NOMS: Record<keyof Couleurs, string> = { ciel: "Ciel, boutons et archétypes", terracotta: "Terracotta, accueil et bas de page", braise: "Braise, annonces et alertes", nuit: "Fond du site", ombre: "Champs et boutons secondaires", creme: "Texte clair", sable: "Texte secondaire" };
/** Les textes posés sur chaque couleur : en dessous de 4,5 un texte devient difficile à lire (règle WCAG). */
const PAIRES: [keyof Couleurs | "blanc", keyof Couleurs, string][] = [["creme", "nuit", "le texte sur le fond"], ["sable", "nuit", "le texte secondaire sur le fond"], ["creme", "ombre", "le texte dans les champs"], ["nuit", "ciel", "le texte des boutons"], ["blanc", "terracotta", "le texte de l'accueil"], ["nuit", "braise", "le texte des alertes"]];
function contraste(x: string, y: string) {
  const l = (h: string) => { const c = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const [a, b] = [l(x), l(y)].sort((m, n) => n - m);
  return (a + 0.05) / (b + 0.05);
}

function Teintes() {
  const { contenu, change, poser } = useContenu();
  const [c, setC, modifie] = useBrouillon<Couleurs>(contenu.couleurs);
  const illisibles = PAIRES.filter(([x, y]) => contraste(x === "blanc" ? "#fff8e8" : c[x], c[y]) < 4.5).map(([, , l]) => l);
  return (
    <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void poser("couleurs", c); }}>
      <h2>Couleurs du site</h2>
      <p className={styles.dit}>La couleur de chaque chapitre se change dans l&apos;onglet Chapitres.</p>
      <div className={styles.groupe}>{(Object.keys(LIVRE.couleurs) as (keyof Couleurs)[]).map((k) => <label key={k} className="champ"><span>{NOMS[k]}</span><input type="color" value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value.toLowerCase() })} /></label>)}</div>
      <div className={styles.essai} style={{ background: c.nuit, color: c.creme }}>
        <p style={{ background: c.terracotta, color: "#fff8e8" }}><b>FANG</b>À chaque chapitre, quelqu&apos;un sort de sa case.</p>
        <p style={{ background: c.ciel, color: c.nuit }}><b>Gé Am</b>Voir ses pièces</p>
        <p style={{ background: c.ombre, color: c.sable }}><b style={{ color: c.creme }}>Mon panier</b>Livraison à Dakar</p>
        <p style={{ background: c.braise, color: c.nuit }}><b>Annonce</b>La porte s&apos;ouvre samedi.</p>
      </div>
      {illisibles.length ? <p className="message message--erreur" role="alert">Trop peu de contraste : {illisibles.join(", ")} sera difficile à lire.</p> : null}
      <div className={styles.enligne}>
        <button type="submit" className="bouton" disabled={!modifie}>{illisibles.length ? "Mettre en ligne quand même" : "Mettre ces couleurs en ligne"}</button>
        {modifie ? <button type="button" className="bouton bouton--sombre" onClick={() => setC(contenu.couleurs)}>Annuler</button> : null}
        {change("couleurs") ? <button type="button" className="bouton bouton--sombre" onClick={() => void poser("couleurs", null)}>Remettre l&apos;original</button> : null}
      </div>
      <Versions objet="contenu" cle="couleurs" resume={(x) => Object.entries(x.valeur as Couleurs).map(([k, v]) => `${k} ${v}`).join(", ")} />
    </form>
  );
}

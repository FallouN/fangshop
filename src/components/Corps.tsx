/** Un texte écrit par l'équipe : un bloc par paragraphe vide, et « ## » devant un titre. Rien d'autre n'est interprété. */
export function Corps({ texte }: { texte: string }) {
  return texte.replace(/\r/g, "").split(/\n{2,}/).filter((b) => b.trim()).map((bloc, i) => {
    const lignes = bloc.split("\n").filter((l) => l.trim());
    const titre = lignes[0].startsWith("## ") ? lignes.shift()!.slice(3) : null;
    return <section key={i}>{titre ? <h2>{titre}</h2> : null}{lignes.map((l, k) => <p key={k}>{l}</p>)}</section>;
  });
}

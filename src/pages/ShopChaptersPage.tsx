import { Link, Navigate, useLocation } from "react-router-dom";
import { activeChapters, getChapterHeroImage, totalProductsInChapter } from "@/content/collectionCatalog";
import { getCharacterProfile } from "@/content/characterProfiles";
import { character3DClips, coverAssetPath } from "@/content/character3DAssets";
import { publicUrl } from "@/lib/publicUrl";

/** Visage d'un archétype : son image 3D si elle existe, sinon la photo de l'atelier */
function faceFor(slug: string, fallback: string): { src: string; is3d: boolean } {
  const clip = character3DClips.find((c) => c.characterSlug === slug);
  return clip ? { src: publicUrl(coverAssetPath(clip.clipId)), is3d: true } : { src: fallback, is3d: false };
}
import { Seo } from "@/components/Seo";
import { useSiteSettings } from "@/context/siteSettingsContext";
import "@/styles/shop-chapters.css";

/** Boutique : on entre par un chapitre, ou on ouvre tout le catalogue */
export function ShopChaptersPage() {
  const { search } = useLocation();
  const { settings } = useSiteSettings();

  /* anciennes adresses /boutique?chapitre=… : on garde le lien vers le catalogue filtré */
  if (search) return <Navigate to={`/boutique/catalogue${search}`} replace />;

  const siteUrl = typeof window !== "undefined" ? window.location.origin : "";
  const count = activeChapters.length;

  return (
    <main id="contenu-principal" className="shopch">
      <Seo
        title={`Boutique, ${settings.brand.name}`}
        description="Les chapitres de la saison 0, Nell Fang, et toutes les pièces FANG, faites à la main à Dakar."
        url={`${siteUrl}/boutique`}
      />

      <header className="shopch__head">
        <div>
          <h1 className="shopch__title">La boutique</h1>
          <p className="shopch__intro">
            {count} chapitres sont sortis. Entre par un chapitre, ou ouvre toutes les pièces.
          </p>
        </div>
        <Link to="/boutique/catalogue" className="cta cta--solid shopch__all">
          <span>Toutes les pièces</span>
        </Link>
      </header>

      <ol className="shopch__list">
        {activeChapters.map((ch) => {
          const pieces = totalProductsInChapter(ch.id);
          const n = ch.characters.length;
          return (
            <li key={ch.id} className="shopch__item">
              <article className="shopch__card">
                <Link to={`/collection/${ch.slug}`} className="shopch__media" tabIndex={-1} aria-hidden="true">
                  <img src={getChapterHeroImage(ch)} alt="" loading="lazy" decoding="async" />
                </Link>
                <div className="shopch__body">
                  <p className="shopch__index">Chapitre {Number(ch.index)}</p>
                  <h2 className="shopch__name">
                    <Link to={`/collection/${ch.slug}`}>{ch.name}</Link>
                  </h2>
                  {ch.meaning ? <p className="shopch__meaning">{ch.meaning}</p> : null}

                  <ul className="shopch__cast" aria-label="Archétypes du chapitre">
                    {ch.characters.map((c) => {
                      const face = faceFor(c.slug, c.cover);
                      return (
                      <li key={c.slug}>
                        <Link to={`/collection/${ch.slug}/${c.slug}`} className="shopch__face">
                          <img src={face.src} alt="" loading="lazy" decoding="async" className={face.is3d ? "is-3d" : undefined} />
                          <span>{getCharacterProfile(c.slug)?.name ?? c.name}</span>
                        </Link>
                      </li>
                      );
                    })}
                  </ul>

                  <div className="shopch__actions">
                    <Link to={`/collection/${ch.slug}`} className="shopch__btn">
                      Découvrir le chapitre
                    </Link>
                    <Link to={`/boutique/catalogue?chapitre=${ch.id}`} className="shopch__btn shopch__btn--buy">
                      <strong>Voir les pièces</strong>
                      <em>
                        {n} archétype{n > 1 ? "s" : ""}, {pieces} pièce{pieces > 1 ? "s" : ""}
                      </em>
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </main>
  );
}

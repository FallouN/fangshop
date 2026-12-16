import { collectionChapters } from "@/content/collectionCatalog";
import { getCharacterProfile } from "@/content/characterProfiles";

/** Modèle 3D d'un archétype : .glb allégé dans public/models/, image fixe dans public/models/covers/ */
export type Character3DClip = {
  /** Slug archétype (characterProfiles + atelier) */
  characterSlug: string;
  /** Nom du fichier sans extension */
  clipId: string;
};

/** Un modèle par archétype, dans l'ordre du parcours */
export const character3DClips: Character3DClip[] = [
  { characterSlug: "gue-am", clipId: "ge-am" },
  { characterSlug: "jant", clipId: "jant" },
  { characterSlug: "miik", clipId: "miik" },
  { characterSlug: "djalann", clipId: "djaalan" },
  { characterSlug: "panda", clipId: "panda" },
  { characterSlug: "diaak", clipId: "diaak" },
  { characterSlug: "yaranka", clipId: "yaranka" },
  { characterSlug: "racine", clipId: "racine" },
  { characterSlug: "mossane", clipId: "mossane" },
  { characterSlug: "fod", clipId: "fod" },
  { characterSlug: "sukox", clipId: "sukoh" },
];

export type Character3DRosterEntry = Character3DClip & {
  name: string;
  meaning: string;
  excerpt: string;
  description: string;
  energyLine?: string;
  style?: string;
  visualContent?: string;
  /** null quand l'archétype n'est pas encore sorti en collection */
  chapterSlug: string | null;
  chapterName: string | null;
  coverPath: string;
  modelPath: string;
};

export function modelAssetPath(clipId: string): string {
  return `models/${clipId}.glb`;
}

export function coverAssetPath(clipId: string): string {
  return `models/covers/${clipId}.webp`;
}

export function getPrimaryChapterForCharacter(characterSlug: string): {
  chapterId: string;
  chapterSlug: string;
  chapterName: string;
} | null {
  for (const chapter of collectionChapters) {
    if (chapter.characters.some((c) => c.slug === characterSlug)) {
      return {
        chapterId: chapter.id,
        chapterSlug: chapter.slug,
        chapterName: chapter.name,
      };
    }
  }
  return null;
}

export function getCharacter3DRoster(): Character3DRosterEntry[] {
  return character3DClips.flatMap((clip) => {
    const profile = getCharacterProfile(clip.characterSlug);
    if (!profile) return [];
    const chapter = getPrimaryChapterForCharacter(clip.characterSlug);
    return [
      {
        ...clip,
        name: profile.name,
        meaning: profile.meaning,
        excerpt: profile.excerpt,
        description: profile.description,
        energyLine: profile.energyLine,
        style: profile.style,
        visualContent: profile.visualContent,
        chapterSlug: chapter?.chapterSlug ?? null,
        chapterName: chapter?.chapterName ?? null,
        coverPath: coverAssetPath(clip.clipId),
        modelPath: modelAssetPath(clip.clipId),
      },
    ];
  });
}

/** Les textes du site qui ne viennent ni d'un chapitre, ni d'un archétype, ni d'une pièce. Chacun se change dans l'espace équipe, onglet Textes. */
export type Texte = { cle: string; groupe: string; libelle: string; defaut: string; long?: boolean };

const g = (groupe: string, l: [cle: string, libelle: string, defaut: string, long?: boolean][]): Texte[] => l.map(([cle, libelle, defaut, long]) => ({ cle, groupe, libelle, defaut, long }));

export const TEXTES: Texte[] = [
  ...g("Accueil, la vidéo", [
    ["accueil.signe", "Le mot écrit en Ohaso", "nell fang"],
    ["accueil.titre", "Titre", "À chaque chapitre, quelqu'un sort de sa case."],
    ["accueil.phrase", "Phrase", "FANG est une maison de luxe créatif, à Dakar. Chaque collection est un chapitre de la même histoire.", true],
    ["accueil.bouton", "Bouton", "Voir les chapitres"],
  ]),
  ...g("Accueil, les archétypes", [
    ["lignee.titre", "Titre", "Ils viennent tous de vraies vies."],
    ["lignee.phrase", "Phrase", "Cherche celui ou celle qui te ressemble. Ses pièces sont juste derrière.", true],
    ["lignee.bouton", "Bouton", "Trouver mon archétype"],
  ]),
  ...g("Accueil, l'atelier", [
    ["atelier.titre", "Titre", "Fait à la main, à Dakar."],
    ["atelier.phrase", "Phrase", "Les tissus sont d'ici, ou chinés sur les marchés de la ville. Une pièce prend entre deux et six semaines, et l'atelier peut la couper à tes mesures.", true],
    ["atelier.bouton", "Bouton", "Voir toutes les pièces"],
    ["atelier.jeu", "Bouton du jeu", "Jouer à Sors de ta case"],
  ]),
  ...g("Pièces", [
    ["piece.commande", "Délai d'une pièce faite à la commande", "Faite à la main après ta commande, entre deux et six semaines.", true],
    ["piece.mesure", "Délai d'une pièce à ses mesures", "Coupée pour toi, entre deux et six semaines.", true],
    ["piece.tissu", "Sous le choix du tissu", "Même coupe, autre tissu. Le rendu réel peut changer un peu.", true],
    ["archetypes.bientot", "Archétype sans pièce en vente", "Ses pièces arrivent en saison 1."],
  ]),
  ...g("Panier", [
    ["panier.vide", "Titre quand il est vide", "Ton panier est vide"],
    ["panier.vide.phrase", "Phrase quand il est vide", "Pousse la porte d'un chapitre, ou commence par l'archétype qui te ressemble.", true],
    ["panier.moyens", "Moyens de paiement, sous le bouton", "Wave, Orange Money, virement, ou espèces à Dakar."],
    ["panier.fait", "Après la commande", "Elle est enregistrée. Envoie la à l'atelier sur WhatsApp : on te confirme le délai, puis tu paies.", true],
  ]),
  ...g("Autres pages", [
    ["contact.titre", "Contact, titre", "Écrire à l'atelier"],
    ["contact.phrase", "Contact, phrase", "Une question sur une pièce, une taille, une commande ou le sur mesure : on répond sur WhatsApp.", true],
    ["rdv.titre", "Rendez vous, titre", "Passe nous voir à Ouakam"],
    ["rdv.phrase", "Rendez vous, phrase", "Pour essayer une pièce, faire prendre tes mesures ou retirer ta commande.", true],
    ["recherche.note", "Recherche par photo", "Tu as vu une pièce sur Instagram ou dans un statut ? Donne la capture. L'image reste sur ton téléphone.", true],
    ["journal.titre", "Journal, titre", "Le journal"],
    ["journal.phrase", "Journal, phrase", "Ce qui se passe à l'atelier, entre deux chapitres.", true],
    ["perdu.titre", "Page introuvable, titre", "Derrière cette porte, il n'y a rien"],
    ["perdu.phrase", "Page introuvable, phrase", "Le lien est peut être ancien. Toutes les pièces sont dans la boutique.", true],
    ["pied.phrase", "Sous le logo, en bas de page", "Maison de luxe créatif, à Dakar."],
  ]),
  ...g("Page de soutien (visible quand la vente des cartes est ouverte)", [
    ["soutien.titre", "Titre", "Prends ta carte FANG"],
    ["soutien.phrase", "Phrase", "Les cartes financent l'équipe, une ligne plus accessible en upcycling et la suite de l'univers.", true],
    ["soutien.2000", "Carte à 2 000 FCFA, un avantage par ligne", "Ta carte numérique, valable sur tous les sites de FANG\nL'entrée dans la communauté Am Hoti\nTon prénom en Ohaso sur le mur des soutiens\nLes drops quelques heures avant le public", true],
    ["soutien.5000", "Carte à 5 000 FCFA, un avantage par ligne", "Tout ce que donne la carte à 2 000\nLa carte physique\nLes drops 24 heures avant le public\nLa personnalisation offerte sur une commande", true],
    ["soutien.10000", "Carte à 10 000 FCFA et plus, un avantage par ligne", "Tout ce que donne la carte à 5 000\nLes drops 48 heures avant le public\nUn objet à ton prénom en Ohaso\nUn atelier upcycling avec Fallou, une fois par saison", true],
  ]),
  ...g("Google et les partages", [
    ["seo.titre", "Titre dans Google", "FANG, maison de luxe créatif à Dakar"],
    ["seo.description", "Description dans Google", "Maison de luxe créatif à Dakar. Des archétypes tirés de vraies vies, des chapitres, et des pièces faites à la main au Sénégal.", true],
  ]),
];
export const DEFAUTS: Record<string, string> = Object.fromEntries(TEXTES.map((t) => [t.cle, t.defaut]));

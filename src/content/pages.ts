/**
 * Pages d'information. Textes à faire relire par un juriste sénégalais avant la mise en ligne.
 * Format : un titre de section commence par "## ", le reste est du texte.
 */
export type InfoPage = { slug: string; title: string; intro: string; body: string };

export const INFO_PAGES: InfoPage[] = [
  {
    slug: "cgv",
    title: "Conditions générales de vente",
    intro: "Ces conditions s'appliquent à toute commande passée sur la boutique FANG.",
    body: `## Qui vend
La boutique est tenue par FANG, maison de luxe créatif fondée par Fallou Ngom, à Dakar, Sénégal.

## Les pièces
Chaque pièce est faite à la main à Dakar, dans des tissus locaux ou chinés sur les marchés. Deux pièces d'un même modèle peuvent avoir de légères différences de tissu ou de motif : c'est le propre du travail à la main.

## La commande
Tu choisis tes pièces, tes tailles et ta livraison, puis tu envoies la commande sur WhatsApp depuis le panier. L'atelier te confirme alors le prix total, la livraison et le délai. La commande est ferme quand le paiement est reçu.

## Les prix
Les prix sont en francs CFA (FCFA). Le prix affiché est celui que le site calcule au moment de la commande. Les frais de livraison sont annoncés avant le paiement.

## Le paiement
Wave, Orange Money, virement, ou espèces à Dakar. FANG ne garde jamais de numéro de carte.

## La confection et la livraison
Le délai de confection est de 2 à 6 semaines selon la pièce. La livraison se fait à Dakar, dans les régions et à l'international, au prix annoncé avant le paiement.

## Retours et échanges
Voir la page Retours et échanges.

## Le sur mesure
Une pièce faite à tes mesures demande un acompte. Elle ne peut pas être reprise, sauf défaut de confection.

## Le droit applicable
Ces conditions suivent le droit sénégalais, notamment la loi 2008-08 sur les transactions électroniques.`,
  },
  {
    slug: "confidentialite",
    title: "Politique de confidentialité",
    intro: "Ce que FANG garde sur toi, pourquoi, et comment le voir ou l'effacer.",
    body: `## Ce que nous gardons
Ton nom, ton téléphone, ta ville et le contenu de ta commande. Si tu crées un compte : ton mail, ton archétype et, si tu le souhaites, tes mesures.

## Pourquoi
Pour préparer et livrer ta commande, et te conseiller la bonne taille. Les messages sur les nouveautés ne partent qu'avec ton accord, que tu peux retirer à tout moment.

## Avec qui
Seulement avec ceux qui livrent ta commande et ceux qui encaissent le paiement. Rien n'est vendu ni partagé à d'autres.

## Combien de temps
Trois ans après ta dernière commande, puis tout est effacé.

## Tes droits
Dans ton compte, tu peux corriger tes données, les télécharger et les effacer toi même. Tu peux aussi le demander à FANG sur WhatsApp. Ces droits viennent de la loi 2008-12 sur la protection des données personnelles, contrôlée par la CDP (Commission de protection des données personnelles).

## Les cookies
Le site garde ton panier et tes mesures sur ton téléphone, et un cookie de connexion si tu as un compte. Aucun cookie de publicité. Si tu cherches une pièce avec une capture d'écran, l'image reste sur ton téléphone.`,
  },
  {
    slug: "retours",
    title: "Retours et échanges",
    intro: "Ce qui se passe si une pièce ne te va pas.",
    body: `## Le délai
Tu as 14 jours après réception pour nous dire qu'une pièce ne te convient pas.

## Les conditions
La pièce revient non portée, avec son étiquette, dans son emballage.

## Le sur mesure
Une pièce faite à tes mesures ne peut pas être reprise, sauf défaut de confection.

## Comment faire
Écris à FANG sur WhatsApp. Nous te disons comment renvoyer la pièce. Une fois reçue et vérifiée, nous te remboursons sous 14 jours, par le moyen que tu as utilisé pour payer.

## Les frais de retour
Ils sont à ta charge, sauf si la pièce a un défaut ou si nous nous sommes trompés.

## Changer de taille
Possible une fois par commande, selon le stock ou le temps de refaire la pièce.`,
  },
  {
    slug: "guide-tailles",
    title: "Guide des tailles",
    intro: "Des mesures pour t'aider à choisir. Toutes les morphologies sont les bienvenues.",
    body: `## Prendre ses mesures
Passe le mètre autour de toi, bien à plat, sans serrer. La poitrine se prend sous les bras, la taille au creux, les hanches à l'endroit le plus large. Tout est en centimètres.

## Sur chaque pièce
Sous les tailles, touche « Je ne connais pas ma taille » et entre une mesure ou deux. Le site te dit laquelle prendre, et où la pièce sera ample.

## Entre deux tailles, ou au delà du XL
Choisis « À mes mesures ». L'atelier coupe la pièce pour toi.`,
  },
  {
    slug: "faq",
    title: "Questions fréquentes",
    intro: "La commande, la confection et la livraison.",
    body: `## Combien de temps prend la confection ?
De 2 à 6 semaines selon la pièce. Chaque pièce est faite à la main à Dakar.

## Comment je paie ?
Wave, Orange Money, virement, ou espèces à Dakar. L'atelier te confirme tout sur WhatsApp avant que tu paies.

## Vous livrez à l'étranger ?
Oui. Le prix de la livraison t'est annoncé avant le paiement.

## Je peux commander une pièce à mes mesures ?
Oui. Sur la fiche de la pièce, choisis « À mes mesures ». Si tes mesures sont dans ton compte, l'atelier les a déjà.

## Où est l'atelier ?
À Dakar, avec une boutique à Ouakam.`,
  },
];

export function getInfoPage(slug: string): InfoPage | undefined {
  return INFO_PAGES.find((p) => p.slug === slug);
}

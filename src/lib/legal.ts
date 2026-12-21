// ─────────────────────────────────────────────────────────────────────────────
// Informations légales d'Emerelys : à compléter ICI, à un seul endroit.
//
// Toutes les pages légales (mentions légales, CGV, confidentialité, livraison,
// rétractation) lisent ce fichier. Tant qu'un champ vaut '' (vide), la page
// affiche à sa place un repère surligné « à compléter », bien visible.
//
// Remplis chaque champ entre les guillemets, puis vérifie les pages :
// /mentions-legales, /cgv, /confidentialite, /livraison-retours, /retractation
// ─────────────────────────────────────────────────────────────────────────────

export const LEGAL = {
  // Date de la dernière mise à jour des textes (affichée en haut de chaque page).
  lastUpdate: '21 décembre 2026', // ex. '15 janvier 2027'

  // ── Toi, la vendeuse (entreprise individuelle) ────────────────────────────
  seller: {
    legalName: 'Emy BAUDRAN',     // Prénom NOM, tel qu'inscrit au registre
    tradeName: 'Emerelys',        // Nom commercial
    address: '15 rue Jean Giono', // Adresse de l'entreprise (domiciliation possible)
    postalCode: '13430',
    city: 'Eyguières',
    country: 'France',
    siren: '943297689',           // 9 chiffres
    registry: 'Registre national des entreprises (RNE)',
    email: '',                    // Adresse de contact (laisse vide pour reprendre celle de links.ts)
    phone: '07 65 28 35 41',      // Obligatoire pour un site marchand
    // Mention de TVA des micro-entreprises en franchise (en vigueur depuis le 1er septembre 2026).
    vatMention: 'TVA non applicable, art. L. 223 et s. du code des impositions sur les biens et services (CIBS)',
  },

  // ── Hébergement ──────────────────────────────────────────────────────────
  // Hébergeur du site (Bolt). Vérifie le nom et l'adresse dans les conditions de Bolt
  // au moment de la publication.
  siteHost: {
    name: 'StackBlitz, Inc. (Bolt)',
    address: '1160 Battery Street, Suite 30W, San Francisco, CA 94111, États-Unis',
    phone: '',                    // Bolt ne publie aucun numéro : l'e-mail ci-dessous est affiché à la place
    email: 'legal@stackblitz.com', // Contact juridique indiqué dans les conditions d'utilisation de StackBlitz
    website: 'https://bolt.new',
  },
  // Boutique, paiement et commandes.
  shopHost: {
    name: 'Shopify International Limited',
    address: 'Victoria Buildings, 2e étage, 1-2 Haddington Road, Dublin 4, D04 XN32, Irlande',
    website: 'https://www.shopify.com/fr',
  },

  // ── Médiateur de la consommation (adhésion obligatoire) ──────────────────
  // Choisis un médiateur référencé sur https://www.economie.gouv.fr/mediation-conso
  mediator: {
    name: '',
    address: '',
    website: '',
  },

  // ── Livraison ────────────────────────────────────────────────────────────
  shipping: {
    zones: 'France métropolitaine et dans les pays de l’Union européenne',
    // Pays de l'Union européenne livrés (pas de douane). Doit correspondre à la zone « Europe » de Shopify.
    europeCountries: 'Allemagne, Autriche, Belgique, Bulgarie, Chypre, Croatie, Danemark, Espagne, Estonie, Finlande, Grèce, Hongrie, Irlande, Italie, Lettonie, Lituanie, Luxembourg, Malte, Pays-Bas, Pologne, Portugal, Roumanie, Slovaquie, Slovénie, Suède et République tchèque',
    carriers: 'La Poste, en Lettre suivie',
    rates: '3,90 € en France métropolitaine, 7,90 € vers les autres pays de l’Union européenne',
    freeFrom: '150 €',            // Livraison offerte à partir de ce montant
    preparation: '2 à 3 jours ouvrés',
    transit: 'environ 2 à 4 jours ouvrés en France métropolitaine et 4 à 8 jours ouvrés vers les autres pays de l’Union européenne (délais indicatifs)',
  },

  // ── Retours ──────────────────────────────────────────────────────────────
  returns: {
    address: 'Emy BAUDRAN – Emerelys, 15 rue Jean Giono, 13430 Eyguières, France', // Adresse où renvoyer un bijou
    // Qui paie le renvoi en cas de rétractation : 'client' (le plus courant) ou 'vendeur'.
    costPaidBy: 'client' as 'client' | 'vendeur',
    // Mets true UNIQUEMENT si tes boucles d'oreilles sont livrées sous un emballage
    // scellé (sachet hygiénique fermé) : elles ne sont alors plus échangeables une fois descellées.
    sealedEarrings: false,
  },

  // ── Paiement ─────────────────────────────────────────────────────────────
  payment: {
    methods: 'carte bancaire et autres moyens proposés sur la page de paiement sécurisée Shopify',
  },

  // ── Personnalisation ─────────────────────────────────────────────────────
  // true si tu proposes des bijoux personnalisés ou sur mesure (gravure, taille ou couleur à la demande).
  customOrders: true,

  // ── Prestataires qui traitent des données (politique de confidentialité) ──
  providers: {
  },
};

// Adresse complète, ou '' si un élément manque.
export function fullAddress(a: { address: string; postalCode: string; city: string; country: string }) {
  if (!a.address || !a.postalCode || !a.city) return '';
  return `${a.address}, ${a.postalCode} ${a.city}, ${a.country}`;
}

// Affichage du SIREN par groupes de trois chiffres.
export function formatSiren(siren: string) {
  const digits = siren.replace(/\D/g, '');
  return digits.length === 9 ? digits.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : siren;
}

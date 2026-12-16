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
  lastUpdate: '',                 // ex. '15 janvier 2027'

  // ── Toi, la vendeuse (entreprise individuelle) ────────────────────────────
  seller: {
    legalName: '',                // Prénom NOM, tel qu'inscrit au registre (ex. 'Camille DUPONT')
    tradeName: 'Emerelys',        // Nom commercial
    address: '',                  // Adresse de l'entreprise (domiciliation possible)
    postalCode: '',
    city: '',
    country: 'France',
    siren: '',                    // 9 chiffres, reçus après l'immatriculation
    registry: 'Registre national des entreprises (RNE)',
    email: '',                    // Adresse de contact (laisse vide pour reprendre celle de links.ts)
    phone: '',                    // Obligatoire pour un site marchand (un numéro professionnel suffit)
    // Mention de TVA des micro-entreprises en franchise (en vigueur depuis le 1er septembre 2026).
    vatMention: 'TVA non applicable, art. L. 223 et s. du code des impositions sur les biens et services (CIBS)',
  },

  // ── Hébergement ──────────────────────────────────────────────────────────
  // Hébergeur du site (Bolt). Vérifie le nom et l'adresse dans les conditions de Bolt
  // au moment de la publication, et ajoute un téléphone (exigé par la loi).
  siteHost: {
    name: 'StackBlitz, Inc. (Bolt)',
    address: '',
    phone: '',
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
    zones: 'France métropolitaine',
    carriers: '',                 // ex. 'Colissimo, Mondial Relay'
    rates: '',                    // ex. '4,90 € en point relais, 6,90 € à domicile'
    freeFrom: '150 €',            // Livraison offerte à partir de ce montant
    preparation: '',              // ex. '3 à 5 jours ouvrés'
    transit: '',                  // ex. '2 à 4 jours ouvrés après expédition'
  },

  // ── Retours ──────────────────────────────────────────────────────────────
  returns: {
    address: '',                  // Adresse où renvoyer un bijou (souvent la même que l'entreprise)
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
    newsletter: '',               // Outil d'envoi de la newsletter (ex. 'Brevo', 'Resend')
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

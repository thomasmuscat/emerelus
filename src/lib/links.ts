// Réglages de contact et de liens du site : tout se modifie ici, à un seul endroit.

// Adresse e-mail affichée sur le site (page « M'écrire », pied de page, page Informations).
export const CONTACT_EMAIL = 'contact@emerelys.fr';

// Réseaux sociaux : colle l'adresse complète de ta page entre les guillemets.
// Tant que c'est vide (''), l'icône n'apparaît pas sur le site.
export const SOCIAL_LINKS = {
  instagram: '',
  facebook: '',
};

// Adresse de la fonction qui enregistre les inscriptions à la newsletter.
export const NEWSLETTER_ENDPOINT = 'https://tahouawiowhzoswwpfwo.supabase.co/functions/v1/newsletter-subscribe';

// Pages légales du site (leur contenu se règle dans src/lib/legal.ts).
export const POLICY_LINKS = {
  legal: '/mentions-legales',
  terms: '/cgv',
  shipping: '/livraison-retours',
  refund: '/livraison-retours#retours',
  withdrawal: '/retractation',
  privacy: '/confidentialite',
};
// Numéro WhatsApp professionnel pour les demandes sur mesure, au format international
// sans « + » ni espaces (ex. '33612345678' pour 06 12 34 56 78). Vide : le bouton WhatsApp est masqué.
export const WHATSAPP_NUMBER = '';

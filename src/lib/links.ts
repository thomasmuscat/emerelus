// Réglages de contact et de liens du site : tout se modifie ici, à un seul endroit.

// Adresse e-mail affichée sur le site (page « M'écrire », pied de page, page Informations).
export const CONTACT_EMAIL = 'contact@emeryls.com';

// Réseaux sociaux : colle l'adresse complète de ta page entre les guillemets.
// Tant que c'est vide (''), l'icône n'apparaît pas sur le site.
export const SOCIAL_LINKS = {
  instagram: '',
  facebook: '',
};

// Adresse de la fonction qui enregistre les inscriptions à la newsletter.
export const NEWSLETTER_ENDPOINT = 'https://tahouawiowhzoswwpfwo.supabase.co/functions/v1/newsletter-subscribe';

// Pages légales gérées dans Shopify (Paramètres > Politiques).
const STORE_DOMAIN = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN as string | undefined;
const policy = (slug: string, fallback: string) => (STORE_DOMAIN ? `https://${STORE_DOMAIN}/policies/${slug}` : fallback);

export const POLICY_LINKS = {
  shipping: policy('shipping-policy', '/informations#livraison'),
  refund: policy('refund-policy', '/informations#livraison'),
  privacy: policy('privacy-policy', '/informations#contact'),
  terms: policy('terms-of-service', '/informations#contact'),
};
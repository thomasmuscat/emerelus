// Réglages de contact et de liens du site : tout se modifie ici, à un seul endroit.

// Adresse e-mail affichée sur le site (page « M'écrire », pied de page, page Informations).
export const CONTACT_EMAIL = 'contact@emerelys.fr';

// Réseaux sociaux : colle l'adresse complète de ta page entre les guillemets.
// Tant que c'est vide (''), l'icône n'apparaît pas sur le site.
export const SOCIAL_LINKS = {
  instagram: '',
  facebook: '',
};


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
export const WHATSAPP_NUMBER = '33765283541';

/**
 * Ouvre WhatsApp avec un message prêt.
 * Sur téléphone : ouvre directement l'application (whatsapp://), et si elle n'est pas
 * installée, bascule au bout d'un instant sur wa.me (qui propose de l'installer).
 * Sur ordinateur : ouvre wa.me dans un nouvel onglet (WhatsApp Web ou l'application de bureau).
 */
export function openWhatsApp(text: string): void {
  const phone = WHATSAPP_NUMBER.replace(/\D/g, '');
  const encoded = encodeURIComponent(text);
  const webUrl = `https://wa.me/${phone}?text=${encoded}`;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isMobile) {
    window.open(webUrl, '_blank', 'noopener');
    return;
  }
  let left = false;
  const onHide = () => { if (document.visibilityState === 'hidden') left = true; };
  document.addEventListener('visibilitychange', onHide);
  window.location.href = `whatsapp://send?phone=${phone}&text=${encoded}`;
  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', onHide);
    if (!left && document.visibilityState === 'visible') window.location.href = webUrl;
  }, 1500);
}

// Réglages de la page « Bijoux sur mesure » (/sur-mesure).
// Un champ vide s'affiche sur la page comme un repère surligné « à compléter ».
export const SUR_MESURE = {
  responseDelay: '24 à 48 heures',
  makingDelay: '2 à 3 semaines',
  payment: 'Un acompte de 50 % est réglé à la commande, c’est-à-dire à la validation du devis. Le solde est réglé avant l’expédition.',
  // Fourchettes proposées dans le formulaire (laisse vide pour ne pas demander de budget).
  budgets: [] as string[], // ex. ['Moins de 80 €', '80 à 150 €', '150 à 300 €', 'Plus de 300 €']
};

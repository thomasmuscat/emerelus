// Réglages de la page « Bijoux sur mesure » (/sur-mesure).
// Un champ vide s'affiche sur la page comme un repère surligné « à compléter ».
export const SUR_MESURE = {
  responseDelay: '',      // ex. '48 heures'
  makingDelay: '',        // ex. '3 à 4 semaines'
  weddingAdvance: '',     // ex. '3 mois' (combien de temps avant un mariage te contacter)
  payment: '',            // ex. 'Un acompte de 30 % à la validation du devis, le solde avant l’envoi.'
  // Fourchettes proposées dans le formulaire (laisse vide pour ne pas demander de budget).
  budgets: [] as string[], // ex. ['Moins de 80 €', '80 à 150 €', '150 à 300 €', 'Plus de 300 €']
};

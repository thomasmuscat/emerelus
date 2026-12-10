# Project memory

## Product intent & audience

- Boutique e-commerce « Emerelys » : bijoux faits main (perles de culture, pièces uniques), connectée à Shopify ; départ d'une réplique de site vitrine.
- PWA installable + notifications push OneSignal pour annoncer les nouvelles créations.
- Audience : clientes recherchant des bijoux artisanaux uniques ; ton personnel/authentique.

## Brand personality & voice

- Ton chaleureux, personnel, artisanal (première personne), contenu en français.
- Récit centré sur le fait main, l'unicité et l'authenticité des perles de culture.

## Visual design & UX direction

- Palette : vert forêt/sauge, ivoire, rose poudré, touches dorées ; finitions dorées et effets de relief.
- Design centralisé dans `src/index.css` ; typographies de substitution à conserver.
- Page d'accueil (`src/App.tsx`) : hero, histoire de l'atelier, sections décoratives — **intouchables**.
- Fiches produits : format portrait 4:5 ; collections : cartes centrées, 4:3, 3 par ligne desktop, 1 vignette mobile ; collection vide → message dédié, pas d'erreur.
- Page « Mon compte » (`/compte`) : invité vs compte Shopify + avantages + rappel paiement sécurisé.
- Icône lotus (signature) ; favoris = lotus rose (trait vert foncé + remplissage rose profond quand aimé, halo + respiration).
- Logo header/footer (~34/30 px) : trait épais, rempli doré, ombre légère, nom « EMERELYS ».
- PWA : icônes lotus doré sur fond sauge ; page hors ligne aux couleurs de l'atelier ; thème vert forêt.
- Fenêtre notifications : bandeau bas discret maison (« Ne manquez aucune nouvelle création ✨ » / « Être avertie » / « Plus tard ») — **aucun prompt OneSignal natif**.
- Tutoriel d'installation iPhone en 6 étapes ; écran succès « C'est activé ! ✨ ».

## Decisions, constraints & rationale

- Stack : Vite + React, Tailwind, hooks, lucide-react, alias `@/` (voir `.bolt/prompt`). Supabase pour les données de notifications.
- Shopify Storefront API via `VITE_SHOPify_*` ; tout e-commerce via Shopify ; checkout = redirection `checkoutUrl` ; comptes clients délégués à Shopify. **Ne pas toucher produits/commandes/paiements.**
- Routage : pages boutique, collections dynamiques, fiche produit, panier, compte, `/notifications`, `/admin/notifications` (mot de passe `emerelys-admin`, à changer) + écran diagnostic technique.
- OneSignal : SDK Web frontend, clé REST côté serveur uniquement ; abonnement actif seulement après confirmation réelle.
- iOS : autorisation uniquement au clic sur « J'active les notifications » (jamais automatique).
- Service worker **fusionné unique** `/sw.js` à la racine ; `serviceWorkerPath: "/sw.js"` dans `OneSignal.init` (correctif validé).
- OneSignal vérifie le domaine exact : configurer `website-replication-ofn8.bolt.host` (sans `https://` ni slash) dans Réglages → Web Push.
- **Correctif push (récent)** : un « Push slide prompt » était actif dans le dashboard OneSignal → bandeau blanc « Subscribe » parasite qui volait l'inscription ; il faut le **désactiver dans le tableau de bord OneSignal**. Côté code : suppression de l'appel manuel `Notification.requestPermission()` et de tout pré-check réseau (`isOneSignalConfigured`) avant `optIn()` — sur iOS l'appel à `optIn()` doit être **direct dans le geste utilisateur** pour ne pas casser la chaîne de geste. Même correction dans `/notifications` et la page compte.
- Messages d'erreur différenciés : refus → réglages iPhone ; problème connexion → message dédié.
- Logique réapparition fenêtre : PWA ~4 s à chaque ouverture tant que non activée ; « Plus tard » masque pour la session ; Safari : délai 7 jours après refus.
- Automatisation : fonction serveur détecte première publication produit → notification « Une nouvelle création vient d'arriver ! ✨ » ; anti-doublons ; tables Supabase (abonnés, historique, suivi produits).
- Collection « Page d'accueil » masquée ; onglets boutique dynamiques depuis collections Shopify.
- Checkout « Opening soon » : verrouillage côté admin Shopify uniquement.

## Open questions & assumptions

- **Blocage actuel** : après correction, la création d'abonné doit être retestée : republier → désinstaller/réinstaller la PWA iPhone → « J'accepte » → vérifier OneSignal → Audience → Subscriptions. Si le bandeau « Subscribe » réapparaît, il est encore actif côté dashboard OneSignal (à désactiver dans Settings → Pop-ups / Push slide).
- Comptes clients Shopify à activer dans l'admin — à confirmer.
- Checkout Shopify verrouillé : forfait/moyens de paiement à activer côté admin.
- Proposition non tranchée : bouton panier passant par la page compte avant paiement.
- Statistiques de clics détaillées nécessitent un plan OneSignal payant.
- Boutique : 1 « Test produit » + 3 collections (dont « Page d'accueil » masquée) ; vraies créations à ajouter.
- Identité de marque (nom, bio, réseaux) non fournie.
- Validations en attente : abonné visible dans Audience → Subscriptions, rose des favoris, logo lotus doré, format 4:3 collections, première vraie notification reçue sur iPhone.
- Tests restants : parcours iPhone (Safari + PWA), Android, refus/déjà-accepté/désinstallation, publication produit — jamais d'envoi réel à toutes les clientes pendant les tests.
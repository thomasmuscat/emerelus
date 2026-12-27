/**
 * Page « Coming soon » : tant que SITE_OUVERT vaut false, les visiteuses ne voient que la page d'attente.
 * Pour ouvrir le site à tout le monde : passer SITE_OUVERT à true, puis publier.
 * C'est un rideau, pas un coffre-fort : ne rien mettre de secret dans le site.
 */
export const SITE_OUVERT = false;

const EMPREINTE_CODE = '6e139da81674ab7cf8e5a0a9c3303c12e43d6b3e3f5f54e584498f67e83d75d4';
const CLE_ACCES = 'emerelys_acces_atelier';
/** Pages toujours accessibles : informations légales et espaces protégés par mot de passe. */
const PAGES_LIBRES = ['/mentions-legales', '/confidentialite', '/admin/notifications', '/admin/galerie'];

/** L'espace de travail de Bolt (et les essais en local) montre toujours le site complet. Toute adresse publiée affiche la page d'attente. */
const espaceDeTravail = (): boolean => /(^localhost$|^127\.|webcontainer|staticblitz|stackblitz)/.test(window.location.hostname);
/** « ?attente » affiche la page d'attente même dans l'aperçu Bolt. */
const apercuDemande = (): boolean => new URLSearchParams(window.location.search).has('attente');

function accesEnregistre(): boolean {
  try { return window.localStorage.getItem(CLE_ACCES) === EMPREINTE_CODE; } catch { return false; }
}

export function siteCache(chemin: string): boolean {
  return enAttente() && !PAGES_LIBRES.includes(chemin.replace(/\/+$/, ''));
}

/** Vrai pour une visiteuse sans accès, quelle que soit la page. */
export function enAttente(): boolean {
  if (apercuDemande()) return true;
  return !SITE_OUVERT && !espaceDeTravail() && !accesEnregistre();
}

/** Vérifie le code et s'en souvient sur cet appareil. */
export async function ouvrirAvecCode(code: string): Promise<boolean> {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim().toLowerCase()));
  const empreinte = Array.from(new Uint8Array(octets), (octet) => octet.toString(16).padStart(2, '0')).join('');
  if (empreinte !== EMPREINTE_CODE) return false;
  try { window.localStorage.setItem(CLE_ACCES, EMPREINTE_CODE); } catch { /* navigation privée : valable pour cette visite */ }
  return true;
}

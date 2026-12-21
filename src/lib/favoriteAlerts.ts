import { getCurrentPushToken, isPushSubscribed } from '@/lib/onesignal';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabaseConfig';
import type { ShopProduct } from '@/lib/shopify';

const FAVORITES_STORAGE_KEY = 'emerelys_favorites';

/** Étiquette Shopify qui signale un bijou annoncé pour un prochain drop. */
export const DROP_TAG = 'drop';

export function isUpcomingDrop(product: Pick<ShopProduct, 'availableForSale' | 'tags'>): boolean {
  return !product.availableForSale && product.tags.some((tag) => tag.trim().toLowerCase() === DROP_TAG);
}

/** Libellé à afficher quand un bijou n'est pas achetable. */
export function unavailableLabel(product: Pick<ShopProduct, 'availableForSale' | 'tags'>): string {
  return isUpcomingDrop(product) ? 'Bientôt disponible' : 'Épuisé';
}

function readFavorites(): string[] {
  try {
    const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    return saved ? (JSON.parse(saved) as string[]) : [];
  } catch {
    return [];
  }
}

let pending: number | null = null;

/**
 * Envoie au serveur la liste des favoris de cet appareil, s'il est abonné aux notifications.
 * Seul l'identifiant anonyme d'abonnement est transmis : ni nom, ni e-mail.
 */
export async function syncFavoriteAlerts(handles: string[] = readFavorites()): Promise<void> {
  if (!(await isPushSubscribed())) return;
  const token = await getCurrentPushToken();
  if (!token) return;
  await fetch(`${SUPABASE_URL}/rest/v1/rpc/sync_favorite_alerts`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_push_token: token, p_handles: handles.slice(0, 200) }),
  }).catch(() => undefined);
}

/** Même chose, regroupée : plusieurs clics rapprochés ne font qu'un seul envoi. */
export function scheduleFavoriteAlertsSync(handles: string[]): void {
  if (pending !== null) window.clearTimeout(pending);
  pending = window.setTimeout(() => {
    pending = null;
    syncFavoriteAlerts(handles).catch(() => undefined);
  }, 800);
}

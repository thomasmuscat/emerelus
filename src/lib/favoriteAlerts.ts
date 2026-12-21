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
export function unavailableLabel(product: Pick<ShopProduct, 'availableForSale' | 'tags'>, drop?: { releasedAt: Date | null } | null): string {
  if (drop?.releasedAt && Date.now() - drop.releasedAt.getTime() < 15 * 60 * 1000) return 'Mise en vente…';
  return isDropPending(product, drop) ? 'Bientôt disponible' : 'Épuisé';
}

/** Drop pas encore sorti : étiquette « drop » ou compte à rebours en cours. */
export function isDropPending(product: Pick<ShopProduct, 'availableForSale' | 'tags'>, drop?: { releasedAt: Date | null } | null): boolean {
  if (product.availableForSale) return false;
  if (drop) return !drop.releasedAt;
  return isUpcomingDrop(product);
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

// ── Compte à rebours des drops ──────────────────────────────────────────────
export type DropInfo = { releaseAt: Date; releasedAt: Date | null };

const dropCache = new Map<string, { info: DropInfo | null; fetchedAt: number }>();

/** Heure de sortie des bijoux « drop » (calculée par le serveur : 24 h après leur mise en ligne). */
export async function fetchDropSchedule(handles: string[]): Promise<Map<string, DropInfo | null>> {
  const result = new Map<string, DropInfo | null>();
  const missing = handles.filter((handle) => {
    const cached = dropCache.get(handle);
    // Un compte à rebours connu est gardé 1 min ; « pas encore de compte à rebours » seulement 2 s.
    if (cached && Date.now() - cached.fetchedAt < (cached.info ? 60_000 : 2_000)) {
      result.set(handle, cached.info);
      return false;
    }
    return true;
  });
  if (missing.length > 0) {
    const list = missing.map((handle) => `"${handle.replace(/"/g, '')}"`).join(',');
    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/drop_schedule?select=product_handle,release_at,released_at&product_handle=in.(${encodeURIComponent(list)})`,
        { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } },
      );
      const rows = response.ok ? (await response.json()) as { product_handle: string; release_at: string; released_at: string | null }[] : [];
      for (const handle of missing) {
        const row = rows.find((candidate) => candidate.product_handle === handle);
        const info = row ? { releaseAt: new Date(row.release_at), releasedAt: row.released_at ? new Date(row.released_at) : null } : null;
        dropCache.set(handle, { info, fetchedAt: Date.now() });
        result.set(handle, info);
      }
    } catch {
      for (const handle of missing) result.set(handle, null);
    }
  }
  return result;
}

/** Temps restant, en texte court : « 23 h 14 min », « 12 min 05 s ». */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Mise en vente imminente';
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')} min ${String(seconds).padStart(2, '0')} s`;
  return `${minutes} min ${String(seconds).padStart(2, '0')} s`;
}

const seenAt = new Map<string, number>();

/**
 * Le site voit un bijou « drop » qui n'a pas encore de compte à rebours (il vient d'être activé) :
 * on demande au serveur de le démarrer tout de suite, au lieu d'attendre sa vérification de la minute.
 */
export async function reportDropSeen(handle: string): Promise<void> {
  const last = seenAt.get(handle) ?? 0;
  if (Date.now() - last < 20_000) return;
  seenAt.set(handle, Date.now());
  await fetch(`${SUPABASE_URL}/functions/v1/notify-new-product?action=drop-seen`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
    body: '{}',
  }).catch(() => undefined);
  dropCache.delete(handle);
  window.dispatchEvent(new Event('emerelys:drop-started'));
}

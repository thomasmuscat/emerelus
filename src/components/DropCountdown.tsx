import { useEffect, useState } from 'react';
import { fetchDropSchedule, formatRemaining, isUpcomingDrop, reportDropSeen, type DropInfo } from '@/lib/favoriteAlerts';
import type { ShopProduct } from '@/lib/shopify';

/**
 * Calendrier du drop d'un bijou non achetable (heure de sortie, et heure réelle de mise en vente).
 * Relu chaque minute. Aussi pour un bijou dont l'étiquette « drop » vient d'être retirée :
 * c'est ce qui permet à la fiche de se mettre à jour juste après la sortie.
 */
export function useDrop(product: Pick<ShopProduct, 'handle' | 'availableForSale' | 'tags'> | null): DropInfo | null {
  const [info, setInfo] = useState<DropInfo | null>(null);
  const handle = product?.handle;
  const upcoming = Boolean(product && isUpcomingDrop(product));
  const watch = Boolean(product && (!product.availableForSale || upcoming));
  useEffect(() => {
    if (!handle || !watch) { setInfo(null); return; }
    let cancelled = false;
    let fast: number | undefined;
    const load = () => fetchDropSchedule([handle]).then((map) => {
      if (cancelled) return null;
      const next = map.get(handle) ?? null;
      setInfo(next);
      return next;
    });
    load().then((first) => {
      // Bijou « drop » tout juste activé, sans compte à rebours : on le fait démarrer et on
      // relit toutes les 2 secondes jusqu'à ce qu'il apparaisse (1 minute au plus).
      if (cancelled || first || !upcoming) return;
      reportDropSeen(handle).then(() => load());
      let tries = 0;
      fast = window.setInterval(() => {
        tries += 1;
        load().then((next) => { if (next || tries > 30) window.clearInterval(fast); });
      }, 2000);
    });
    const timer = window.setInterval(load, 60_000);
    return () => { cancelled = true; window.clearInterval(timer); if (fast) window.clearInterval(fast); };
  }, [handle, watch, upcoming]);
  return info;
}

/** Compte à rebours qui se met à jour chaque seconde. */
export function DropCountdown({ releaseAt, className, prefix = 'Disponible dans ' }: { releaseAt: Date; className?: string; prefix?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = releaseAt.getTime() - now;
  return (
    <span className={className} aria-live="off">
      {remaining > 0 ? <>{prefix}<strong>{formatRemaining(remaining)}</strong></> : formatRemaining(remaining)}
    </span>
  );
}

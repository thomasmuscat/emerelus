import { useEffect, useState } from 'react';
import { fetchDropSchedule, formatRemaining, isUpcomingDrop, type DropInfo } from '@/lib/favoriteAlerts';
import type { ShopProduct } from '@/lib/shopify';

/**
 * Calendrier du drop d'un bijou non achetable (heure de sortie, et heure réelle de mise en vente).
 * Relu chaque minute. Aussi pour un bijou dont l'étiquette « drop » vient d'être retirée :
 * c'est ce qui permet à la fiche de se mettre à jour juste après la sortie.
 */
export function useDrop(product: Pick<ShopProduct, 'handle' | 'availableForSale' | 'tags'> | null): DropInfo | null {
  const [info, setInfo] = useState<DropInfo | null>(null);
  const handle = product?.handle;
  const watch = Boolean(product && (!product.availableForSale || isUpcomingDrop(product)));
  useEffect(() => {
    if (!handle || !watch) { setInfo(null); return; }
    let cancelled = false;
    const load = () => fetchDropSchedule([handle]).then((map) => { if (!cancelled) setInfo(map.get(handle) ?? null); });
    load();
    const timer = window.setInterval(load, 60_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [handle, watch]);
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

import { useEffect, useState } from 'react';
import { fetchDropSchedule, formatRemaining, isUpcomingDrop, type DropInfo } from '@/lib/favoriteAlerts';
import type { ShopProduct } from '@/lib/shopify';

/** Heure de sortie d'un bijou « drop », relue chaque minute. */
export function useDrop(product: Pick<ShopProduct, 'handle' | 'availableForSale' | 'tags'> | null): DropInfo | null {
  const [info, setInfo] = useState<DropInfo | null>(null);
  const upcoming = product ? isUpcomingDrop(product) : false;
  const handle = product?.handle;
  useEffect(() => {
    if (!handle || !upcoming) { setInfo(null); return; }
    let cancelled = false;
    const load = () => fetchDropSchedule([handle]).then((map) => { if (!cancelled) setInfo(map.get(handle) ?? null); });
    load();
    const timer = window.setInterval(load, 60_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [handle, upcoming]);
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

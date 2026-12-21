import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { formatRemaining } from '@/lib/favoriteAlerts';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabaseConfig';

const DISMISS_KEY = 'emerelys_drop_banner_closed';

type NextDrop = { releaseAt: Date; count: number };

/** Prochain drop programmé (le plus proche qui n'est pas encore sorti). */
async function fetchNextDrop(): Promise<NextDrop | null> {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/drop_schedule?select=release_at&released_at=is.null&order=release_at.asc&limit=50`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } },
    );
    if (!response.ok) return null;
    const rows = (await response.json()) as { release_at: string }[];
    // On ignore les sorties passées depuis plus de 10 minutes (drop déjà terminé côté boutique).
    const upcoming = rows.filter((row) => new Date(row.release_at).getTime() > Date.now() - 10 * 60 * 1000);
    if (upcoming.length === 0) return null;
    const first = new Date(upcoming[0].release_at);
    // Les bijoux qui sortent ensemble (à quelques minutes près) forment un seul drop.
    const count = upcoming.filter((row) => Math.abs(new Date(row.release_at).getTime() - first.getTime()) < 15 * 60 * 1000).length;
    return { releaseAt: first, count };
  } catch {
    return null;
  }
}

/**
 * Petite fenêtre flottante en bas de l'écran : visible par toutes les visiteuses dès qu'un drop
 * est programmé, avec le compte à rebours. Elle se ferme d'un clic (pour ce drop) et disparaît
 * d'elle-même quand le drop est sorti.
 */
export function DropBanner() {
  const [drop, setDrop] = useState<NextDrop | null>(null);
  const [closedFor, setClosedFor] = useState<string | null>(() => {
    try { return window.localStorage.getItem(DISMISS_KEY); } catch { return null; }
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    const load = () => fetchNextDrop().then((next) => { if (!cancelled) setDrop(next); });
    load();
    // Relu toutes les 30 secondes, et tout de suite quand un drop vient de démarrer.
    const timer = window.setInterval(load, 30_000);
    window.addEventListener('emerelys:drop-started', load);
    const later = () => window.setTimeout(load, 1500);
    window.addEventListener('emerelys:drop-started', later);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('emerelys:drop-started', load);
      window.removeEventListener('emerelys:drop-started', later);
    };
  }, []);

  useEffect(() => {
    if (!drop) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [drop]);

  // À zéro, on relit plus souvent pour faire disparaître la fenêtre dès la sortie.
  const remaining = drop ? drop.releaseAt.getTime() - now : 0;
  useEffect(() => {
    if (!drop || remaining > 0) return undefined;
    const timer = window.setTimeout(() => { fetchNextDrop().then(setDrop); }, 5000);
    return () => window.clearTimeout(timer);
  }, [drop, remaining <= 0, now]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!drop) return null;
  const key = drop.releaseAt.toISOString();
  if (closedFor === key) return null;

  const close = () => {
    setClosedFor(key);
    try { window.localStorage.setItem(DISMISS_KEY, key); } catch { /* navigation privée */ }
  };

  return (
    <div className="drop-banner" role="status">
      <Link to="/boutique" className="drop-banner-link">
        <span className="drop-banner-dot" aria-hidden="true" />
        <span className="drop-banner-text">
          <span className="drop-banner-label">{drop.count > 1 ? 'Prochain drop dans' : 'Nouvelle création dans'}</span>
          <strong>{remaining > 0 ? formatRemaining(remaining) : 'C’est maintenant…'}</strong>
        </span>
        <span className="drop-banner-cta">Voir</span>
      </Link>
      <button type="button" className="drop-banner-close" onClick={close} aria-label="Fermer">
        <X size={14} />
      </button>
    </div>
  );
}

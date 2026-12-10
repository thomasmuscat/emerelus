import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Wrench } from 'lucide-react';
import { initOneSignal } from '@/lib/onesignal';

type DiagnosticLine = {
  label: string;
  value: string;
  ok: boolean | null;
};

function judgment(value: string, ok: boolean | null): string {
  if (ok === true) return 'text-emerald-700';
  if (ok === false) return 'text-rose-700';
  return 'text-neutral-500';
}

function evaluate(label: string, value: string, ok: boolean | null): DiagnosticLine {
  return { label, value, ok };
}

export default function PushDiagnosticsPage() {
  const [loading, setLoading] = useState(true);
  const [lines, setLines] = useState<DiagnosticLine[]>([]);
  const [workers, setWorkers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const runDiagnostic = async () => {
    setLoading(true);
    setError(null);
    const results: DiagnosticLine[] = [];
    const nextWorkers: string[] = [];

    try {
      const permission = 'Notification' in window ? Notification.permission : 'unsupported';
      results.push(evaluate(
        'Autorisation notifications',
        permission,
        permission === 'granted' ? true : permission === 'denied' ? false : null,
      ));

      results.push(evaluate('Adresse du site', window.location.origin, null));
      results.push(evaluate(
        'Ouvert depuis l’écran d’accueil',
        (navigator as any).standalone === true || window.matchMedia('(display-mode: standalone)').matches ? 'Oui' : 'Non',
        (navigator as any).standalone === true || window.matchMedia('(display-mode: standalone)').matches,
      ));

      const oneSignal = await Promise.race([
        initOneSignal(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 10000)),
      ]);
      const initError = (window as any).__oneSignalInitError as string | undefined;
      results.push(evaluate('Erreur au démarrage OneSignal', initError || 'Aucune', !initError));
      results.push(evaluate(
        'Service OneSignal initialisé',
        oneSignal ? 'Oui' : 'Non',
        Boolean(oneSignal),
      ));

      if (oneSignal) {
        const oneSignalUserId = oneSignal.User?.onesignalId;
        results.push(evaluate('Identifiant utilisateur OneSignal', oneSignalUserId || '—', Boolean(oneSignalUserId)));

        const optedIn = await oneSignal.User?.PushSubscription?.optedIn;
        results.push(evaluate('Inscription active (optedIn)', optedIn ? 'Oui' : 'Non', Boolean(optedIn)));

        const subscriptionId = await oneSignal.User?.PushSubscription?.id;
        results.push(evaluate(
          'Identifiant d’abonnement (Push Subscription ID)',
          subscriptionId || '—',
          Boolean(subscriptionId),
        ));

        const token = await oneSignal.User?.PushSubscription?.token;
        results.push(evaluate('Jeton d’envoi (Push Token)', token || '—', Boolean(token)));
      } else {
        results.push(evaluate('Inscription active (optedIn)', '—', null));
        results.push(evaluate('Identifiant d’abonnement (Push Subscription ID)', '—', null));
        results.push(evaluate('Jeton d’envoi (Push Token)', '—', null));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }

    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        const scope = registration.scope;
        const script = registration.active?.scriptURL
          ?? registration.installing?.scriptURL
          ?? registration.waiting?.scriptURL
          ?? '—';
        nextWorkers.push(`${scope} → ${script}`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }

    setLines(results);
    setWorkers(nextWorkers);
    setLoading(false);
  };

  useEffect(() => {
    runDiagnostic();
  }, []);

  return (
    <div className="shop-page account-page">
      <section className="shop-hero">
        <span className="eyebrow">Diagnostic</span>
        <h1>État technique <em>des notifications</em></h1>
        <p>Cet écran est réservé au suivi technique de l’atelier. Il se met à jour à chaque ouverture.</p>
      </section>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
        <button className="button button-light" onClick={runDiagnostic} disabled={loading}>
          {loading ? <><Loader2 size={15} className="spinner" /> Vérification…</> : <><RefreshCw size={15} /> Relancer la vérification</>}
        </button>
      </div>

      {error && (
        <div className="account-checkout-info" style={{ borderColor: '#b91c1c' }}>
          <p><strong>Erreur pendant la vérification :</strong> {error}</p>
        </div>
      )}

      <div className="account-options" style={{ gridTemplateColumns: '1fr', maxWidth: '42rem', margin: '0 auto' }}>
        <div className="account-card">
          <span className="account-card-icon"><Wrench size={20} strokeWidth={1.5} /></span>
          <h2>Résumé technique</h2>
          <ul style={{ width: '100%', textAlign: 'left', display: 'grid', gap: '0.55rem' }}>
            {lines.map((line) => (
              <li key={line.label} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontSize: '0.92rem' }}>
                <span style={{ color: '#4b5563' }}>{line.label}</span>
                <span className={judgment(line.value, line.ok)} style={{ fontWeight: 600, textAlign: 'right', wordBreak: 'break-all' }}>
                  {line.value}
                </span>
              </li>
            ))}
            {lines.length === 0 && !loading && <li>Aucune donnée disponible.</li>}
          </ul>
        </div>

        <div className="account-card">
          <h2>Service workers enregistrés</h2>
          {workers.length === 0 && <p>Aucun service worker enregistré.</p>}
          <ul style={{ width: '100%', textAlign: 'left', display: 'grid', gap: '0.4rem', fontSize: '0.85rem', wordBreak: 'break-all' }}>
            {workers.map((worker) => <li key={worker}>{worker}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
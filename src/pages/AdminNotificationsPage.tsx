import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Heart, Loader2, Lock, Send, Users, Wrench } from 'lucide-react';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabaseConfig';

const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/notify-new-product`;

type LogEntry = {
  id: string;
  title: string;
  body: string;
  product_handle: string | null;
  is_test: boolean;
  sent_count: number;
  error_message: string | null;
  created_at: string;
};

class AdminError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

/** Appelle la fonction serveur ; le mot de passe est vérifié côté serveur, jamais dans le site. */
async function adminRequest(action: string, password: string, body?: unknown) {
  const response = await fetch(`${EDGE_FUNCTION_URL}?action=${action}`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'X-Admin-Password': password,
    },
    body: JSON.stringify(body ?? {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new AdminError(data.error || `Erreur ${response.status}`, response.status);
  return data;
}

export default function AdminNotificationsPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[] | null>(null);
  const [waitingAlerts, setWaitingAlerts] = useState<{ handle: string; count: number }[] | null>(null);
  const [testPath, setTestPath] = useState('');
  const [drops, setDrops] = useState<{ product_handle: string; release_at: string; released_at: string | null; release_error: string | null }[] | null>(null);
  const [autoRelease, setAutoRelease] = useState<boolean | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testTitle, setTestTitle] = useState('Une nouvelle création vient d’arriver ! ✨');
  const [testBody, setTestBody] = useState('Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique.');

  const loadData = async (pwd = password): Promise<boolean> => {
    try {
      const data = await adminRequest('stats', pwd);
      setSubscriberCount(data.subscriberCount ?? 0);
      setLogs((data.logs ?? []) as LogEntry[]);
      setWaitingAlerts(data.waitingAlerts ?? []);
      setDrops(data.drops ?? []);
      setAutoRelease(Boolean(data.autoRelease));
      setError(null);
      return true;
    } catch (cause) {
      if (cause instanceof AdminError && cause.status === 401) setError('Mot de passe incorrect.');
      else setError(cause instanceof Error ? cause.message : 'Impossible de charger les données. Vérifiez la connexion.');
      return false;
    }
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password || checking) return;
    setChecking(true);
    const ok = await loadData(password);
    setChecking(false);
    if (ok) setUnlocked(true);
  };

  const sendTest = async () => {
    setSendingTest(true);
    setTestResult(null);
    try {
      const path = testPath.trim().replace(/^https?:\/\/[^/]+/i, '');
      const data = await adminRequest('broadcast', password, { title: testTitle, text: testBody, path: path && !path.startsWith('/') ? `/${path}` : path });
      setTestResult(data.recipients ? `Notification envoyée à ${data.recipients} abonné(s).` : 'Notification envoyée à tes abonnés.');
      loadData();
    } catch (cause) {
      setTestResult(cause instanceof Error ? cause.message : 'Erreur inconnue.');
    } finally {
      setSendingTest(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="shop-page admin-notifications-page">
        <section className="shop-hero">
          <span className="eyebrow">Administration</span>
          <h1>Espace <em>réservé</em></h1>
          <p>Cet espace est protégé. Saisissez le mot de passe de l’atelier pour gérer les notifications.</p>
        </section>
        <form className="admin-login" onSubmit={handleLogin}>
          <Lock size={17} strokeWidth={1.5} />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button className="button button-light" type="submit" disabled={checking}>{checking ? <Loader2 size={15} className="spinner" /> : null} Déverrouiller</button>
          {error && <p className="shop-error">{error}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="shop-page admin-notifications-page">
      <section className="shop-hero">
        <span className="eyebrow">Administration</span>
        <h1>Notifications <em>poussées</em></h1>
        <p>Suivez vos abonnées, annoncez vos drops et voyez qui attend quel bijou.</p>
      </section>

      <div className="admin-stats">
        <div className="admin-stat">
          <Users size={17} strokeWidth={1.5} />
          <strong>{subscriberCount ?? '—'}</strong>
          <span>Abonnées actives</span>
        </div>
        <div className="admin-stat">
          <Bell size={17} strokeWidth={1.5} />
          <strong>{logs?.length ?? '—'}</strong>
          <span>Notifications envoyées</span>
        </div>
        <div className="admin-stat">
          <BellRing size={17} strokeWidth={1.5} />
          <strong>{waitingAlerts ? waitingAlerts.reduce((sum, item) => sum + item.count, 0) : '—'}</strong>
          <span>Alertes favoris en attente</span>
        </div>
      </div>

      <div className="admin-section">
        <h2>Envoyer une notification à toutes les abonnées</h2>
        <p className="admin-section-note">Pour annoncer un drop ou une nouveauté. Les clientes qui ont mis un bijou en favori sont, elles, prévenues automatiquement à sa sortie.</p>
        <input
          className="admin-input"
          value={testTitle}
          onChange={(event) => setTestTitle(event.target.value)}
          placeholder="Titre"
        />
        <textarea
          className="admin-input"
          value={testBody}
          onChange={(event) => setTestBody(event.target.value)}
          placeholder="Message"
          rows={2}
        />
        <input
          className="admin-input"
          value={testPath}
          onChange={(event) => setTestPath(event.target.value)}
          placeholder="Lien à ouvrir (facultatif), ex. /produits/collier-perle ou /boutique"
        />
        <button className="button button-light" onClick={sendTest} disabled={sendingTest}>
          {sendingTest ? <><Loader2 size={15} className="spinner" /> Envoi…</> : <><Send size={14} /> Envoyer à toutes les abonnées</>}
        </button>
        {testResult && <p className="admin-test-result">{testResult}</p>}
      </div>

      <div className="admin-section">
        <h2>Drops</h2>
        <p className="admin-section-note">
          Un bijou avec l’étiquette « drop », un stock à 0 et le statut Actif démarre un compte à rebours de 24 heures sur le site.
          {autoRelease
            ? ' À la fin, son stock passe tout seul à 1 et les clientes qui l’ont en favori sont prévenues.'
            : ' La mise en vente automatique n’est pas encore configurée : à la fin du compte à rebours, mets le stock à 1 dans Shopify.'}
        </p>
        {drops?.length === 0 && <p className="admin-section-note">Aucun drop programmé pour l’instant.</p>}
        <div className="admin-log">
          {drops?.map((item) => (
            <div className="admin-log-entry" key={item.product_handle}>
              <div>
                <strong>{item.product_handle}</strong>
                <small>
                  {item.released_at
                    ? `Sorti le ${new Date(item.released_at).toLocaleString('fr-FR')}`
                    : `Sortie prévue le ${new Date(item.release_at).toLocaleString('fr-FR')}`}
                </small>
              </div>
              {item.release_error && !item.released_at && <span className="admin-log-error">{item.release_error}</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="admin-section">
        <h2>Bijoux attendus</h2>
        <p className="admin-section-note">Bijoux pas encore disponibles mis en favori par des abonnées. Dès qu’un bijou est en stock dans Shopify, elles reçoivent une notification, sans rien faire de ton côté.</p>
        {waitingAlerts?.length === 0 && <p className="admin-section-note">Aucune alerte en attente pour l’instant.</p>}
        <div className="admin-log">
          {waitingAlerts?.map((item) => (
            <div className="admin-log-entry" key={item.handle}>
              <div>
                <strong><Heart size={13} /> {item.handle}</strong>
                <small>{item.count} cliente(s) attendent sa sortie</small>
              </div>
            </div>
          ))}
        </div>
        {error && <p className="shop-error">{error}</p>}
      </div>

      <div className="admin-section">
        <h2>Outil technique</h2>
        <p className="admin-section-note">Vérifie l’état réel des notifications sur le téléphone en cours d’utilisation.</p>
        <Link className="button button-light" to="/admin/diagnostic"><Wrench size={14} /> Ouvrir le diagnostic</Link>
      </div>

      <div className="admin-section">
        <h2>Historique des envois</h2>
        {logs?.length === 0 && <p className="admin-section-note">Aucune notification envoyée pour l’instant.</p>}
        <div className="admin-log">
          {logs?.map((log) => (
            <div className="admin-log-entry" key={log.id}>
              <div>
                <strong>{log.title}</strong>
                <small>{log.body}</small>
                <small>{new Date(log.created_at).toLocaleString('fr-FR')} — {log.error_message ? 'échec' : log.sent_count ? `${log.sent_count} destinataire(s)` : 'envoyée'} — {log.is_test ? 'Envoi manuel' : 'Alerte favoris'}</small>
              </div>
              {log.error_message && <span className="admin-log-error">{log.error_message}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

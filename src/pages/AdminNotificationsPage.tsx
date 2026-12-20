import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Loader2, Lock, Send, ShieldCheck, Unlock, Users, Wrench } from 'lucide-react';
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
  const [autoEnabled, setAutoEnabled] = useState<boolean | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testTitle, setTestTitle] = useState('Une nouvelle création vient d’arriver ! ✨');
  const [testBody, setTestBody] = useState('Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique.');

  const loadData = async (pwd = password): Promise<boolean> => {
    try {
      const data = await adminRequest('stats', pwd);
      setSubscriberCount(data.subscriberCount ?? 0);
      setLogs((data.logs ?? []) as LogEntry[]);
      setAutoEnabled(data.autoNewProduct ?? true);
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

  const toggleAuto = async () => {
    if (autoEnabled === null) return;
    const next = !autoEnabled;
    try {
      const data = await adminRequest('toggle', password, { enabled: next });
      setAutoEnabled(data.autoNewProduct ?? next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Le réglage n’a pas pu être enregistré.');
    }
  };

  const sendTest = async () => {
    setSendingTest(true);
    setTestResult(null);
    try {
      const data = await adminRequest('test', password, { title: testTitle, text: testBody });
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
        <p>Suivez vos abonnées, envoyez une notification de test et gérez l’envoi automatique.</p>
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
          <strong>{logs?.filter((log) => !log.is_test).length ?? '—'}</strong>
          <span>Envois automatiques</span>
        </div>
      </div>

      <div className="admin-section">
        <h2>Notification de test</h2>
        <p className="admin-section-note">Envoie une notification à toutes les abonnées actives. Utilisée avec parcimonie.</p>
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
        <button className="button button-light" onClick={sendTest} disabled={sendingTest}>
          {sendingTest ? <><Loader2 size={15} className="spinner" /> Envoi…</> : <><Send size={14} /> Envoyer la notification de test</>}
        </button>
        {testResult && <p className="admin-test-result">{testResult}</p>}
      </div>

      <div className="admin-section">
        <h2>Envoi automatique</h2>
        <p className="admin-section-note">Envoie une notification à chaque nouveau produit publié dans la boutique.</p>
        <button className="button button-light" onClick={toggleAuto} disabled={autoEnabled === null}>
          {autoEnabled ? <><Unlock size={14} /> Automatique activé — désactiver</> : <><ShieldCheck size={14} /> Automatique désactivé — activer</>}
        </button>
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
                <small>{new Date(log.created_at).toLocaleString('fr-FR')} — {log.error_message ? 'échec' : log.sent_count ? `${log.sent_count} destinataire(s)` : 'envoyée'} — {log.is_test ? 'Test' : 'Automatique'}</small>
              </div>
              {log.error_message && <span className="admin-log-error">{log.error_message}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

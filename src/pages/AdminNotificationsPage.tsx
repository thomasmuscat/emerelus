import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Loader2, Lock, Send, ShieldCheck, Unlock, Users, Wrench } from 'lucide-react';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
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

async function supabaseRequest(path: string, method: string, body?: unknown) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`Erreur ${response.status}`);
  const json = await response.json();
  return Array.isArray(json) ? json : [json];
}

export default function AdminNotificationsPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [subscriberCount, setSubscriberCount] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[] | null>(null);
  const [autoEnabled, setAutoEnabled] = useState<boolean | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testTitle, setTestTitle] = useState('Une nouvelle création vient d’arriver ! ✨');
  const [testBody, setTestBody] = useState('Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique.');

  const loadData = async () => {
    try {
      const [{ length: subCount }, logRows, settingsRows] = await Promise.all([
        supabaseRequest('push_subscribers?is_active=eq.true&select=push_token', 'GET'),
        supabaseRequest('push_notification_log?select=*&order=created_at.desc&limit=20', 'GET'),
        supabaseRequest('notification_settings?id=eq.1&select=auto_new_product', 'GET'),
      ]);
      setSubscriberCount(subCount);
      setLogs(logRows as LogEntry[]);
      setAutoEnabled(settingsRows[0]?.auto_new_product ?? true);
    } catch {
      setError('Impossible de charger les données. Vérifiez la connexion.');
    }
  };

  useEffect(() => {
    if (unlocked) loadData();
  }, [unlocked]);

  const handleLogin = (event: React.FormEvent) => {
    event.preventDefault();
    if (password === 'emerelys-admin') {
      setUnlocked(true);
      setError(null);
    } else {
      setError('Mot de passe incorrect.');
    }
  };

  const toggleAuto = async () => {
    if (autoEnabled === null) return;
    const next = !autoEnabled;
    setAutoEnabled(next);
    await supabaseRequest('notification_settings?id=eq.1', 'PATCH', { auto_new_product: next, updated_at: new Date().toISOString() });
  };

  const sendTest = async () => {
    setSendingTest(true);
    setTestResult(null);
    try {
      const response = await fetch(`${EDGE_FUNCTION_URL}?test=1`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: testTitle, text: testBody }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Erreur ${response.status}`);
      setTestResult(`Notification envoyée à ${data.recipients ?? 0} abonnée(s).`);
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
          <button className="button button-light" type="submit">Déverrouiller</button>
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
                <small>{new Date(log.created_at).toLocaleString('fr-FR')} — {log.sent_count} destinataire(s) — {log.is_test ? 'Test' : 'Automatique'}</small>
              </div>
              {log.error_message && <span className="admin-log-error">{log.error_message}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

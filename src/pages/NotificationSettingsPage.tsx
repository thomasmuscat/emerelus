import { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, Loader2, Smartphone } from 'lucide-react';
import { usePwaEnvironment } from '@/hooks/usePwaEnvironment';
import { useInstallPrompt } from '@/hooks/useInstallFlow';
import { initOneSignal, isPushSubscribed, requestPushSubscription, optOutOfPush, getCurrentPushToken } from '@/lib/onesignal';
import { useOnboardingStore } from '@/lib/onboardingStore';
import { PushModal } from '@/components/NotificationOnboarding';

export default function NotificationSettingsPage() {
  const environment = usePwaEnvironment();
  const { canPrompt, promptInstall } = useInstallPrompt();
  const { reset } = useOnboardingStore();
  const [modalView, setModalView] = useState<'closed' | 'ios' | 'android' | 'confirm' | 'success'>('closed');
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000));
    (async () => {
      try {
        await Promise.race([initOneSignal(), timeout]);
        if (cancelled) return;
        setSubscribed(await Promise.race([isPushSubscribed(), timeout.then(() => false)]));
      } catch {
        if (cancelled) return;
        setSubscribed(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleActivate = async () => {
    setBusy(true);
    const result = await requestPushSubscription();
    setBusy(false);
    if (result.ok) {
      setSubscribed(true);
      setModalView('success');
      reset();
    } else {
      setSubscribed(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    await optOutOfPush();
    setBusy(false);
    setSubscribed(false);
  };

  const isInstalled = environment.isStandalone;
  const installStepDone = isInstalled;

  return (
    <div className="shop-page account-page">
      <section className="shop-hero">
        <span className="eyebrow">Mes notifications</span>
        <h1>Les nouveautés, <em>en avant-première</em></h1>
        <p>Installez la boutique sur votre téléphone et recevez une notification à chaque nouvelle création publiée.</p>
      </section>

      <div className="account-options">
        <div className="account-card">
          <span className="account-card-icon"><Smartphone size={20} strokeWidth={1.5} /></span>
          <h2>La boutique sur votre téléphone</h2>
          <p>
            {isInstalled
              ? 'La boutique est bien installée sur votre téléphone. Vous pouvez la lancer comme une application depuis votre écran d’accueil.'
              : 'La boutique n’est pas encore installée. Sur iPhone, ajoutez-la depuis Safari via « Sur l’écran d’accueil ». Sur Android, utilisez le menu du navigateur.'}
          </p>
          {!isInstalled && canPrompt && (
            <button className="button button-light" onClick={() => promptInstall()}>Installer la boutique</button>
          )}
          {!isInstalled && !canPrompt && (
            <button className="button button-light" onClick={() => setModalView(environment.platform === 'ios' ? 'ios' : 'android')}>
              Comment installer
            </button>
          )}
          {isInstalled && <span className="notif-status notif-status-ok"><BellRing size={14} /> Installée</span>}
        </div>

        <div className="account-card account-card-highlight">
          <span className="account-card-icon"><Bell size={20} strokeWidth={1.5} /></span>
          <h2>Notifications des nouveautés</h2>
          <p>
            {subscribed === null && 'Vérification de votre abonnement…'}
            {subscribed === true && 'Vous serez avertie dès qu’une nouvelle création rejoint la boutique. Merci de votre fidélité.'}
            {subscribed === false && (isInstalled
              ? 'Vous n’avez pas encore activé les notifications. Elles vous préviennent à chaque nouvelle création, en avant-première.'
              : 'Installez d’abord la boutique sur votre écran d’accueil, puis activez les notifications depuis cet écran.') }
          </p>
          {subscribed === false && (
            <button
              className="button button-light"
              disabled={busy || !isInstalled}
              onClick={() => (isInstalled ? handleActivate() : setModalView(environment.platform === 'ios' ? 'ios' : 'android'))}
            >
              {busy ? <><Loader2 size={15} className="spinner" /> Activation…</> : 'Activer les notifications'}
            </button>
          )}
          {subscribed === true && (
            <button className="button button-light" disabled={busy} onClick={handleDeactivate}>
              {busy ? <><Loader2 size={15} className="spinner" /> Désactivation…</> : 'Désactiver les notifications'}
            </button>
          )}
          {subscribed === true && <span className="notif-status notif-status-ok"><BellRing size={14} /> Activées</span>}
          {subscribed === false && environment.permission === 'denied' && (
            <span className="notif-status notif-status-muted">Notifications refusées dans votre navigateur. Réactivez-les dans les réglages de votre téléphone.</span>
          )}
        </div>
      </div>

      <div className="account-checkout-info">
        <BellOff size={18} strokeWidth={1.5} />
        <p>
          <strong>Vos préférences, votre choix.</strong> Vous pouvez activer ou désactiver les notifications
          à tout moment depuis cet écran, sans créer de compte. Désactiver ne vous empêche pas de continuer
          à commander comme d’habitude.
        </p>
      </div>

      <PushModal
        view={modalView}
        onClose={() => setModalView('closed')}
        onIosSteps={() => setModalView('ios')}
        onAndroidSteps={() => setModalView('android')}
        canPrompt={canPrompt}
        promptInstall={promptInstall}
      />
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Bell, Check, Loader2, Plus, Share, Smartphone, X } from 'lucide-react';
import { useInstallFlow, useInstallPrompt } from '@/hooks/useInstallFlow';
import { initOneSignal, isPushSubscribed, requestPushSubscription } from '@/lib/onesignal';
import { useOnboardingStore } from '@/lib/onboardingStore';
import { setSubscriberActive } from '@/lib/subscribers';

const IOS_STEPS = [
  {
    icon: Smartphone,
    title: 'Ouvrez ce site dans Safari',
    text: 'Sur iPhone, l’installation se fait depuis Safari. Si vous utilisez un autre navigateur, ouvrez d’abord ce site dans Safari.',
  },
  {
    icon: Share,
    title: 'Touchez le bouton Partager',
    text: 'En bas de l’écran Safari, touchez l’icône carrée avec une flèche pointant vers le haut.',
  },
  {
    icon: Plus,
    title: 'Choisissez « Sur l’écran d’accueil »',
    text: 'Faites défiler le menu, puis touchez « Sur l’écran d’accueil ». Vous pouvez nommer la boutique comme vous voulez.',
  },
  {
    icon: Check,
    title: 'Confirmez avec « Ajouter »',
    text: 'L’icône Emerelys apparaît maintenant sur votre écran d’accueil, comme une véritable application.',
  },
  {
    icon: Smartphone,
    title: 'Ouvrez la boutique depuis l’icône',
    text: 'Quittez le navigateur, puis rouvrez la boutique avec la nouvelle icône Emerelys de votre écran d’accueil.',
  },
  {
    icon: Bell,
    title: 'Activez les notifications',
    text: 'Une fois la boutique ouverte depuis l’icône, la fenêtre d’activation des notifications vous accueillera.',
  },
];

const ANDROID_STEPS = [
  {
    icon: Smartphone,
    title: 'Ouvrez le menu du navigateur',
    text: 'Dans votre navigateur, touchez les trois points en haut à droite de l’écran.',
  },
  {
    icon: Plus,
    title: 'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil »',
    text: 'Selon votre navigateur, l’option s’appelle « Installer l’application », « Ajouter à l’écran d’accueil » ou « Ajouter au bureau ».',
  },
  {
    icon: Check,
    title: 'Confirmez l’installation',
    text: 'L’icône Emerelys apparaît sur votre écran d’accueil. Ouvrez ensuite la boutique depuis cette icône pour activer les notifications.',
  },
];

type ModalView = 'closed' | 'ios' | 'android' | 'confirm' | 'success';

export function PushModal({ view, onClose, onIosSteps, onAndroidSteps, canPrompt, promptInstall, onActivated }: {
  view: ModalView;
  onClose: () => void;
  onIosSteps: () => void;
  onAndroidSteps: () => void;
  canPrompt: boolean;
  promptInstall: () => Promise<boolean>;
  onActivated?: () => void;
}) {
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (view === 'closed') return null;

  const handleActivate = async () => {
    setActivating(true);
    setError(null);
    // window.OneSignal est disponible dès le chargement de la page (snippet officiel).
    // On n’attend pas de réseau ici pour rester dans la chaîne de geste iOS.
    if (!window.OneSignal) {
      setActivating(false);
      setError("Le service de notifications n’est pas encore chargé. Attendez quelques secondes, puis réessayez.");
      return;
    }
    const result = await requestPushSubscription();
    setActivating(false);
    if (result.ok) {
      onActivated?.();
      onClose();
      return;
    }
    if (result.reason === 'permission-denied') {
      setError('Les notifications ont été refusées sur votre téléphone. Pour les réactiver : réglages iPhone → Safari (ou Emerelys) → Notifications → Autoriser, puis revenez ici.');
    } else {
      const detail = result.detail ? ` (détail : ${result.detail})` : '';
      setError(`La connexion au service de notifications a échoué${detail}. Vérifiez votre connexion internet, puis réessayez dans un instant.`);
    }
  };

  return (
    <div className="push-modal-overlay" role="dialog" aria-modal="true">
      <div className="push-modal">
        <button className="push-modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button>

        {view === 'ios' && (
          <>
            <span className="push-modal-eyebrow">Sur iPhone</span>
            <h3>Ajoutez la boutique à votre écran d’accueil</h3>
            <ol className="push-modal-steps">
              {IOS_STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="push-modal-step-icon"><step.icon size={17} strokeWidth={1.5} /></span>
                  <span><strong>{index + 1}. {step.title}</strong><small>{step.text}</small></span>
                </li>
              ))}
            </ol>
            <p className="push-modal-note">Sur iPhone, les notifications fonctionnent uniquement depuis la boutique installée sur l’écran d’accueil. C’est une règle d’Apple que nous respectons.</p>
            <button className="button button-light push-modal-button" onClick={onClose}>J’ai installé la boutique</button>
          </>
        )}

        {view === 'android' && (
          <>
            <span className="push-modal-eyebrow">Sur Android</span>
            <h3>Installez la boutique en quelques secondes</h3>
            {canPrompt ? (
              <>
                <p className="push-modal-text">Votre navigateur peut installer la boutique directement, comme une application.</p>
                <button className="button button-light push-modal-button" onClick={() => promptInstall()}>Installer la boutique</button>
              </>
            ) : (
              <>
                <ol className="push-modal-steps">
                  {ANDROID_STEPS.map((step, index) => (
                    <li key={step.title}>
                      <span className="push-modal-step-icon"><step.icon size={17} strokeWidth={1.5} /></span>
                      <span><strong>{index + 1}. {step.title}</strong><small>{step.text}</small></span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            <button className="button button-light push-modal-button push-modal-button-secondary" onClick={onClose}>J’ai installé la boutique</button>
          </>
        )}

        {view === 'success' && (
          <div className="push-modal-success">
            <span className="push-modal-eyebrow">Notifications activées</span>
            <h3>C’est activé ! ✨</h3>
            <p className="push-modal-text">Vous serez désormais avertie dès qu’une nouvelle création rejoint la boutique.</p>
            <button className="button button-light push-modal-button" onClick={onClose}>Continuer ma visite</button>
          </div>
        )}

        {view === 'confirm' && (
          <>
            <span className="push-modal-eyebrow">Dernière étape</span>
            <h3>Recevoir les nouvelles créations</h3>
            <p className="push-modal-text">Votre téléphone va vous demander de confirmer. Acceptez pour recevoir une notification à chaque nouvelle création publiée sur la boutique.</p>
            {error && <p className="push-modal-error">{error}</p>}
            <button className="button button-light push-modal-button" onClick={handleActivate} disabled={activating}>
              {activating ? <><Loader2 size={15} className="spinner" /> Activation…</> : <>J’active les notifications</>}
            </button>
            <button className="push-modal-later" onClick={onClose}>Plus tard</button>
          </>
        )}
      </div>
    </div>
  );
}

function PushSuccessToast({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="push-success-toast">
      <span className="push-success-title">C’est activé ! ✨</span>
      <span>Vous serez désormais avertie dès qu’une nouvelle création rejoint la boutique.</span>
    </div>
  );
}

export function NotificationOnboarding() {
  const { environment, shouldShowBanner, dismiss } = useInstallFlow();
  const { canPrompt, promptInstall } = useInstallPrompt();
  const { reset } = useOnboardingStore();
  const [view, setView] = useState<ModalView>('closed');
  const [subscribed, setSubscribed] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [checked, setChecked] = useState(false);
  const [sessionHidden, setSessionHidden] = useState(false);
  const autoShown = useRef(false);
  const location = useLocation();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [popupVisible, setPopupVisible] = useState(true);
  const [popupClosed, setPopupClosed] = useState(false);

  // Page d'accueil : la bande est placée juste au-dessus des articles (emplacement « push-strip-slot »).
  // Tant que la bande n'est pas à l'écran, le petit pop-up flotte en bas ; dès qu'elle apparaît, le pop-up s'efface.
  useEffect(() => {
    const element = document.getElementById('push-strip-slot');
    setSlot(element);
    if (!element) {
      setPopupVisible(true);
      return;
    }
    const update = () => {
      const top = element.getBoundingClientRect().top;
      setPopupVisible(top > window.innerHeight - 70);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [location.pathname, checked]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Le chargement de OneSignal ne doit jamais bloquer l'affichage :
      // si le service tarde ou échoue, la fenêtre s'affiche quand même.
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000));
      try {
        const oneSignal = await Promise.race([initOneSignal(), timeout]);
        if (cancelled) return;
        const isSubscribed = await Promise.race([isPushSubscribed(), timeout.then(() => false)]);
        if (cancelled) return;
        setSubscribed(isSubscribed);
      } catch {
        if (cancelled) return;
        setSubscribed(false);
      }
      setChecked(true);
    })();
    return () => { cancelled = true; };
  }, []);

  // Dans la PWA installée, la fenêtre revient à chaque ouverture tant que les
  // notifications ne sont pas activées (l'oubli de 7 jours ne s'applique qu'au navigateur).
  useEffect(() => {
    if (!checked || subscribed || sessionHidden) return;
    if (environment.isStandalone) {
      const timer = setTimeout(() => setView('confirm'), 300);
      return () => clearTimeout(timer);
    }
    if (!shouldShowBanner || autoShown.current) return;
    autoShown.current = true;
    const timer = setTimeout(() => setView(environment.platform === 'ios' ? 'ios' : 'android'), 12000);
    return () => clearTimeout(timer);
  }, [checked, subscribed, sessionHidden, shouldShowBanner, environment.isStandalone, environment.platform]);

  useEffect(() => {
    if (!subscribed) return;
    setShowSuccess(true);
    reset();
    const timer = setTimeout(() => setShowSuccess(false), 5000);
    return () => clearTimeout(timer);
  }, [subscribed, reset]);

  const closeAndDismiss = () => {
    setView('closed');
    if (environment.isStandalone) {
      // Dans la PWA, on ne masque que pour cette session d'ouverture.
      setSessionHidden(true);
    } else {
      dismiss(7);
    }
  };

  if (subscribed) {
    return <PushSuccessToast show={showSuccess} />;
  }

  const showPush = checked && !subscribed && (shouldShowBanner || environment.isStandalone);
  const openFlow = () => setView(environment.isStandalone ? 'confirm' : environment.platform === 'ios' ? 'ios' : 'android');

  return (
    <>
      {showPush && !popupClosed && (
        <div className={popupVisible ? 'push-pop' : 'push-pop is-hidden'} aria-hidden={!popupVisible}>
          <span className="push-pop-icon"><Bell size={15} strokeWidth={1.6} /></span>
          <span className="push-pop-text">Soyez avertie de nos prochaines sorties ✨</span>
          <button className="push-pop-button" onClick={openFlow} tabIndex={popupVisible ? 0 : -1}>
            Être avertie
          </button>
          <button className="push-pop-close" onClick={() => setPopupClosed(true)} aria-label="Plus tard" tabIndex={popupVisible ? 0 : -1}>
            <X size={14} strokeWidth={1.6} />
          </button>
        </div>
      )}

      {showPush && slot && createPortal(
        <div className="push-strip">
          <span className="push-strip-icon"><Bell size={17} strokeWidth={1.5} /></span>
          <span className="push-strip-text">Soyez avertie de nos prochaines sorties ✨</span>
          <button className="push-strip-button" onClick={openFlow}>Être avertie</button>
        </div>,
        slot,
      )}

      <PushModal
        view={view}
        onClose={closeAndDismiss}
        onIosSteps={() => setView('ios')}
        onAndroidSteps={() => setView('android')}
        canPrompt={canPrompt}
        promptInstall={promptInstall}
        onActivated={() => setSubscribed(true)}
      />
    </>
  );
}
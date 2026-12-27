import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Bell, Check, Compass, Loader2, MoreHorizontal, Plus, Share, Smartphone, X } from 'lucide-react';
import LotusIcon from '@/components/LotusIcon';
import { useInstallFlow, useInstallPrompt } from '@/hooks/useInstallFlow';
import { initOneSignal, isPushSubscribed, requestPushSubscription } from '@/lib/onesignal';
import { useOnboardingStore } from '@/lib/onboardingStore';

const IOS_STEPS = [
  { icon: Share, title: 'Touchez le bouton Partager', hint: 'Dans Safari : le carré avec une flèche. S’il n’est pas visible, touchez d’abord les trois points.' },
  { icon: Plus, title: 'Choisissez « Sur l’écran d’accueil »', hint: '' },
  { icon: Smartphone, title: 'Ouvrez Emerelys depuis son icône', hint: 'Vous pourrez alors activer les notifications.' },
];

const ANDROID_STEPS = [
  { icon: Smartphone, title: 'Touchez les trois points du navigateur', hint: '' },
  { icon: Plus, title: 'Choisissez « Installer l’application »', hint: 'Ou « Ajouter à l’écran d’accueil ».' },
  { icon: Check, title: 'Ouvrez Emerelys depuis son icône', hint: 'Vous pourrez alors activer les notifications.' },
];

const APPLI_STEPS = [
  { icon: MoreHorizontal, title: 'Touchez les trois points en haut de l’écran', hint: '' },
  { icon: Compass, title: 'Choisissez « Ouvrir dans le navigateur »', hint: 'Safari sur iPhone, Chrome sur Android.' },
  { icon: Bell, title: 'Touchez de nouveau « Être avertie »', hint: 'Les étapes suivantes s’afficheront.' },
];

/** Instagram, Facebook, TikTok… ouvrent les liens dans leur propre navigateur, qui ne permet pas d'installer l'appli. */
const dansUneAppli = (): boolean => /Instagram|FBAN|FBAV|FB_IAB|Messenger|musical_ly|BytedanceWebview|TikTok|Snapchat|Pinterest|LinkedInApp/i.test(navigator.userAgent);

function Steps({ steps }: { steps: { icon: typeof Share; title: string; hint: string }[] }) {
  return (
    <ol className="push-steps">
      {steps.map((step, index) => (
        <li key={step.title}>
          <span className="push-step-num">{index + 1}</span>
          <span className="push-step-body">
            <strong>{step.title}</strong>
            {step.hint && <small>{step.hint}</small>}
          </span>
          <step.icon size={16} strokeWidth={1.4} className="push-step-icon" />
        </li>
      ))}
    </ol>
  );
}

type ModalView = 'closed' | 'appli' | 'ios' | 'android' | 'confirm' | 'success';

export function PushModal({ view, onClose, onIosSteps, onAndroidSteps, canPrompt, promptInstall, onActivated, attente = false }: {
  view: ModalView;
  onClose: () => void;
  onIosSteps: () => void;
  onAndroidSteps: () => void;
  canPrompt: boolean;
  promptInstall: () => Promise<boolean>;
  onActivated?: () => void;
  attente?: boolean;
}) {
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (view === 'closed') return null;
  const promesse = attente ? 'vous serez avertie dès l’ouverture de la boutique.' : 'vous serez avertie de mes prochaines sorties.';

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

        {view === 'appli' && (
          <>
            <span className="push-modal-eyebrow">Avant de commencer</span>
            <h3>Ouvrez cette page dans votre navigateur</h3>
            <p className="push-modal-text">Vous êtes dans une application qui ne permet pas d’activer les alertes. C’est rapide à changer.</p>
            <Steps steps={APPLI_STEPS} />
            <button className="button push-cta" onClick={onClose}>J’ai compris</button>
          </>
        )}

        {view === 'ios' && (
          <>
            <span className="push-modal-eyebrow">Sur iPhone</span>
            <h3>Gardez l’atelier sur votre écran d’accueil</h3>
            <p className="push-modal-text">Trois gestes dans Safari, et {promesse}</p>
            <Steps steps={IOS_STEPS} />
            <button className="button push-cta" onClick={onClose}>C’est fait</button>
          </>
        )}

        {view === 'android' && (
          <>
            <span className="push-modal-eyebrow">Sur Android</span>
            <h3>Gardez l’atelier sur votre écran d’accueil</h3>
            {canPrompt ? (
              <>
                <p className="push-modal-text">Votre navigateur peut installer la boutique en un geste, comme une application.</p>
                <button className="button push-cta" onClick={() => promptInstall()}>Installer la boutique</button>
                <button className="push-modal-later" onClick={onClose}>J’ai terminé</button>
              </>
            ) : (
              <>
                <p className="push-modal-text">Trois gestes, et {promesse}</p>
                <Steps steps={ANDROID_STEPS} />
                <button className="button push-cta" onClick={onClose}>C’est fait</button>
              </>
            )}
          </>
        )}

        {view === 'success' && (
          <div className="push-modal-success">
            <span className="push-modal-eyebrow">Notifications activées</span>
            <h3>C’est activé</h3>
            <p className="push-modal-text">Vous serez avertie dès qu’une nouvelle création rejoint la boutique.</p>
            <button className="button push-cta" onClick={onClose}>Continuer ma visite</button>
          </div>
        )}

        {view === 'confirm' && (
          <>
            <span className="push-modal-eyebrow">Dernière étape</span>
            <h3>{attente ? 'Être avertie de l’ouverture' : 'Recevoir mes prochaines sorties'}</h3>
            <p className="push-modal-text">Votre téléphone va vous demander de confirmer. Acceptez, et je vous préviens {attente ? 'dès que la boutique ouvre' : 'à chaque nouvelle création'}.</p>
            {error && <p className="push-modal-error">{error}</p>}
            <button className="button push-cta" onClick={handleActivate} disabled={activating}>
              {activating ? <><Loader2 size={15} className="spinner" /> Activation…</> : <>J’active les notifications</>}
            </button>
            <button className="push-modal-later" onClick={onClose}>Plus tard</button>
          </>
        )}
      </div>
    </div>
  );
}

function PushSuccessToast({ show, attente }: { show: boolean; attente: boolean }) {
  if (!show) return null;
  return (
    <div className="push-success-toast">
      <span className="push-success-title">C’est activé</span>
      <span>{attente ? 'Vous serez avertie dès l’ouverture du site, puis à chaque nouveau drop.' : 'Vous serez désormais avertie dès qu’une nouvelle création rejoint la boutique.'}</span>
    </div>
  );
}

export function NotificationOnboarding({ attente = false }: { attente?: boolean }) {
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
    // Une seule mesure par image affichée, pour ne pas ralentir le défilement
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = element.getBoundingClientRect().top;
      setPopupVisible(top > window.innerHeight - 70);
    };
    const update = () => {
      if (!frame) frame = requestAnimationFrame(measure);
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
      if (frame) cancelAnimationFrame(frame);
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
    // Page d'attente : la fenêtre ne s'ouvre qu'au clic, pour laisser voir l'image.
    if (attente || !shouldShowBanner || autoShown.current) return;
    autoShown.current = true;
    const timer = setTimeout(() => setView(environment.platform === 'ios' ? 'ios' : 'android'), 12000);
    return () => clearTimeout(timer);
  }, [checked, subscribed, sessionHidden, shouldShowBanner, environment.isStandalone, environment.platform, attente]);

  // Déjà abonnée : on ne montre rien. Le message de réussite n'apparaît qu'au moment de l'activation.
  useEffect(() => {
    if (subscribed) reset();
  }, [subscribed, reset]);

  useEffect(() => {
    if (!showSuccess) return;
    const timer = setTimeout(() => setShowSuccess(false), 5000);
    return () => clearTimeout(timer);
  }, [showSuccess]);

  const closeAndDismiss = () => {
    setView('closed');
    if (environment.isStandalone) {
      // Dans la PWA, on ne masque que pour cette session d'ouverture.
      setSessionHidden(true);
    } else {
      dismiss(7);
    }
  };

  // Bouton « Être avertie » de la page d'attente.
  useEffect(() => {
    const ouvrir = () => {
      if (subscribed) setShowSuccess(true);
      else if (environment.isStandalone || environment.platform === 'desktop') setView('confirm');
      else if (dansUneAppli()) setView('appli');
      else setView(environment.platform === 'ios' ? 'ios' : 'android');
    };
    window.addEventListener('emerelys:avertir', ouvrir);
    return () => window.removeEventListener('emerelys:avertir', ouvrir);
  }, [subscribed, environment.isStandalone, environment.platform]);

  if (subscribed) {
    return <PushSuccessToast show={showSuccess} attente={attente} />;
  }

  const showPush = checked && !subscribed && (shouldShowBanner || environment.isStandalone);
  const openFlow = () => setView(environment.isStandalone ? 'confirm' : dansUneAppli() ? 'appli' : environment.platform === 'ios' ? 'ios' : 'android');

  return (
    <>
      {showPush && !popupClosed && (
        <div className={popupVisible ? 'push-pop' : 'push-pop is-hidden'} aria-hidden={!popupVisible}>
          <span className="push-pop-icon"><LotusIcon size={22} strokeWidth={1.3} /></span>
          <span className="push-pop-text">Soyez avertie de mes prochaines sorties</span>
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
          <span className="push-strip-icon"><LotusIcon size={28} strokeWidth={1.2} /></span>
          <span className="push-strip-text">Soyez avertie de mes prochaines sorties</span>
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
        attente={attente}
        onActivated={() => { setSubscribed(true); setShowSuccess(true); }}
      />
    </>
  );
}
import { useCallback, useEffect, useState } from 'react';
import { useOnboardingStore } from '@/lib/onboardingStore';
import { usePwaEnvironment } from '@/hooks/usePwaEnvironment';

export type PushStep =
  | 'loading'
  | 'already-installed'
  | 'ios-instructions'
  | 'android-install-available'
  | 'android-manual'
  | 'desktop-manual'
  | 'ready-for-notifications'
  | 'done';

export function useInstallFlow() {
  const environment = usePwaEnvironment();
  const { dismissedAt, remindAfterDays, dismiss, reset } = useOnboardingStore();
  const [shouldShowBanner, setShouldShowBanner] = useState(false);

  useEffect(() => {
    if (!dismissedAt) {
      setShouldShowBanner(true);
      return;
    }
    const elapsed = Date.now() - dismissedAt;
    const delay = remindAfterDays * 24 * 60 * 60 * 1000;
    const remaining = Math.max(delay - elapsed, 0);
    const timer = setTimeout(() => setShouldShowBanner(true), remaining);
    return () => clearTimeout(timer);
  }, [dismissedAt, remindAfterDays]);

  const currentStep: PushStep = (() => {
    if (environment.platform === 'ios' && !environment.isStandalone) {
      return 'ios-instructions';
    }
    if (!environment.isStandalone && environment.canPromptInstall) {
      return 'android-install-available';
    }
    if (!environment.isStandalone) {
      return environment.platform === 'android' ? 'android-manual' : environment.platform === 'ios' ? 'ios-instructions' : 'desktop-manual';
    }
    return 'ready-for-notifications';
  })();

  return {
    environment,
    currentStep,
    shouldShowBanner,
    dismiss,
    reset,
  };
}

export function useInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!installPrompt) return false;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      return true;
    }
    return false;
  }, [installPrompt]);

  return { canPrompt: Boolean(installPrompt), promptInstall, isInstalled };
}

import { useEffect, useState } from 'react';
import { detectEnvironment, type PwaEnvironment } from '@/lib/pwa';

export function usePwaEnvironment(): PwaEnvironment {
  const [environment, setEnvironment] = useState<PwaEnvironment>(() => ({
    platform: 'desktop',
    browser: '',
    isStandalone: false,
    canPromptInstall: false,
    notificationsSupported: false,
    permission: 'unsupported',
  }));

  useEffect(() => {
    setEnvironment(detectEnvironment());
    const queries = ['(display-mode: standalone)', '(display-mode: fullscreen)', '(display-mode: minimal-ui)'];
    const listeners = queries.map((query) => {
      const media = window.matchMedia(query);
      const update = () => setEnvironment(detectEnvironment());
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    });
    const onFocus = () => setEnvironment(detectEnvironment());
    window.addEventListener('focus', onFocus);
    return () => {
      listeners.forEach((teardown) => teardown());
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  return environment;
}

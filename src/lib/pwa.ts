export type Platform = 'ios' | 'android' | 'desktop';

export type PwaEnvironment = {
  platform: Platform;
  browser: string;
  isStandalone: boolean;
  canPromptInstall: boolean;
  notificationsSupported: boolean;
  permission: NotificationPermission | 'unsupported';
};

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

function detectBrowser(ua: string): string {
  if (/FxiOS/i.test(ua)) return 'Firefox';
  if (/EdgiOS|Edg\//i.test(ua)) return 'Edge';
  if (/CriOS/i.test(ua)) return 'Chrome';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/Chrome/i.test(ua)) return 'Chrome';
  if (/Firefox/i.test(ua)) return 'Firefox';
  if (/Safari/i.test(ua)) return 'Safari';
  return 'Votre navigateur';
}

export function detectEnvironment(): PwaEnvironment {
  const ua = navigator.userAgent;
  const platform = detectPlatform();
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (navigator as any).standalone === true;

  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const permission = notificationsSupported ? Notification.permission : 'unsupported';

  // On iOS, web push is only available inside an installed PWA (iOS >= 16.4).
  const iosPushBlocked = platform === 'ios' && !isStandalone;
  const canPromptInstall = !isStandalone && !iosPushBlocked && 'serviceWorker' in navigator;

  return {
    platform,
    browser: detectBrowser(ua),
    isStandalone,
    canPromptInstall,
    notificationsSupported,
    permission,
  };
}

export function isIosPwaCapable(): boolean {
  const version = navigator.userAgent.match(/OS (\d+)_/);
  return detectPlatform() === 'ios' && Boolean(version && Number(version[1]) >= 16);
}

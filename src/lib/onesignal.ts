import { detectEnvironment } from '@/lib/pwa';
import { upsertSubscriber } from '@/lib/subscribers';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabaseConfig';

declare global {
  interface Window {
    OneSignalDeferred?: ((OneSignal: any) => void)[];
    OneSignal?: any;
  }
}

let cachedAppId: string | null = null;
let initPromise: Promise<any> | null = null;

async function fetchAppId(): Promise<string | null> {
  if (cachedAppId) return cachedAppId;
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return null;
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/notify-new-product`, {
      headers: { Authorization: `Bearer ${supabaseKey}` },
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (typeof data?.appId === 'string' && data.appId) {
      cachedAppId = data.appId;
      return cachedAppId;
    }
    return null;
  } catch {
    return null;
  }
}

function loadSdk(): Promise<void> {
  return new Promise((resolve) => {
    // Si window.OneSignal est déjà défini, le SDK est prêt immédiatement.
    if (window.OneSignal) {
      resolve();
      return;
    }
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(() => resolve());
    if (!document.querySelector('script[src*="onesignal"]')) {
      const script = document.createElement('script');
      script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
      script.defer = true;
      document.head.appendChild(script);
    }
  });
}

export async function initOneSignal(): Promise<any> {
  if (initPromise) return initPromise;

  // On attend simplement que OneSignal ait fini son démarrage (lancé dans index.html).
  // Plus aucune dépendance à Supabase pour savoir si OneSignal est prêt.
  initPromise = new Promise((resolve) => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push((OneSignal: any) => resolve(OneSignal));
  });

  return initPromise;
}

export async function isPushSubscribed(): Promise<boolean> {
  if (!window.OneSignal) return false;
  try {
    const optedIn = await window.OneSignal.User.PushSubscription.optedIn;
    if (!optedIn) return false;
    const subscriptionId = await window.OneSignal.User.PushSubscription.id;
    return Boolean(subscriptionId);
  } catch {
    return false;
  }
}

export async function getCurrentPushToken(): Promise<string | null> {
  if (!window.OneSignal) return null;
  try {
    return (await window.OneSignal.User.PushSubscription.id) || null;
  } catch {
    return null;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

export type ActivationResult = {
  ok: boolean;
  reason: 'permission-denied' | 'service-unavailable' | 'service-error' | null;
  detail?: string;
};

export async function requestPushSubscription(): Promise<ActivationResult> {
  if (!('Notification' in window)) {
    return { ok: false, reason: 'service-unavailable', detail: 'Notifications non prises en charge par ce navigateur' };
  }

  // Sur iOS, le SDK OneSignal doit appeler Notification.requestPermission()
  // lui-même via optIn() — c'est la seule façon de rester dans la chaîne de
  // geste utilisateur. Ne pas appeler requestPermission() manuellement avant.
  const oneSignal = window.OneSignal ?? null;
  if (!oneSignal) {
    return { ok: false, reason: 'service-unavailable', detail: 'SDK non chargé' };
  }

  // Si OneSignal a refusé de démarrer (ex. adresse du site différente de celle
  // enregistrée chez OneSignal), on le dit tout de suite au lieu de tourner à l'infini.
  const initError = (window as unknown as { __oneSignalInitError?: string }).__oneSignalInitError;
  if (initError) {
    return { ok: false, reason: 'service-error', detail: initError };
  }

  try {
    // 1) Demande d'autorisation iPhone : c'est le PREMIER appel après le clic,
    //    pour rester dans le « geste utilisateur » exigé par Apple.
    if (Notification.permission !== 'granted') {
      await withTimeout(Promise.resolve(oneSignal.Notifications.requestPermission()), 60000);
    }
    // 2) Inscription chez OneSignal (création de l'abonnement).
    await withTimeout(Promise.resolve(oneSignal.User.PushSubscription.optIn()), 30000);
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    return { ok: false, reason: 'service-error', detail };
  }

  // Vérifier l'état réel de la permission après optIn().
  const permission = 'Notification' in window ? Notification.permission : 'default';
  if (permission === 'denied') {
    return { ok: false, reason: 'permission-denied' };
  }

  // Ajouter un tag pour identifier les abonnées du site.
  try {
    await oneSignal.User.addTag('source', 'site');
  } catch {
    // non bloquant
  }

  // Synchroniser le token vers Supabase (non-bloquant : sur iOS le token peut
  // arriver quelques secondes après l'inscription).
  getCurrentPushToken().then(async (token) => {
    if (!token) return;
    const environment = detectEnvironment();
    await withTimeout(upsertSubscriber({
      pushToken: token,
      oneSignalUserId: oneSignal.User?.onesignalId ?? null,
      platform: environment.platform,
      browser: environment.browser,
      locale: navigator.language,
      isActive: true,
    }), 15000).catch(() => undefined);
    // Les favoris déjà enregistrés deviennent des alertes « sortie du bijou ».
    const { syncFavoriteAlerts } = await import('@/lib/favoriteAlerts');
    await syncFavoriteAlerts().catch(() => undefined);
  }).catch(() => undefined);

  return { ok: true, reason: null };
}

export async function optOutOfPush(): Promise<void> {
  const token = await getCurrentPushToken();
  if (token) {
    try {
      await upsertSubscriber({
        pushToken: token,
        platform: detectEnvironment().platform,
        browser: detectEnvironment().browser,
        locale: navigator.language,
        isActive: false,
      });
    } catch {
      // best effort
    }
  }
  await window.OneSignal?.User?.PushSubscription?.optOut?.();
}

export async function isOneSignalConfigured(): Promise<boolean> {
  return Boolean(await fetchAppId());
}
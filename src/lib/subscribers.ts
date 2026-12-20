const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export type SubscriberPayload = {
  pushToken: string;
  oneSignalUserId?: string | null;
  platform: string;
  browser: string;
  locale: string;
  isActive: boolean;
};

/**
 * Enregistre ou met à jour l'abonnement de cet appareil.
 * Passe par une fonction de la base : le site n'a plus accès directement à la liste des abonnés.
 */
export async function upsertSubscriber(payload: SubscriberPayload): Promise<void> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/upsert_push_subscriber`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_push_token: payload.pushToken,
      p_onesignal_user_id: payload.oneSignalUserId ?? null,
      p_platform: payload.platform,
      p_browser: payload.browser,
      p_locale: payload.locale,
      p_is_active: payload.isActive,
    }),
  });
  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status})`);
  }
}

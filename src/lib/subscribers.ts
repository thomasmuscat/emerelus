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

async function supabaseRequest(path: string, method: string, body?: unknown): Promise<any> {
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
  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status})`);
  }
  const json = await response.json();
  return Array.isArray(json) ? json[0] : json;
}

export async function upsertSubscriber(payload: SubscriberPayload) {
  const existing = await supabaseRequest(
    `push_subscribers?push_token=eq.${encodeURIComponent(payload.pushToken)}&select=id`,
    'GET'
  );
  if (existing?.id) {
    return supabaseRequest(
      `push_subscribers?push_token=eq.${encodeURIComponent(payload.pushToken)}`,
      'PATCH',
      {
        onesignal_user_id: payload.oneSignalUserId ?? null,
        platform: payload.platform,
        browser: payload.browser,
        locale: payload.locale,
        is_active: payload.isActive,
        updated_at: new Date().toISOString(),
      }
    );
  }
  return supabaseRequest('push_subscribers', 'POST', {
    push_token: payload.pushToken,
    onesignal_user_id: payload.oneSignalUserId ?? null,
    platform: payload.platform,
    browser: payload.browser,
    locale: payload.locale,
    is_active: payload.isActive,
  });
}

export async function getSubscriberByToken(pushToken: string) {
  return supabaseRequest(
    `push_subscribers?push_token=eq.${encodeURIComponent(pushToken)}&select=*`,
    'GET'
  );
}

export async function setSubscriberActive(pushToken: string, isActive: boolean) {
  return supabaseRequest(`push_subscribers?push_token=eq.${encodeURIComponent(pushToken)}`, 'PATCH', {
    is_active: isActive,
    updated_at: new Date().toISOString(),
  });
}

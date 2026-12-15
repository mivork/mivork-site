const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface SiteverifyResponse {
  success: boolean;
  hostname?: string;
  'error-codes'?: string[];
}

/** Turnstile のトークンが本物か、Cloudflare に問い合わせて確かめる */
export const verifyTurnstile = async (secret: string, token: string, ip: string | null, expectedHost: string): Promise<boolean> => {
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  form.append('idempotency_key', crypto.randomUUID());

  const response = await fetch(VERIFY_URL, { method: 'POST', body: form });
  if (!response.ok) {
    console.error('Turnstile siteverify HTTP error', response.status);
    return false;
  }
  const result = (await response.json()) as SiteverifyResponse;
  // 別のサイトで取ったトークンを使い回されないよう、ホスト名も確かめる
  const ok = result.success && (!result.hostname || result.hostname === expectedHost);
  if (!ok) {
    console.error('Turnstile verification failed', {
      success: result.success,
      hostname: result.hostname ?? null,
      expectedHost,
      errorCodes: result['error-codes'] ?? [],
    });
  }
  return ok;
};

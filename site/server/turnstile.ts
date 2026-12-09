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
  if (!response.ok) return false;
  const result = (await response.json()) as SiteverifyResponse;
  // 別のサイトで取ったトークンを使い回されないよう、ホスト名も確かめる
  return result.success && (!result.hostname || result.hostname === expectedHost);
};

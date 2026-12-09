/**
 * POST /api/line-webhook
 * LINE からの通知（承認ボタンや修正指示のメッセージ）を受け取る。
 * GAS ではリクエストヘッダーを読めず LINE の署名を確かめられないため、ここで確かめてから GAS へ渡す。
 */
import { callGas } from '../../server/gas.ts';
import { readLimitedText } from '../../server/http.ts';
import type { Env } from '../../server/types.ts';

const MAX_BODY_BYTES = 256 * 1024;

const toBase64 = (buffer: ArrayBuffer): string => {
  let binary = '';
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary);
};

/** 文字列を一定時間で比べる（比べる時間の差から署名を推測されないように） */
const timingSafeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

/** LINE の署名（チャネルシークレットで作った HMAC-SHA256 の Base64）を確かめる */
const verifySignature = async (secret: string, body: string, signature: string): Promise<boolean> => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return timingSafeEqual(toBase64(mac), signature);
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const signature = request.headers.get('x-line-signature');
  const body = await readLimitedText(request, MAX_BODY_BYTES);
  if (!signature || body === null || !(await verifySignature(env.LINE_CHANNEL_SECRET, body, signature))) {
    return new Response('invalid signature', { status: 401 });
  }

  let events: unknown;
  try {
    events = (JSON.parse(body) as { events?: unknown }).events ?? [];
  } catch {
    return new Response('invalid json', { status: 400 });
  }

  // LINE にはすぐ 200 を返し（遅いと再送されるため）、GAS への受け渡しは返事のあとで行う
  if (Array.isArray(events) && events.length > 0) {
    context.waitUntil(
      callGas(env, 'line', { events }).then((result) => {
        if (!result.ok) console.error('GAS line failed', result.error);
      }),
    );
  }
  return new Response('ok', { status: 200 });
};

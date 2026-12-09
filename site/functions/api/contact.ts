/**
 * POST /api/contact
 * お問い合わせを受け取り、Turnstile で確かめてから Google Apps Script へ渡す。
 * 1. GAS の "inquiry"（記録と自動返信。すぐ終わる）を待って、受付番号を返す
 * 2. 返事をしたあとで GAS の "process"（翻訳、AIの下書き、LINEとメールの通知。時間がかかる）を呼ぶ
 */
import { callGas } from '../../server/gas.ts';
import { json, readLimitedText } from '../../server/http.ts';
import { verifyTurnstile } from '../../server/turnstile.ts';
import type { Env } from '../../server/types.ts';
import { validateInquiry } from '../../server/validate.ts';

const MAX_BODY_BYTES = 32 * 1024;

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // 別のサイトからの送信を断る
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return json({ ok: false, error: 'origin' }, 403);
  if (!request.headers.get('Content-Type')?.includes('application/json')) return json({ ok: false, error: 'content_type' }, 415);

  const raw = await readLimitedText(request, MAX_BODY_BYTES);
  if (raw === null) return json({ ok: false, error: 'too_large' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const result = validateInquiry(body);
  if (!result.ok) return json({ ok: false, error: result.error }, 400);

  const human = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, result.turnstileToken, request.headers.get('CF-Connecting-IP'), url.hostname);
  if (!human) return json({ ok: false, error: 'turnstile' }, 400);
  // ロボットには成功したように見せ、記録もしない
  if (result.isBot) return json({ ok: true });

  const saved = await callGas(env, 'inquiry', { ...result.inquiry });
  if (!saved.ok || !saved.id) {
    console.error('GAS inquiry failed', saved.error);
    return json({ ok: false, error: 'server' }, 502);
  }

  // 時間のかかる処理は、返事をしたあとに続ける。途中で止まっても GAS の定期実行がやり直す
  context.waitUntil(
    callGas(env, 'process', { id: saved.id }).then((processed) => {
      if (!processed.ok) console.error('GAS process failed', processed.error);
    }),
  );
  return json({ ok: true, id: saved.id });
};

// POST 以外は受け付けない
export const onRequest: PagesFunction<Env> = async () => json({ ok: false, error: 'method' }, 405);

import type { Env } from './types.ts';

export interface GasResult {
  ok: boolean;
  id?: string;
  error?: string;
}

const isGasResult = (value: unknown): value is GasResult =>
  typeof value === 'object' && value !== null && typeof (value as { ok?: unknown }).ok === 'boolean';

/**
 * GAS のウェブアプリへ送る。GAS はリクエストヘッダーを読めないため、合言葉は本文に入れる。
 * GAS は一度 302 で別のURLへ転送してから結果を返すので、転送をたどる。
 */
export const callGas = async (env: Env, type: string, payload: Record<string, unknown>): Promise<GasResult> => {
  const response = await fetch(env.GAS_WEBAPP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, secret: env.GAS_SHARED_SECRET, payload }),
    redirect: 'follow',
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok || !isGasResult(data)) return { ok: false, error: `gas_http_${response.status}` };
  return data;
};

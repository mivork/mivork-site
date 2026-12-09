/** お問い合わせの入力を確かめる。ブラウザ側の確認は回避できるため、ここで必ず確かめ直す */

export const LANGS = ['ja', 'en', 'ko'] as const;
export type Lang = (typeof LANGS)[number];

/** フォームの「ご相談の種類」の値（src/content/*.json の services.items[].id と other） */
export const CATEGORIES = [
  'infrastructure', 'iac', 'web', 'documents', 'ai', 'translation', 'data',
  'visual', 'media', 'education', 'automation', 'support', 'products', 'presentation', 'other',
] as const;

const LIMITS = { name: 100, email: 254, company: 100, message: 5000 } as const;
const EMAIL_PATTERN = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
// 制御文字（改行とタブは除く）はメールの見出しの書き換えなどに悪用されうるので取り除く
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export interface Inquiry {
  name: string;
  email: string;
  company: string;
  category: (typeof CATEGORIES)[number];
  message: string;
  lang: Lang;
}

export type ValidationResult =
  | { ok: true; inquiry: Inquiry; turnstileToken: string; isBot: boolean }
  | { ok: false; error: string };

const text = (value: unknown): string => (typeof value === 'string' ? value.replace(CONTROL_CHARS, '').trim() : '');
const oneLine = (value: unknown): string => text(value).replace(/[\r\n\t]+/g, ' ');
const length = (value: string): number => [...value].length;

const isCategory = (value: string): value is Inquiry['category'] => (CATEGORIES as readonly string[]).includes(value);
const isLang = (value: string): value is Lang => (LANGS as readonly string[]).includes(value);

export const validateInquiry = (body: unknown): ValidationResult => {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'invalid_body' };
  const raw = body as Record<string, unknown>;
  const name = oneLine(raw.name);
  const email = oneLine(raw.email).toLowerCase();
  const company = oneLine(raw.company);
  const category = oneLine(raw.category);
  const message = text(raw.message);
  const lang = oneLine(raw.lang);
  const turnstileToken = oneLine(raw.turnstileToken);

  if (!name || length(name) > LIMITS.name) return { ok: false, error: 'name' };
  if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.email) return { ok: false, error: 'email' };
  if (length(company) > LIMITS.company) return { ok: false, error: 'company' };
  if (!isCategory(category)) return { ok: false, error: 'category' };
  if (!message || length(message) > LIMITS.message) return { ok: false, error: 'message' };
  if (raw.consent !== true) return { ok: false, error: 'consent' };
  if (!isLang(lang)) return { ok: false, error: 'lang' };
  if (!turnstileToken) return { ok: false, error: 'turnstile' };

  return {
    ok: true,
    inquiry: { name, email, company, category, message, lang },
    turnstileToken,
    // 人には見えない欄に何か入っていたら、ロボットによる送信とみなす
    isBot: oneLine(raw.website) !== '',
  };
};

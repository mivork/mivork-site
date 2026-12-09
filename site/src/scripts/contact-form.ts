import { mountTurnstile } from './turnstile.ts';

/**
 * お問い合わせフォーム。入力を確かめ、/api/contact（Cloudflare Pages Functions）へ送る。
 * エラーの出し方は GOV.UK Design System の「エラーの一覧」と「各欄のエラー」に合わせる。
 */

const MESSAGE_MAX = 5000;
// 一般的なメールアドレスの形だけを確かめる（厳密な判定はサーバー側でも行う）
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldName = 'name' | 'email' | 'category' | 'message' | 'consent' | 'turnstile';
type ErrorKey = 'name' | 'email' | 'category' | 'message' | 'messageLong' | 'consent' | 'turnstile' | 'network' | 'server';

interface FieldError {
  /** null のときは特定の欄ではなく、送信全体のエラー */
  field: FieldName | null;
  key: ErrorKey;
}

interface ContactResponse {
  ok: boolean;
  id?: string;
  error?: string;
}

const isContactResponse = (value: unknown): value is ContactResponse =>
  typeof value === 'object' && value !== null && typeof (value as { ok?: unknown }).ok === 'boolean';

const FIELD_IDS: Record<FieldName, string> = {
  name: 'contact-name',
  email: 'contact-email',
  category: 'contact-category',
  message: 'contact-message',
  consent: 'contact-consent',
  turnstile: 'contact-turnstile-error',
};

export const initContactForm = (): void => {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const summary = document.querySelector<HTMLElement>('[data-error-summary]');
  const summaryList = document.querySelector<HTMLElement>('[data-error-list]');
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]');
  const status = form.querySelector<HTMLElement>('[data-status]');
  const success = document.querySelector<HTMLElement>('[data-success]');
  const counter = form.querySelector<HTMLElement>('[data-counter]');
  const message = form.querySelector<HTMLTextAreaElement>('#contact-message');
  const turnstileContainer = form.querySelector<HTMLElement>('[data-turnstile]');
  const lang = form.dataset.lang ?? 'ja';
  const turnstile = turnstileContainer ? mountTurnstile(turnstileContainer, lang) : null;

  // data-error-message-long のような属性から、表示する文言を取り出す
  const text = (key: ErrorKey): string => form.getAttribute(`data-error-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`) ?? '';
  const value = (name: string): string => {
    const el = form.elements.namedItem(name);
    return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement ? el.value.trim() : '';
  };
  const checked = (name: string): boolean => {
    const el = form.elements.namedItem(name);
    return el instanceof HTMLInputElement && el.checked;
  };

  // 文字数の表示
  const updateCounter = (): void => {
    if (!counter || !message) return;
    const length = [...message.value].length;
    counter.textContent = `${length.toLocaleString('en-US')} / ${MESSAGE_MAX.toLocaleString('en-US')}`;
    counter.classList.toggle('is-over', length > MESSAGE_MAX);
  };
  message?.addEventListener('input', updateCounter);

  const clearErrors = (): void => {
    for (const el of form.querySelectorAll<HTMLElement>('.form-field__error')) {
      el.hidden = true;
      el.textContent = '';
    }
    for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
    if (summary && summaryList) {
      summary.hidden = true;
      summaryList.replaceChildren();
    }
  };

  const validate = (): FieldError[] => {
    const errors: FieldError[] = [];
    if (!value('name')) errors.push({ field: 'name', key: 'name' });
    if (!EMAIL_PATTERN.test(value('email'))) errors.push({ field: 'email', key: 'email' });
    if (!value('category')) errors.push({ field: 'category', key: 'category' });
    const messageLength = [...value('message')].length;
    if (messageLength === 0) errors.push({ field: 'message', key: 'message' });
    else if (messageLength > MESSAGE_MAX) errors.push({ field: 'message', key: 'messageLong' });
    if (!checked('consent')) errors.push({ field: 'consent', key: 'consent' });
    return errors;
  };

  const showErrors = (errors: FieldError[]): void => {
    if (!summary || !summaryList) return;
    for (const { field, key } of errors) {
      const item = document.createElement('li');
      if (field === null) {
        item.textContent = text(key);
        summaryList.append(item);
        continue;
      }
      const errorEl = document.getElementById(field === 'turnstile' ? FIELD_IDS.turnstile : `${FIELD_IDS[field]}-error`);
      if (errorEl) {
        errorEl.textContent = text(key);
        errorEl.hidden = false;
      }
      document.getElementById(FIELD_IDS[field])?.setAttribute('aria-invalid', 'true');
      const link = document.createElement('a');
      link.href = `#${field === 'turnstile' ? FIELD_IDS.turnstile : FIELD_IDS[field]}`;
      link.textContent = text(key);
      link.addEventListener('click', (event) => {
        event.preventDefault();
        document.getElementById(FIELD_IDS[field])?.focus();
      });
      item.append(link);
      summaryList.append(item);
    }
    summary.hidden = false;
    summary.focus();
  };

  const setSending = (sending: boolean): void => {
    if (submit) submit.disabled = sending;
    if (status) status.textContent = sending ? (form.dataset.sending ?? '') : '';
    form.setAttribute('aria-busy', String(sending));
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    const errors = validate();
    const token = turnstile?.getToken() ?? '';
    if (errors.length === 0 && !token) errors.push({ field: 'turnstile', key: 'turnstile' });
    if (errors.length > 0) {
      showErrors(errors);
      return;
    }

    setSending(true);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: value('name'),
          email: value('email'),
          company: value('company'),
          category: value('category'),
          message: value('message'),
          consent: checked('consent'),
          website: value('website'),
          lang,
          turnstileToken: token,
        }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok || !isContactResponse(data) || !data.ok) {
        const code = isContactResponse(data) ? data.error : undefined;
        showErrors([code === 'turnstile' ? { field: 'turnstile', key: 'turnstile' } : { field: null, key: 'server' }]);
        turnstile?.reset();
        return;
      }
      // 送信できたらフォームを隠し、完了の案内へフォーカスを移す
      form.hidden = true;
      if (success) {
        const idWrap = success.querySelector<HTMLElement>('[data-success-id-wrap]');
        const idEl = success.querySelector<HTMLElement>('[data-success-id]');
        if (data.id && idWrap && idEl) {
          idEl.textContent = data.id;
          idWrap.hidden = false;
        }
        success.hidden = false;
        success.focus();
      }
    } catch {
      showErrors([{ field: null, key: 'network' }]);
      turnstile?.reset();
    } finally {
      setSending(false);
    }
  });
};

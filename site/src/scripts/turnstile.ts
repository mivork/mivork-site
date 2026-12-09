/**
 * Cloudflare Turnstile（ロボットによる送信を防ぐ確認）の読み込み。
 * 画面の表示を遅くしないよう、お問い合わせ欄に近づいたときに読み込む。
 */

interface TurnstileRenderOptions {
  sitekey: string;
  language: string;
  theme: 'auto' | 'light' | 'dark';
  size: 'normal' | 'flexible' | 'compact';
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const PLACEHOLDER_KEY = 'YOUR_TURNSTILE_SITE_KEY';

let loading: Promise<TurnstileApi> | null = null;

const loadScript = (): Promise<TurnstileApi> => {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.addEventListener('load', () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing'))));
    script.addEventListener('error', () => reject(new Error('turnstile load failed')));
    document.head.append(script);
  });
  return loading;
};

export interface TurnstileHandle {
  getToken: () => string;
  reset: () => void;
}

export const mountTurnstile = (container: HTMLElement, lang: string): TurnstileHandle => {
  let token = '';
  let widgetId: string | null = null;
  const sitekey = container.dataset.sitekey ?? '';
  const handle: TurnstileHandle = {
    getToken: () => token,
    reset: () => {
      token = '';
      if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
    },
  };
  // サイトキーを設定する前（手順書の作業前）は読み込まない
  if (!sitekey || sitekey === PLACEHOLDER_KEY) {
    console.warn('Turnstile のサイトキーが未設定です。site.config.json を設定してください。');
    return handle;
  }

  const render = async (): Promise<void> => {
    try {
      const api = await loadScript();
      widgetId = api.render(container, {
        sitekey,
        language: lang,
        theme: 'auto',
        size: 'flexible',
        callback: (value) => {
          token = value;
        },
        'expired-callback': () => {
          token = '';
        },
        'error-callback': () => {
          token = '';
        },
      });
    } catch (error) {
      console.error(error);
    }
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void render();
        }
      },
      { rootMargin: '800px 0px' },
    );
    observer.observe(container);
  } else {
    void render();
  }
  return handle;
};

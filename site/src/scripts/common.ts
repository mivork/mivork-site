/** すべてのページで使う処理（メニュー開閉と、選んだ言語の記憶） */

const LANG_STORAGE_KEY = 'mivork-lang';
const SUPPORTED_LANGS = ['ja', 'en', 'ko'] as const;
type SupportedLang = (typeof SUPPORTED_LANGS)[number];

const isSupportedLang = (value: unknown): value is SupportedLang =>
  typeof value === 'string' && (SUPPORTED_LANGS as readonly string[]).includes(value);

/** JS が動いていることを CSS に伝える */
export const markJsEnabled = (): void => {
  document.documentElement.classList.replace('no-js', 'js');
};

/** WAI-ARIA APG の Disclosure パターンでメニューを開閉する */
export const initMenu = (): void => {
  const button = document.querySelector<HTMLButtonElement>('[data-menu-button]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const label = document.querySelector<HTMLElement>('[data-menu-label]');
  if (!button || !menu || !label) return;

  const setOpen = (open: boolean): void => {
    button.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    label.textContent = (open ? button.dataset.labelClose : button.dataset.labelOpen) ?? '';
  };

  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  // メニュー内のリンクを選んだら閉じる（同じページ内の移動でメニューが残らないように）
  menu.addEventListener('click', (event) => {
    if (event.target instanceof HTMLAnchorElement) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
    setOpen(false);
    button.focus();
  });
};

/** 言語を切り替えたら記憶し、次に来たときの案内に使う */
export const initLanguageMemory = (): void => {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang]')) {
    link.addEventListener('click', () => {
      const lang = link.dataset.lang;
      if (!isSupportedLang(lang)) return;
      try {
        localStorage.setItem(LANG_STORAGE_KEY, lang);
      } catch {
        // プライベートモードなどで保存できなくても、移動はそのまま行う
      }
    });
  }
};

/**
 * 初めて来た人の言語が今のページと違うとき、記憶した言語のページへ移す。
 * ブラウザの言語だけで勝手に移すと、意図して日本語版を開いた人を困らせるため、
 * 移動するのは「自分で言語を選んだことがある」場合だけにする。
 */
export const redirectToRememberedLanguage = (): void => {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return;
  }
  const current = document.documentElement.lang;
  if (!isSupportedLang(stored) || stored === current) return;
  // 外部から来たときだけ移動する（サイト内で言語リンクを押した直後は移動しない）
  if (document.referrer && new URL(document.referrer).origin === location.origin) return;
  const target = document.querySelector<HTMLAnchorElement>(`[data-lang="${stored}"]`);
  if (target) location.replace(`${target.href}${location.hash}`);
};

export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 規約ページなど、トップページ以外の入口
import { initLanguageMemory, initMenu, markJsEnabled } from './common.ts';

markJsEnabled();
initMenu();
initLanguageMemory();

const treeToggle = document.querySelector<HTMLButtonElement>('[data-legal-tree-toggle]');
treeToggle?.addEventListener('click', () => {
  const toc = treeToggle.closest('.legal-toc');
  const open = toc?.classList.toggle('is-open') ?? false;
  treeToggle.setAttribute('aria-expanded', String(open));
});

/** PCでは右ナビゲーションの左端を、ヘッダーの言語切替の位置に合わせる */
const alignLegalNav = (): void => {
  const toc = document.querySelector<HTMLElement>('.legal-toc');
  const main = document.querySelector<HTMLElement>('.main--legal');
  const lang = document.querySelector<HTMLElement>('.lang-switch__list');
  if (!toc || !main || !lang) return;
  if (window.innerWidth < 1024) {
    toc.style.removeProperty('left');
    toc.style.removeProperty('width');
    main.style.removeProperty('padding-right');
    return;
  }
  const x = Math.round(lang.getBoundingClientRect().left);
  const width = document.documentElement.clientWidth - x;
  toc.style.left = `${x}px`;
  toc.style.width = `${width}px`;
  main.style.paddingRight = `${width + 32}px`;
};

alignLegalNav();
window.addEventListener('load', alignLegalNav);
window.addEventListener('resize', alignLegalNav);

/** ロゴの左端を本文の左端に合わせる（ホームと同じ位置関係にする） */
const alignLogo = (): void => {
  const inner = document.querySelector<HTMLElement>('.site-header__inner');
  const legal = document.querySelector<HTMLElement>('.legal');
  if (!inner || !legal) return;
  if (window.innerWidth < 1024) {
    inner.style.removeProperty('padding-inline-start');
    return;
  }
  inner.style.paddingInlineStart = `${Math.round(legal.getBoundingClientRect().left)}px`;
};

alignLogo();
window.addEventListener('load', alignLogo);
window.addEventListener('resize', alignLogo);

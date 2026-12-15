// 規約ページなど、トップページ以外の入口
import { initLanguageMemory, initMenu, markJsEnabled } from './common.ts';

markJsEnabled();
initMenu();
initLanguageMemory();

const treeToggle = document.querySelector<HTMLButtonElement>('[data-legal-tree-toggle]');
document.querySelectorAll<HTMLAnchorElement>('.legal-tree__children a').forEach((link) => {
  link.addEventListener('click', () => {
    treeToggle?.closest('.legal-toc')?.classList.remove('is-open');
    treeToggle?.setAttribute('aria-expanded', 'false');
  });
});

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

/** ホームと同じヘッダー配置にする（ロゴ・本文の左端をホームの本文位置に合わせる） */
const alignHomeHeader = (): void => {
  const inner = document.querySelector<HTMLElement>('.site-header__inner');
  const shell = document.querySelector<HTMLElement>('.legal-shell');
  const lang = document.querySelector<HTMLElement>('.lang-switch__list');
  if (!inner || !shell || !lang) return;
  if (window.innerWidth < 1024) {
    inner.style.removeProperty('padding-inline-start');
    shell.style.removeProperty('margin-inline-start');
    return;
  }
  const sidebarWidth = document.documentElement.clientWidth - lang.getBoundingClientRect().left;
  const available = document.documentElement.clientWidth - sidebarWidth;
  const contentLeft = 32 + Math.max(0, (available - 64 - 1152) / 2);
  inner.style.paddingInlineStart = `${Math.round(contentLeft - 3)}px`;
  shell.style.marginInlineStart = `${Math.round(contentLeft - 32)}px`;
  shell.style.marginInlineEnd = 'auto';
};

alignHomeHeader();
window.addEventListener('load', alignHomeHeader);
window.addEventListener('resize', alignHomeHeader);

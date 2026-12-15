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

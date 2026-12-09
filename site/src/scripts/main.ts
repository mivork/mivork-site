// トップページの入口
import { initLanguageMemory, initMenu, markJsEnabled, prefersReducedMotion, redirectToRememberedLanguage } from './common.ts';
import { FullPage } from './fullpage.ts';
import { initReveal } from './reveal.ts';
import { initContactForm } from './contact-form.ts';

redirectToRememberedLanguage();
markJsEnabled();
initMenu();
initLanguageMemory();

const fullPage = new FullPage(document.querySelector('[data-site-footer]'));
initReveal(fullPage);
initContactForm();

// 背景の Three.js は重いので、最初の表示が終わってから別ファイルとして読み込む
const startBackground = async (): Promise<void> => {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-bg-canvas]');
  if (!canvas) return;
  const { startBackgroundScene } = await import('./background.ts');
  startBackgroundScene(canvas, { reducedMotion: prefersReducedMotion() });
};
if ('requestIdleCallback' in window) {
  window.requestIdleCallback(() => void startBackground(), { timeout: 2000 });
} else {
  setTimeout(() => void startBackground(), 300);
}

import './character.ts';

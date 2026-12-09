import { gsap } from 'gsap';
import { prefersReducedMotion } from './common.ts';
import type { FullPage } from './fullpage.ts';

/**
 * セクションが画面に入ったとき、中身を下から順にふわっと表示する（GSAP）。
 * 「視差効果を減らす」設定のときは動きを付けず、最初からすべて表示する。
 */
export const initReveal = (fullPage: FullPage): void => {
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('has-motion');

  const revealed = new WeakSet<Element>();
  const reveal = (section: Element): void => {
    if (revealed.has(section)) return;
    revealed.add(section);
    const items = section.querySelectorAll('[data-reveal]');
    gsap.fromTo(
      items,
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.06, clearProps: 'transform' },
    );
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          reveal(entry.target);
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 },
  );
  for (const section of document.querySelectorAll('[data-section]')) observer.observe(section);
  fullPage.onChange((_index, section) => reveal(section));

  // 万一アニメーションが動かなくても文章が隠れたままにならないよう、少し後にすべて表示する
  window.setTimeout(() => {
    for (const section of document.querySelectorAll('[data-section]')) {
      if (!revealed.has(section) && section.getBoundingClientRect().top < window.innerHeight) reveal(section);
    }
  }, 1500);
};

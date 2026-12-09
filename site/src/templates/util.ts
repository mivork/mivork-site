import type { Lang, PageKind } from './types.ts';

export const LANGS: readonly Lang[] = ['ja', 'en', 'ko'];

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** 文章はすべてここを通してから HTML に入れる（JSON の内容をそのまま信用しないため） */
export const h = (value: string): string => value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);

const PAGE_PATHS: Record<PageKind, string> = {
  home: '/',
  privacy: '/privacy/',
  terms: '/terms/',
  tokushoho: '/tokushoho/',
};

/** 日本語を既定言語としてルート直下に置き、英語と韓国語は /en/ と /ko/ の下に置く */
export const pagePath = (lang: Lang, kind: PageKind): string =>
  `${lang === 'ja' ? '' : `/${lang}`}${PAGE_PATHS[kind]}`;

/** 生成した HTML ファイルの src/ からの相対パス */
export const pageFile = (lang: Lang, kind: PageKind): string => {
  const path = pagePath(lang, kind).replace(/^\//, '');
  return `${path}index.html`;
};

export const join = (parts: readonly string[], separator = '\n'): string => parts.join(separator);

import type { Lang, PageKind, RenderContext } from './types.ts';
import { h, join, LANGS, pagePath } from './util.ts';

const SECTION_IDS = ['about', 'services', 'process', 'operator', 'contact'] as const;

interface DocumentOptions {
  title: string;
  description: string;
  bodyClass: string;
  script: string;
  main: string;
  /** 404 のように言語別URLを持たないページでは hreflang を出さない */
  alternates?: boolean;
  noindex?: boolean;
}

/** ロゴ。ライト/ダークで色を変えた画像を出し分ける（青のロゴは暗い背景で読みにくいため） */
export const logoPicture = (alt: string, className: string, loading: 'eager' | 'lazy' = 'eager'): string => `<picture class="${className}">
  <source type="image/avif" srcset="/images/logo-dark.avif" media="(prefers-color-scheme: dark)">
  <source type="image/webp" srcset="/images/logo-dark.webp" media="(prefers-color-scheme: dark)">
  <source type="image/avif" srcset="/images/logo-light.avif">
  <source type="image/webp" srcset="/images/logo-light.webp">
  <img src="/images/logo-light.png" alt="${h(alt)}" width="960" height="284" loading="${loading}" decoding="async">
</picture>`;

const head = (ctx: RenderContext, options: DocumentOptions): string => {
  const { content, config, kind } = ctx;
  const url = `${config.siteUrl}${pagePath(content.lang, kind)}`;
  const alternates = options.alternates === false
    ? ''
    : join([
      ...LANGS.map((lang) => `<link rel="alternate" hreflang="${lang}" href="${config.siteUrl}${pagePath(lang, kind)}">`),
      `<link rel="alternate" hreflang="x-default" href="${config.siteUrl}${pagePath('ja', kind)}">`,
    ]);
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Mivork',
    url: `${config.siteUrl}/`,
    logo: `${config.siteUrl}/icons/icon-512.png`,
    description: ctx.all.ja.meta.description,
    knowsLanguage: ['ja', 'en', 'ko'],
  }).replace(/</g, '\\u003c');

  return `<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${h(options.title)}</title>
  <meta name="description" content="${h(options.description)}">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0e1420" media="(prefers-color-scheme: dark)">
  ${options.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
  ${alternates}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Mivork">
  <meta property="og:title" content="${h(options.title)}">
  <meta property="og:description" content="${h(options.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${config.siteUrl}/images/og.png">
  <meta property="og:locale" content="${content.ogLocale}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/icons/favicon-32.png" type="image/png" sizes="32x32">
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/styles/main.scss">
  <script type="module" src="${options.script}"></script>
  <script type="application/ld+json">${jsonLd}</script>
</head>`;
};

const navHref = (lang: Lang, kind: PageKind, id: string): string => (kind === 'home' ? `#${id}` : `${pagePath(lang, 'home')}#${id}`);

const header = (ctx: RenderContext): string => {
  const { content: c, kind } = ctx;
  const navItems = SECTION_IDS.map(
    (id) => `<li><a class="site-nav__link" href="${navHref(c.lang, kind, id)}" data-nav-link="${id}">${h(c.nav[id])}</a></li>`,
  );
  const langItems = LANGS.map((lang) => {
    const target = ctx.all[lang];
    const current = lang === c.lang ? ' aria-current="true"' : '';
    return `<li><a class="lang-switch__link" href="${pagePath(lang, kind)}" data-lang="${lang}" lang="${lang}" hreflang="${lang}"${current}>${h(target.langName)}</a></li>`;
  });

  return `<a class="skip-link" href="#main">${h(c.ui.skip)}</a>
<header class="site-header" data-site-header>
  <div class="site-header__inner">
    <a class="site-header__brand" href="${pagePath(c.lang, 'home')}" aria-label="Mivork ${h(c.ui.home)}">
      ${logoPicture('', 'site-header__logo')}
    </a>
    <button class="site-header__menu-button" type="button" aria-expanded="false" aria-controls="site-menu" data-menu-button data-label-open="${h(c.ui.menuOpen)}" data-label-close="${h(c.ui.menuClose)}">
      <span class="site-header__menu-icon" aria-hidden="true"></span>
      <span class="visually-hidden" data-menu-label>${h(c.ui.menuOpen)}</span>
    </button>
    <div class="site-header__menu" id="site-menu" data-menu>
      <nav class="site-nav" aria-label="${h(c.ui.mainNav)}">
        <ul class="site-nav__list" role="list">
          ${join(navItems, '\n          ')}
        </ul>
      </nav>
      <nav class="lang-switch" aria-label="${h(c.ui.langNav)}">
        <ul class="lang-switch__list" role="list">
          ${join(langItems, '\n          ')}
        </ul>
      </nav>
    </div>
  </div>
</header>`;
};

const footer = (ctx: RenderContext): string => {
  const { content: c } = ctx;
  return `<footer class="site-footer" data-site-footer>
  <div class="site-footer__inner">
    <nav class="site-footer__nav" aria-label="Legal">
      <ul class="site-footer__list" role="list">
        <li><a href="${pagePath(c.lang, 'privacy')}">${h(c.footer.privacy)}</a></li>
        <li><a href="${pagePath(c.lang, 'terms')}">${h(c.footer.terms)}</a></li>
        <li><a href="${pagePath(c.lang, 'tokushoho')}">${h(c.footer.tokushoho)}</a></li>
      </ul>
    </nav>
    <p class="site-footer__copyright"><small>${h(c.footer.copyright)}</small></p>
  </div>
</footer>`;
};

/** すべてのページで共通の外枠 */
export const renderDocument = (ctx: RenderContext, options: DocumentOptions): string => `<!doctype html>
<!-- このファイルは scripts/generate-pages.ts が src/content/*.json から生成します。直接編集しないでください。 -->
<html class="no-js" lang="${ctx.content.lang}" dir="ltr">
${head(ctx, options)}
<body class="${options.bodyClass}">
${header(ctx)}
${options.main}
${footer(ctx)}
</body>
</html>
`;

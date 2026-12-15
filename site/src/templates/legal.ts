import type { LegalDocument, PageKind, RenderContext } from './types.ts';
import { renderDocument } from './layout.ts';
import { h, join, pagePath } from './util.ts';

const formatDate = (iso: string, lang: string): string =>
  new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tokyo' }).format(new Date(`${iso}T00:00:00+09:00`));

const LEGAL_KINDS = ['privacy', 'terms', 'tokushoho'] as const;

const legalNav = (ctx: RenderContext): string => {
  const c = ctx.content;
  const labels: Record<(typeof LEGAL_KINDS)[number], string> = {
    privacy: c.footer.privacy,
    terms: c.footer.terms,
    tokushoho: c.footer.tokushoho,
  };
  return `<nav class="legal-nav" aria-label="Legal">
    <ul role="list">
      ${LEGAL_KINDS.map((kind) => `<li><a href="${pagePath(c.lang, kind)}"${ctx.kind === kind ? ' aria-current="page"' : ''}>${h(labels[kind])}</a></li>`).join('\n      ')}
    </ul>
  </nav>`;
};

const legalBody = (doc: LegalDocument): string =>
  join(
    doc.sections.map((section, index) => {
      const parts = [
        `<h2 id="section-${index + 1}">${h(section.heading)}</h2>`,
        ...(section.body ?? []).map((p) => `<p>${h(p)}</p>`),
        section.list ? `<ul>${section.list.map((item) => `<li>${h(item)}</li>`).join('')}</ul>` : '',
        ...(section.after ?? []).map((p) => `<p>${h(p)}</p>`),
      ];
      return `<section class="legal__section">${parts.filter(Boolean).join('\n')}</section>`;
    }),
  );

const toc = (ctx: RenderContext, items: string[]): string => {
  const c = ctx.content;
  const labels: Record<(typeof LEGAL_KINDS)[number], string> = {
    privacy: c.footer.privacy,
    terms: c.footer.terms,
    tokushoho: c.footer.tokushoho,
  };
  const folders = LEGAL_KINDS.map((kind) => {
    const current = ctx.kind === kind;
    const children = current
      ? `<ol class="legal-tree__children" role="list">
          ${items.map((item, index) => `<li><a href="#section-${index + 1}"><span class="legal-tree__file" aria-hidden="true"></span>${h(item)}</a></li>`).join('\n          ')}
        </ol>`
      : '';
    return `<li class="legal-tree__folder${current ? ' is-open' : ''}">
        <a href="${pagePath(c.lang, kind)}"${current ? ' aria-current="page"' : ''}><span class="legal-tree__chevron" aria-hidden="true"></span><span class="legal-tree__folder-icon" aria-hidden="true"></span>${h(labels[kind])}</a>
        ${children}
      </li>`;
  }).join('\n        ');
  return `<aside class="legal-toc">
    <button class="legal-tree-toggle" type="button" aria-expanded="false" data-legal-tree-toggle>
      <span class="legal-tree__folder-icon" aria-hidden="true"></span>
      <span>MIVORK</span>
      <span class="legal-tree-toggle__chevron" aria-hidden="true"></span>
    </button>
    <nav aria-label="Contents">
      <p class="legal-tree__root">MIVORK</p>
      <ul class="legal-tree" role="list">
        ${folders}
      </ul>
    </nav>
  </aside>`;
};

export const renderLegal = (ctx: RenderContext): string => {
  const c = ctx.content;
  const kind = ctx.kind as Exclude<PageKind, 'home'>;
  const doc = kind === 'tokushoho' ? c.legal.tokushoho : kind === 'privacy' ? c.legal.privacy : c.legal.terms;
  const isTable = kind === 'tokushoho';
  const rows = c.legal.tokushoho.rows.map(
    ([key, value], index) => `<tr id="section-${index + 1}"><th scope="row">${h(key)}</th><td>${h(value)}</td></tr>`,
  );
  const body = isTable
    ? `<div class="legal__table-wrap"><table class="legal__table"><tbody>${rows.join('')}</tbody></table></div>`
    : legalBody(doc as LegalDocument);
  const tocItems = isTable ? c.legal.tokushoho.rows.map(([key]) => key) : (doc as LegalDocument).sections.map((section) => section.heading);

  const main = `<main class="main main--legal" id="main" tabindex="-1">
  <div class="legal-shell">
    ${legalNav(ctx)}
    <div class="legal-layout">
      <article class="legal">
        <header class="legal__header">
          <p class="legal__eyebrow">Mivork</p>
          <h1 class="legal__title">${h(doc.title)}</h1>
          <p class="legal__intro">${h(doc.intro)}</p>
          <p class="legal__date">${h(c.legal.updatedLabel)}: <time datetime="${ctx.config.lastUpdated}">${formatDate(ctx.config.lastUpdated, c.lang)}</time></p>
        </header>
        ${body}
        <footer class="legal__footer">
          <a class="legal__back" href="${pagePath(c.lang, 'home')}">${h(c.ui.backHome)}</a>
        </footer>
      </article>
      ${toc(ctx, tocItems)}
    </div>
  </div>
</main>`;

  return renderDocument(ctx, {
    title: `${doc.title} | Mivork`,
    description: doc.intro,
    bodyClass: 'page page--legal',
    script: '/scripts/page.ts',
    main,
  });
};

/** 404 は言語別URLがないため、3言語を1ページに並べる */
export const renderNotFound = (ctx: RenderContext): string => {
  const blocks = (['ja', 'en', 'ko'] as const).map((lang) => {
    const c = ctx.all[lang];
    return `<section class="not-found__block" lang="${lang}">
      <h${lang === 'ja' ? '1' : '2'} class="not-found__title">${h(c.notFound.title)}</h${lang === 'ja' ? '1' : '2'}>
      <p>${h(c.notFound.text)}</p>
      <p><a href="${pagePath(lang, 'home')}">${h(c.ui.backHome)}</a></p>
    </section>`;
  });
  return renderDocument(ctx, {
    title: '404 | Mivork',
    description: ctx.content.notFound.title,
    bodyClass: 'page page--legal',
    script: '/scripts/page.ts',
    alternates: false,
    noindex: true,
    main: `<main class="main main--legal" id="main" tabindex="-1">
  <div class="legal-shell">
    <div class="legal not-found">
      <p class="not-found__code" aria-hidden="true">404</p>
      ${join(blocks)}
    </div>
  </div>
</main>`,
  });
};

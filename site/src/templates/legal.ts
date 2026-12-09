import type { LegalDocument, RenderContext } from './types.ts';
import { renderDocument } from './layout.ts';
import { h, join, pagePath } from './util.ts';

const formatDate = (iso: string, lang: string): string =>
  new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tokyo' }).format(new Date(`${iso}T00:00:00+09:00`));

const legalBody = (doc: LegalDocument): string =>
  join(
    doc.sections.map((section) => {
      const parts = [
        `<h2>${h(section.heading)}</h2>`,
        ...(section.body ?? []).map((p) => `<p>${h(p)}</p>`),
        section.list ? `<ul>${section.list.map((item) => `<li>${h(item)}</li>`).join('')}</ul>` : '',
        ...(section.after ?? []).map((p) => `<p>${h(p)}</p>`),
      ];
      return `<section class="legal__section">${parts.filter(Boolean).join('\n')}</section>`;
    }),
  );

const wrap = (ctx: RenderContext, title: string, intro: string, inner: string): string => {
  const c = ctx.content;
  return `<main class="main main--legal" id="main" tabindex="-1">
  <article class="legal">
    <h1 class="legal__title">${h(title)}</h1>
    <p class="legal__intro">${h(intro)}</p>
    ${inner}
    <p class="legal__date">${h(c.legal.updatedLabel)}: <time datetime="${ctx.config.lastUpdated}">${formatDate(ctx.config.lastUpdated, c.lang)}</time></p>
    <p><a class="legal__back" href="${pagePath(c.lang, 'home')}">${h(c.ui.backHome)}</a></p>
  </article>
</main>`;
};

export const renderLegal = (ctx: RenderContext): string => {
  const c = ctx.content;
  if (ctx.kind === 'tokushoho') {
    const doc = c.legal.tokushoho;
    const rows = doc.rows.map(([key, value]) => `<tr><th scope="row">${h(key)}</th><td>${h(value)}</td></tr>`);
    const table = `<div class="legal__table-wrap"><table class="legal__table"><tbody>${rows.join('')}</tbody></table></div>`;
    return renderDocument(ctx, {
      title: `${doc.title} | Mivork`,
      description: doc.title,
      bodyClass: 'page page--legal',
      script: '/scripts/page.ts',
      main: wrap(ctx, doc.title, doc.intro, table),
    });
  }
  const doc = ctx.kind === 'privacy' ? c.legal.privacy : c.legal.terms;
  return renderDocument(ctx, {
    title: `${doc.title} | Mivork`,
    description: doc.title,
    bodyClass: 'page page--legal',
    script: '/scripts/page.ts',
    main: wrap(ctx, doc.title, doc.intro, legalBody(doc)),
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
  <div class="legal not-found">
    ${join(blocks)}
  </div>
</main>`,
  });
};

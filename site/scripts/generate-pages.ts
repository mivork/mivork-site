/**
 * src/content/*.json（3言語の文章）と site.config.json から、各言語のHTMLを src/ に生成する。
 * Node.js 22.18 以降は .ts をそのまま実行できるため、追加のツールなしで動く。
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Content, Lang, PageKind, RenderContext, SiteConfig } from '../src/templates/types.ts';
import { LANGS, pageFile, pagePath } from '../src/templates/util.ts';
import { renderHome } from '../src/templates/home.ts';
import { renderLegal, renderNotFound } from '../src/templates/legal.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const PUBLIC = join(ROOT, 'public');
const PAGE_KINDS: readonly PageKind[] = ['home', 'privacy', 'terms', 'tokushoho'];
/** 生成物の一覧。vite.config.ts がビルドの入口として読む */
const MANIFEST = join(SRC, '.pages.json');

const readJson = async <T>(path: string): Promise<T> => JSON.parse(await readFile(path, 'utf8')) as T;

const assertSameShape = (base: unknown, other: unknown, path: string): void => {
  // 翻訳漏れを防ぐため、3言語の JSON が同じキーを持つか確かめる
  if (Array.isArray(base)) {
    if (!Array.isArray(other) || other.length !== base.length) throw new Error(`配列の長さが違います: ${path}`);
    base.forEach((value, i) => assertSameShape(value, other[i], `${path}[${i}]`));
    return;
  }
  if (base !== null && typeof base === 'object') {
    if (other === null || typeof other !== 'object') throw new Error(`型が違います: ${path}`);
    for (const key of Object.keys(base)) {
      if (!(key in other)) throw new Error(`キーがありません: ${path}.${key}`);
      assertSameShape((base as Record<string, unknown>)[key], (other as Record<string, unknown>)[key], `${path}.${key}`);
    }
    return;
  }
  if (typeof base !== typeof other) throw new Error(`型が違います: ${path}`);
};

const writePage = async (relativePath: string, html: string, written: string[]): Promise<void> => {
  const target = join(SRC, relativePath);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, html, 'utf8');
  written.push(relativePath);
};

const main = async (): Promise<void> => {
  const config = await readJson<SiteConfig>(join(ROOT, 'site.config.json'));
  const all = Object.fromEntries(
    await Promise.all(LANGS.map(async (lang) => [lang, await readJson<Content>(join(SRC, 'content', `${lang}.json`))] as const)),
  ) as Record<Lang, Content>;
  for (const lang of LANGS) assertSameShape(all.ja, all[lang], lang);

  // 前回の生成物を消してから作り直す（削除したページが残らないように）
  try {
    const previous = await readJson<string[]>(MANIFEST);
    await Promise.all(previous.map((file) => rm(join(SRC, file), { force: true })));
  } catch {
    // 初回は一覧がないので何もしない
  }

  const written: string[] = [];
  for (const lang of LANGS) {
    for (const kind of PAGE_KINDS) {
      const ctx: RenderContext = { content: all[lang], all, config, kind };
      const html = kind === 'home' ? renderHome(ctx) : renderLegal(ctx);
      await writePage(pageFile(lang, kind), html, written);
    }
  }
  await writePage('404.html', renderNotFound({ content: all.ja, all, config, kind: 'home' }), written);
  await writeFile(MANIFEST, `${JSON.stringify(written, null, 2)}\n`, 'utf8');

  // 検索エンジン向けのサイトマップ（各言語の対応ページも記載）
  const urls = PAGE_KINDS.flatMap((kind) =>
    LANGS.map((lang) => {
      const links = LANGS.map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${config.siteUrl}${pagePath(alt, kind)}"/>`).join('\n');
      return `  <url>\n    <loc>${config.siteUrl}${pagePath(lang, kind)}</loc>\n    <lastmod>${config.lastUpdated}</lastmod>\n${links}\n  </url>`;
    }),
  );
  await writeFile(
    join(PUBLIC, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
    'utf8',
  );
  await writeFile(join(PUBLIC, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`, 'utf8');

  console.log(`生成しました: ${written.length} ページ`);
};

await main();

# Mivork 事業サイト

公開までの手順は `../docs/setup-guide.md` にあります。

| コマンド | 内容 |
| --- | --- |
| `npm install` | 必要なものを入れる |
| `npm run dev` | 手元で見る（http://localhost:5173/） |
| `npm run build` | ページ生成・型の確認・ビルド（`dist/` に出力） |
| `npm run deploy` | ビルドして Cloudflare Pages に公開 |

- 文言: `src/content/{ja,en,ko}.json`
- 設定: `site.config.json`（サイトのアドレス、Turnstile のサイトキー、最終更新日）
- 問い合わせの API: `functions/api/`（共通の処理は `server/`）

<p align="center"><img src="https://mivork.pages.dev/images/logo-light.png" alt="Mivork" width="320"></p>

# Mivork

個人事業 Mivork の公式事業サイトです。

**公開サイト:** https://mivork.pages.dev （日本語 / English / 한국어）

Web制作からインフラ構築まで、技術でカタチにする事業の紹介と、3言語対応のお問い合わせ受付を行っています。

## 特徴

- **3言語対応** — 日本語・英語・韓国語のページをコンテンツJSONから生成
- **お問い合わせの自動処理** — フォーム送信を記録し、言語判定、自動返信、翻訳、返信文の下書き生成まで自動化
- **LINE連携** — 問い合わせ通知をLINEで受け取り、ボタン操作で返信の即時送信・予約送信・修正指示が可能
- **AI下書き** — Geminiによる返信文の下書きと日本語訳を生成し、最終確認は人間が行う設計
- **スパム対策** — Cloudflare Turnstileによるボット判定
- **アクセシビリティ** — WCAG 2.2 AAを意識したマークアップと配色、ライト/ダーク両対応
- **fullpage表示** — PCでは1画面ずつ切り替わるセクション表示、スマホでは通常スクロール

## 技術構成

| 領域 | 技術 |
| --- | --- |
| フロントエンド | TypeScript / SCSS / Vite |
| ホスティング | Cloudflare Pages（Pages Functions） |
| スパム対策 | Cloudflare Turnstile |
| バックエンド処理 | Google Apps Script |
| データ記録 | Google スプレッドシート |
| 通知・承認 | LINE Messaging API |
| AI | Gemini API |

## 処理の流れ

```text
お問い合わせフォーム
  -> Cloudflare Pages Functions（Turnstile検証）
  -> Google Apps Script
       -> スプレッドシートへ記録
       -> 言語判定・自動返信
       -> 翻訳・返信文の下書き生成
       -> LINEへ通知
  -> LINEのボタンで承認・予約送信・修正指示
  -> メール送信
```

## ディレクトリ構成

```text
site/   サイト本体（TypeScript / SCSS / Vite、Cloudflare Pages）
gas/    Google Apps Script（記録・自動返信・LINE連携・AI下書き）
docs/   セットアップ手順書
```

## 開発

```bash
cd site
npm install
npm run dev     # ローカル確認 http://localhost:5173/
npm run build   # ページ生成・型確認・ビルド
npm run deploy  # Cloudflare Pagesへ公開
```

公開までの詳しい手順は [docs/setup-guide.md](docs/setup-guide.md) を参照してください。

APIキーや合言葉などの秘密の値はリポジトリに含まれていません。各サービスの設定画面にのみ登録する設計です。

## ライセンス

このリポジトリのコードは事業サイトの運用を目的として公開しています。アイコンには [Lucide](https://lucide.dev/)（MIT License）を使用しています。

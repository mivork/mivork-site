/** Cloudflare Pages の「環境変数とシークレット」に登録する値 */
export interface Env {
  /** Turnstile のシークレットキー（公開しない） */
  TURNSTILE_SECRET_KEY: string;
  /** Google Apps Script のウェブアプリURL（https://script.google.com/macros/s/.../exec） */
  GAS_WEBAPP_URL: string;
  /** Pages Functions と GAS だけが知る合言葉。GAS のスクリプトプロパティと同じ値にする */
  GAS_SHARED_SECRET: string;
  /** LINE Messaging API チャネルのチャネルシークレット（署名の確認に使う） */
  LINE_CHANNEL_SECRET: string;
}

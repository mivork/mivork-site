/**
 * 設定と定数。
 * 秘密の値（APIキーなど）はこのファイルに書かず、
 * 「プロジェクトの設定」→「スクリプト プロパティ」に登録する（手順書の 4 章）。
 */

/** スクリプトプロパティの名前 */
const PROP = Object.freeze({
  SHARED_SECRET: 'GAS_SHARED_SECRET',
  LINE_TOKEN: 'LINE_CHANNEL_ACCESS_TOKEN',
  LINE_OWNER: 'LINE_OWNER_USER_ID',
  AI_PROVIDER: 'AI_PROVIDER',
  GEMINI_KEY: 'GEMINI_API_KEY',
  GEMINI_MODEL: 'GEMINI_MODEL',
  OWNER_EMAIL: 'OWNER_EMAIL',
  SITE_URL: 'SITE_URL',
});

/** 設定がないときに使う値 */
const DEFAULTS = Object.freeze({
  AI_PROVIDER: 'gemini',
  // モデル名は変わることがあるため、使えなくなったらスクリプトプロパティ GEMINI_MODEL で変える
  GEMINI_MODEL: 'gemini-3.6-flash',
  SITE_URL: 'https://mivork.pages.dev',
});

const TIME_ZONE = 'Asia/Tokyo';
const SENDER_NAME = 'Mivork';
const ID_PREFIX = 'MV';
/** 受付番号の形（件名から取り出すときにも使う） */
const ID_PATTERN = /\[(MV-\d{8}-\d{4})\]/;
/** 5分ごとの定期実行で、下書きができていない問い合わせを作り直すまでの待ち時間 */
const RETRY_AFTER_MS = 3 * 60 * 1000;
/** LINE の文字数上限（5,000字）より少し短く切る */
const LINE_TEXT_LIMIT = 4500;
/** メール送信の残り回数がこれを下回ったら LINE で知らせる */
const MAIL_QUOTA_WARNING = 10;
/** 会話の履歴をAIに渡す件数（長すぎると無料枠をすぐ使い切るため） */
const HISTORY_FOR_AI = 8;

const SHEET = Object.freeze({
  INQUIRIES: 'お問い合わせ',
  HISTORY: 'やり取り履歴',
});

/** 「お問い合わせ」シートの列（1始まり）。並びはメモで決めた順に、追加の列を後ろに付けた形 */
const COL = Object.freeze({
  ID: 1,
  RECEIVED_AT: 2,
  NAME: 3,
  EMAIL: 4,
  LANG: 5,
  MESSAGE: 6,
  MESSAGE_JA: 7,
  DRAFT: 8,
  DRAFT_JA: 9,
  DRAFT_AT: 10,
  STATUS: 11,
  FIX: 12,
  SCHEDULED_AT: 13,
  SENT_AT: 14,
  COMPANY: 15,
  CATEGORY: 16,
  PAGE_LANG: 17,
  UPDATED_AT: 18,
});

const INQUIRY_HEADERS = [
  '受付番号', '受付日時', '名前', 'メールアドレス', '判定言語', '内容（原文）', '内容（日本語訳）',
  'AI下書き', 'AI下書き（日本語訳）', '下書き作成日時', '承認状態', '修正指示', '送信予定時刻', '送信日時',
  '会社・団体名', 'ご相談の種類', 'ページの言語', '最終更新',
];

/** 「やり取り履歴」シートの列 */
const HCOL = Object.freeze({ ID: 1, AT: 2, KIND: 3, TEXT: 4, TEXT_JA: 5, MESSAGE_ID: 6 });
const HISTORY_HEADERS = ['受付番号', '日時', '種別', '原文', '日本語訳', 'GmailメッセージID'];

/** 承認状態 */
const STATUS = Object.freeze({
  DRAFTING: '下書き作成中',
  WAITING: '承認待ち',
  FIXING: '修正中',
  SCHEDULED: '送信予約',
  SENT: '送信済み',
  SEND_FAILED: '送信失敗',
});

/** 履歴の種別 */
const KIND = Object.freeze({
  RECEIVED: 'お問い合わせ',
  AUTO_REPLY: '自動返信',
  DRAFT: 'AI下書き',
  FIX: '修正指示',
  SENT: '送信した返信',
  CUSTOMER_REPLY: 'お客様からの返信',
});

const LANG_NAME_JA = Object.freeze({ ja: '日本語', en: '英語', ko: '韓国語' });
const LANG_NAME_EN = Object.freeze({ ja: 'Japanese', en: 'English', ko: 'Korean' });

/** ご相談の種類（サイトの src/content/*.json と同じ順と名前） */
const CATEGORY_LABELS = Object.freeze({
  infrastructure: { ja: 'インフラ構築支援', en: 'Infrastructure setup support', ko: '인프라 구축 지원' },
  iac: { ja: 'IaCテンプレート', en: 'IaC templates', ko: 'IaC 템플릿' },
  web: { ja: 'Web制作', en: 'Web development', ko: '웹 제작' },
  documents: { ja: 'ドキュメント作成', en: 'Documentation', ko: '문서 작성' },
  ai: { ja: 'AI導入支援', en: 'AI adoption support', ko: 'AI 도입 지원' },
  translation: { ja: '翻訳・多言語化', en: 'Translation and localization', ko: '번역·다국어화' },
  data: { ja: 'データ分析', en: 'Data analysis', ko: '데이터 분석' },
  visual: { ja: '画像・動画制作', en: 'Image and video production', ko: '이미지·영상 제작' },
  media: { ja: 'メディア', en: 'Media', ko: '미디어' },
  education: { ja: '教育・研修', en: 'Education and training', ko: '교육·연수' },
  automation: { ja: '業務自動化', en: 'Workflow automation', ko: '업무 자동화' },
  support: { ja: 'サポート代行', en: 'Support outsourcing', ko: '지원 업무 대행' },
  products: { ja: '自社サービス', en: 'Our own services', ko: '자체 서비스' },
  presentation: { ja: '資料作成', en: 'Presentation materials', ko: '자료 작성' },
  other: { ja: 'その他・まだ決まっていない', en: 'Other, or not decided yet', ko: '기타·아직 정하지 않음' },
});

/**
 * スクリプトプロパティを読む。
 * @param {string} name
 * @param {string=} fallback
 * @return {string}
 */
function getProp_(name, fallback) {
  const value = PropertiesService.getScriptProperties().getProperty(name);
  return value === null || value === '' ? (fallback ?? '') : value;
}

/** @return {string} 運営者のメールアドレス（未設定ならこのスクリプトを動かしている Google アカウント） */
function ownerEmail_() {
  return getProp_(PROP.OWNER_EMAIL, Session.getEffectiveUser().getEmail());
}

/** @param {string} category @param {string} lang @return {string} */
function categoryLabel_(category, lang) {
  const labels = CATEGORY_LABELS[category] || CATEGORY_LABELS.other;
  return labels[lang] || labels.ja;
}

/** @param {Date} date @return {string} 日本時間の表示 */
function formatJst_(date) {
  return Utilities.formatDate(date, TIME_ZONE, 'yyyy/MM/dd HH:mm');
}

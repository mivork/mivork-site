/**
 * 最初に一度だけ、Apps Script の画面の「実行」から動かす関数。手順書の 3 章と 4 章を参照。
 */

/** シートを作り、見出し・列幅・入力規則を整える。何度実行しても既存のデータは消さない */
function setupSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TIME_ZONE);
  const inquiries = prepareSheet_(ss, SHEET.INQUIRIES, INQUIRY_HEADERS);
  const history = prepareSheet_(ss, SHEET.HISTORY, HISTORY_HEADERS);

  const widths = {};
  widths[COL.ID] = 150; widths[COL.RECEIVED_AT] = 130; widths[COL.MESSAGE] = 320; widths[COL.MESSAGE_JA] = 320;
  widths[COL.DRAFT] = 320; widths[COL.DRAFT_JA] = 320; widths[COL.FIX] = 200;
  Object.keys(widths).forEach((c) => inquiries.setColumnWidth(Number(c), widths[c]));
  history.setColumnWidth(HCOL.TEXT, 360);
  history.setColumnWidth(HCOL.TEXT_JA, 360);

  const rows = inquiries.getMaxRows() - 1;
  [COL.RECEIVED_AT, COL.DRAFT_AT, COL.SCHEDULED_AT, COL.SENT_AT, COL.UPDATED_AT].forEach((c) => {
    inquiries.getRange(2, c, rows, 1).setNumberFormat('yyyy/mm/dd hh:mm');
  });
  history.getRange(2, HCOL.AT, history.getMaxRows() - 1, 1).setNumberFormat('yyyy/mm/dd hh:mm');
  inquiries.getRange(2, COL.STATUS, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.values(STATUS), true).setAllowInvalid(false).build());

  // 個人情報が入るため、共有の設定は変えない（オーナーだけが見られる状態のまま使う）
  console.log('シートを準備しました: ' + ss.getUrl());
}

function prepareSheet_(ss, name, headers) {
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#e8eef7');
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(1);
  sheet.getRange(2, 1, sheet.getMaxRows() - 1, headers.length).setVerticalAlignment('top').setWrap(true);
  return sheet;
}

/** 5分ごとの定期実行を登録する（すでにあれば作り直す） */
function installTrigger() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'runScheduledJobs')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('runScheduledJobs').timeBased().everyMinutes(5).create();
  console.log('5分ごとの定期実行を登録しました。');
}

/** スクリプトプロパティが揃っているかを確かめる（値そのものは表示しない） */
function checkSettings() {
  const required = [PROP.SHARED_SECRET, PROP.LINE_TOKEN, PROP.LINE_OWNER];
  const provider = getProp_(PROP.AI_PROVIDER, DEFAULTS.AI_PROVIDER);
  if (provider === 'gemini') required.push(PROP.GEMINI_KEY);
  const missing = required.filter((name) => !getProp_(name));
  console.log('AI_PROVIDER: ' + provider);
  console.log('通知先のメール: ' + ownerEmail_());
  console.log('今日のメール送信の残り: ' + MailApp.getRemainingDailyQuota() + ' 通');
  console.log(missing.length ? '未設定: ' + missing.join(', ') : '必要な設定はすべて入っています。');
  const triggers = ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'runScheduledJobs');
  console.log(triggers.length ? '定期実行: 登録済み' : '定期実行: 未登録（installTrigger を実行してください）');
}

/** 合言葉を作る。表示された値を Cloudflare 側の GAS_SHARED_SECRET にも同じく登録する */
function generateSharedSecret() {
  const bytes = [];
  for (let i = 0; i < 4; i++) bytes.push(Utilities.getUuid().replace(/-/g, ''));
  const secret = bytes.join('');
  PropertiesService.getScriptProperties().setProperty(PROP.SHARED_SECRET, secret);
  console.log('GAS_SHARED_SECRET を保存しました。Cloudflare にも同じ値を登録してください:\n' + secret);
}

/** LINE に試しのメッセージを送る（プッシュを1通使います） */
function testLinePush() {
  pushToOwner_([textMessage_('Mivork の通知のテストです。このメッセージが届けば LINE の設定は完了です。')]);
  console.log('送信しました。LINE を確認してください。');
}

/** AI の下書きを試す（メールや LINE は送りません） */
function testDraft() {
  const draft = generateDraft_({
    lang: 'en',
    name: 'Test User',
    category: categoryLabel_('web', 'ja'),
    history: [{ kind: 'Customer', text: 'Hello, I would like a small website for my cafe. What do you need from me?' }],
    previousDraft: '',
    instruction: '',
  });
  console.log(draft);
  console.log('---- 日本語訳 ----\n' + toJapanese_(draft, 'en'));
}

/** 言語判定を試す */
function testDetectLanguage() {
  const cases = [
    ['ホームページを作りたいです', 'en', 'ja'],
    ['홈페이지를 만들고 싶습니다', 'ja', 'ko'],
    ['I want a website', 'ja', 'en'],
    ['見積依頼', 'en', 'ja'],
    ['1234', 'ko', 'ko'],
  ];
  cases.forEach(([text, page, expected]) => {
    const got = detectLanguage_(text, page);
    console.log((got === expected ? 'OK ' : 'NG ') + text + ' → ' + got);
  });
}

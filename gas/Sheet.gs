/**
 * スプレッドシートの読み書き。
 * このスクリプトはスプレッドシートの「拡張機能 → Apps Script」から作る（コンテナバインド）。
 */

function inquirySheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET.INQUIRIES);
  if (!sheet) throw new Error('シート「' + SHEET.INQUIRIES + '」がありません。setupSpreadsheet を実行してください。');
  return sheet;
}

function historySheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET.HISTORY);
  if (!sheet) throw new Error('シート「' + SHEET.HISTORY + '」がありません。setupSpreadsheet を実行してください。');
  return sheet;
}

/**
 * お客様の入力は = + - @ で始まると数式として扱われるため、先頭に ' を付けて文字のまま保存する。
 * @param {*} value
 */
function cell_(value) {
  if (typeof value !== 'string') return value;
  return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

/** 列番号つきの値を1行分の配列にする */
function rowFrom_(values) {
  const row = new Array(INQUIRY_HEADERS.length).fill('');
  Object.keys(values).forEach((col) => { row[Number(col) - 1] = cell_(values[col]); });
  return row;
}

function appendInquiry_(d) {
  const values = {};
  values[COL.ID] = d.id;
  values[COL.RECEIVED_AT] = d.receivedAt;
  values[COL.NAME] = d.name;
  values[COL.EMAIL] = d.email;
  values[COL.LANG] = d.lang;
  values[COL.MESSAGE] = d.message;
  values[COL.STATUS] = STATUS.DRAFTING;
  values[COL.COMPANY] = d.company;
  values[COL.CATEGORY] = categoryLabel_(d.category, 'ja');
  values[COL.PAGE_LANG] = d.pageLang;
  values[COL.UPDATED_AT] = d.receivedAt;
  inquirySheet_().appendRow(rowFrom_(values));
}

function appendHistory_(id, at, kind, text, textJa, messageId) {
  historySheet_().appendRow([id, at, kind, cell_(text), cell_(textJa), messageId || '']);
}

/**
 * 受付番号で行を探す。
 * @return {{row: number, get: function(number): *, set: function(Object): void} | null}
 */
function findInquiry_(id) {
  if (!id) return null;
  const sheet = inquirySheet_();
  const last = sheet.getLastRow();
  if (last < 2) return null;
  const hit = sheet.getRange(2, COL.ID, last - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  if (!hit) return null;
  return inquiryAt_(sheet, hit.getRow());
}

function inquiryAt_(sheet, row) {
  const values = sheet.getRange(row, 1, 1, INQUIRY_HEADERS.length).getValues()[0];
  return {
    row: row,
    get: (col) => values[col - 1],
    /** @param {Object} changes 列番号 → 値 */
    set: (changes) => {
      changes[COL.UPDATED_AT] = new Date();
      Object.keys(changes).forEach((col) => {
        values[Number(col) - 1] = changes[col];
        sheet.getRange(row, Number(col)).setValue(cell_(changes[col]));
      });
    },
  };
}

/** 指定した承認状態の行をすべて返す */
function inquiriesWithStatus_(statuses) {
  const sheet = inquirySheet_();
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const statusValues = sheet.getRange(2, COL.STATUS, last - 1, 1).getValues();
  const result = [];
  statusValues.forEach((v, i) => {
    if (statuses.indexOf(v[0]) >= 0) result.push(inquiryAt_(sheet, i + 2));
  });
  return result;
}

/** 受付番号のやり取りを古い順に返す */
function historyOf_(id) {
  const sheet = historySheet_();
  const last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, HISTORY_HEADERS.length).getValues()
    .filter((r) => r[HCOL.ID - 1] === id)
    .map((r) => ({ at: r[HCOL.AT - 1], kind: r[HCOL.KIND - 1], text: String(r[HCOL.TEXT - 1]), textJa: String(r[HCOL.TEXT_JA - 1]) }));
}

/** 取り込み済みの Gmail メッセージ ID の一覧 */
function knownMessageIds_() {
  const sheet = historySheet_();
  const last = sheet.getLastRow();
  if (last < 2) return {};
  const ids = {};
  sheet.getRange(2, HCOL.MESSAGE_ID, last - 1, 1).getValues().forEach((r) => { if (r[0]) ids[r[0]] = true; });
  return ids;
}

/** 下書きの版。LINE のボタンに埋め込み、古い通知からの承認を防ぐ */
function draftVersion_(inquiry) {
  const at = inquiry.get(COL.DRAFT_AT);
  return at instanceof Date ? String(at.getTime()) : '';
}

function spreadsheetUrl_() {
  return SpreadsheetApp.getActiveSpreadsheet().getUrl();
}

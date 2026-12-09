/**
 * 問い合わせの処理: 日本語訳 → AI 下書き → LINE とメールで運営者に知らせる。
 * サイトからの 'process' 呼び出しと、5分ごとの定期実行の両方から呼ばれる。
 */
function processInquiry_(id) {
  const inquiry = findInquiry_(id);
  if (!inquiry || inquiry.get(COL.STATUS) !== STATUS.DRAFTING) return;

  // サイトからの呼び出しと定期実行が重ならないようにする
  const cache = CacheService.getScriptCache();
  const busyKey = 'busy_' + id;
  if (cache.get(busyKey)) return;
  cache.put(busyKey, '1', 300);
  try {
    const lang = inquiry.get(COL.LANG) || 'en';
    if (!inquiry.get(COL.MESSAGE_JA)) {
      inquiry.set({ [COL.MESSAGE_JA]: toJapanese_(String(inquiry.get(COL.MESSAGE)), lang) });
    }
    const draft = generateDraft_(draftContext_(inquiry, ''));
    saveDraft_(inquiry, draft, lang);
    notifyNewDraft_(inquiry, null);
  } catch (err) {
    console.error('process failed', id, err);
    // 状態は「下書き作成中」のまま残し、定期実行で作り直す。同じ通知を何度も送らないよう1時間に1回にする
    if (!cache.get('err_' + id)) {
      cache.put('err_' + id, '1', 3600);
      notifyOwnerError_(id, 'AI の下書きを作れませんでした。5分ごとに作り直します。\n' + String(err).slice(0, 300));
    }
  } finally {
    cache.remove(busyKey);
  }
}

/** AI に渡す材料を集める */
function draftContext_(inquiry, instruction) {
  const id = inquiry.get(COL.ID);
  const history = historyOf_(id)
    .filter((h) => h.kind === KIND.RECEIVED || h.kind === KIND.SENT || h.kind === KIND.CUSTOMER_REPLY)
    .map((h) => ({ kind: h.kind === KIND.SENT ? 'Mivork' : 'Customer', text: h.text }));
  return {
    lang: inquiry.get(COL.LANG) || 'en',
    name: String(inquiry.get(COL.NAME)),
    category: String(inquiry.get(COL.CATEGORY)),
    history: history,
    previousDraft: instruction ? String(inquiry.get(COL.DRAFT) || '') : '',
    instruction: instruction,
  };
}

function saveDraft_(inquiry, draft, lang) {
  const now = new Date();
  const draftJa = toJapanese_(draft, lang);
  inquiry.set({
    [COL.DRAFT]: draft,
    [COL.DRAFT_JA]: draftJa,
    [COL.DRAFT_AT]: now,
    [COL.STATUS]: STATUS.WAITING,
    [COL.SCHEDULED_AT]: '',
  });
  appendHistory_(inquiry.get(COL.ID), now, KIND.DRAFT, draft, draftJa, '');
}

/** 最新のお客様の文（日本語訳）。追記の返信があればそれを使う */
function latestCustomerTextJa_(inquiry) {
  const replies = historyOf_(inquiry.get(COL.ID)).filter((h) => h.kind === KIND.CUSTOMER_REPLY);
  if (replies.length) {
    const last = replies[replies.length - 1];
    return '（追記の返信）\n' + (last.textJa || last.text);
  }
  return String(inquiry.get(COL.MESSAGE_JA) || inquiry.get(COL.MESSAGE));
}

/**
 * 新しい下書きを知らせる。
 * @param {string|null} replyToken LINE の返信トークン（あれば無料の返信で送る）
 */
function notifyNewDraft_(inquiry, replyToken) {
  const isFix = Boolean(replyToken);
  const heading = isFix ? '修正した下書きができました' : '新しいお問い合わせの下書きができました';
  try {
    const messages = draftMessages_(inquiry, heading);
    if (replyToken) replyToOwner_(replyToken, messages);
    else pushToOwner_(messages);
  } catch (err) {
    console.error('LINE notify failed', err);
  }
  if (!isFix) {
    try { notifyOwnerByMail_(inquiry, heading); } catch (err) { console.error('mail notify failed', err); }
  }
}

/**
 * 承認された下書きを送る。
 * @return {string} 結果を伝える日本語の文
 */
function sendApprovedDraft_(inquiry) {
  const id = inquiry.get(COL.ID);
  try {
    const body = sendCustomerReply_(inquiry);
    const now = new Date();
    inquiry.set({ [COL.STATUS]: STATUS.SENT, [COL.SENT_AT]: now, [COL.SCHEDULED_AT]: '' });
    appendHistory_(id, now, KIND.SENT, body, String(inquiry.get(COL.DRAFT_JA) || ''), '');
    return id + ' の返信を送信しました（' + formatJst_(now) + '）。';
  } catch (err) {
    console.error('send failed', id, err);
    inquiry.set({ [COL.STATUS]: STATUS.SEND_FAILED });
    return id + ' の返信を送れませんでした。' + String(err).slice(0, 200);
  }
}

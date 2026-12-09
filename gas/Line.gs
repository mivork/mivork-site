/**
 * LINE Messaging API。通知はすべて日本語で、運営者のアカウント（LINE_OWNER_USER_ID）にだけ送る。
 * 無料プランのプッシュ送信は月200通まで。1回のプッシュで複数の吹き出しを送っても1通と数えられ、
 * 運営者の操作への返信（reply）は数えられないため、できるだけ返信で応える。
 */

const LINE_API = 'https://api.line.me/v2/bot/message/';

function textMessage_(text) {
  const s = String(text);
  return { type: 'text', text: s.length > LINE_TEXT_LIMIT ? s.slice(0, LINE_TEXT_LIMIT) + '\n…（続きはスプレッドシートで確認できます）' : s };
}

function pushToOwner_(messages) {
  const to = getProp_(PROP.LINE_OWNER);
  if (!to) throw new Error('LINE_OWNER_USER_ID が設定されていません。');
  lineCall_('push', { to: to, messages: messages.slice(0, 5) }, Utilities.getUuid());
}

function replyToOwner_(replyToken, messages) {
  try {
    lineCall_('reply', { replyToken: replyToken, messages: messages.slice(0, 5) }, '');
  } catch (err) {
    // 返信トークンは短い時間で使えなくなるため、そのときはプッシュで送る
    console.warn('reply failed, falling back to push', err);
    pushToOwner_(messages);
  }
}

function lineCall_(kind, payload, retryKey) {
  const token = getProp_(PROP.LINE_TOKEN);
  if (!token) throw new Error('LINE_CHANNEL_ACCESS_TOKEN が設定されていません。');
  const headers = { Authorization: 'Bearer ' + token };
  if (retryKey) headers['X-Line-Retry-Key'] = retryKey;
  const res = UrlFetchApp.fetch(LINE_API + kind, {
    method: 'post',
    contentType: 'application/json',
    headers: headers,
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
  const status = res.getResponseCode();
  if (status !== 200 && status !== 409) { // 409 は同じ再送キーで送信済み
    throw new Error('LINE API エラー（' + status + '）: ' + res.getContentText().slice(0, 300));
  }
}

/** 下書きの通知（本文の吹き出し＋操作ボタン） */
function draftMessages_(inquiry, heading) {
  const id = inquiry.get(COL.ID);
  const lang = inquiry.get(COL.LANG);
  const v = draftVersion_(inquiry);
  const summary = [
    heading,
    '',
    '受付番号: ' + id,
    'お名前: ' + inquiry.get(COL.NAME) + '（' + (LANG_NAME_JA[lang] || lang) + '）',
    'ご相談: ' + inquiry.get(COL.CATEGORY),
    '',
    '■ お客様の内容（日本語訳）',
    latestCustomerTextJa_(inquiry),
    '',
    '■ 返信の下書き（日本語訳）',
    String(inquiry.get(COL.DRAFT_JA) || inquiry.get(COL.DRAFT)),
  ].join('\n');
  const data = (a) => 'a=' + a + '&id=' + encodeURIComponent(id) + '&v=' + v;
  const buttons = {
    type: 'template',
    altText: id + ' の下書きの承認をお願いします',
    template: {
      type: 'buttons',
      text: id + ' の返信をどうしますか。',
      actions: [
        { type: 'postback', label: '承認してすぐ送信', data: data('send'), displayText: id + ' を承認してすぐ送信' },
        { type: 'datetimepicker', label: '時刻を指定して送信', data: data('schedule'), mode: 'datetime', initial: jstLocal_(nextHour_()), min: jstLocal_(new Date()) },
        { type: 'postback', label: '修正を指示する', data: data('fix'), displayText: id + ' の修正を指示する' },
        { type: 'postback', label: '送る文面（原文）を見る', data: data('original'), displayText: id + ' の原文を見る' },
      ],
    },
  };
  return [textMessage_(summary), buttons];
}

/** LINE の日時選択で使う形（日本時間の yyyy-MM-ddTHH:mm） */
function jstLocal_(date) {
  return Utilities.formatDate(date, TIME_ZONE, "yyyy-MM-dd'T'HH:mm");
}

function nextHour_() {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  return d;
}

/** Cloudflare 側で署名を確かめた LINE のイベントを処理する */
function handleLineEvents_(events) {
  const owner = getProp_(PROP.LINE_OWNER);
  events.forEach((ev) => {
    const userId = ev && ev.source ? ev.source.userId : '';
    // 運営者以外からの操作は受け付けない
    if (!owner || userId !== owner) return;
    try {
      if (ev.type === 'postback') handlePostback_(ev);
      else if (ev.type === 'message' && ev.message && ev.message.type === 'text') handleOwnerText_(ev);
    } catch (err) {
      console.error('line event failed', err);
      if (ev.replyToken) replyToOwner_(ev.replyToken, [textMessage_('処理に失敗しました。' + String(err).slice(0, 200))]);
    }
  });
}

function parseQuery_(s) {
  const out = {};
  String(s || '').split('&').forEach((pair) => {
    const i = pair.indexOf('=');
    if (i > 0) out[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
  });
  return out;
}

function handlePostback_(ev) {
  const q = parseQuery_(ev.postback.data);
  const reply = (text) => replyToOwner_(ev.replyToken, [textMessage_(text)]);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const inquiry = findInquiry_(q.id);
    if (!inquiry) return reply('受付番号 ' + q.id + ' が見つかりません。');
    const status = inquiry.get(COL.STATUS);

    if (q.a === 'original') {
      return reply(q.id + ' の送る文面（原文）\n\n' + inquiry.get(COL.DRAFT));
    }
    if (status === STATUS.SENT) return reply(q.id + ' はすでに送信済みです。');
    if (q.v !== draftVersion_(inquiry)) {
      return reply('この通知の下書きは古くなっています。最新の通知のボタンから操作してください。');
    }
    if (status === STATUS.DRAFTING || status === STATUS.FIXING) {
      return reply(q.id + ' は下書きを作り直しているところです。新しい通知をお待ちください。');
    }

    if (q.a === 'send') {
      return reply(sendApprovedDraft_(inquiry));
    }
    if (q.a === 'schedule') {
      const picked = ev.postback.params && ev.postback.params.datetime;
      const when = picked ? new Date(picked + ':00+09:00') : null;
      if (!when || isNaN(when.getTime()) || when.getTime() <= Date.now()) {
        return reply('指定された時刻はすでに過ぎています。もう一度、先の時刻を選んでください。');
      }
      inquiry.set({ [COL.STATUS]: STATUS.SCHEDULED, [COL.SCHEDULED_AT]: when });
      return reply(q.id + ' の返信を ' + formatJst_(when) + ' に送ります（5分ほど遅れることがあります）。\nすぐ送る場合は、前の通知の「承認してすぐ送信」を押してください。');
    }
    if (q.a === 'fix') {
      inquiry.set({ [COL.STATUS]: STATUS.FIXING });
      CacheService.getScriptCache().put('fix_' + ev.source.userId, q.id, 30 * 60);
      return reply(q.id + ' の修正内容を、次のメッセージで日本語で送ってください（30分以内）。\n例: 納期の話は削って、もう少し短く');
    }
    return reply('この操作には対応していません。');
  } finally {
    lock.releaseLock();
  }
}

/** 運営者が送った文。修正の指示を待っているときだけ使う */
function handleOwnerText_(ev) {
  const cache = CacheService.getScriptCache();
  const key = 'fix_' + ev.source.userId;
  const id = cache.get(key);
  if (!id) {
    replyToOwner_(ev.replyToken, [textMessage_('下書きの承認や修正は、通知のボタンから操作してください。')]);
    return;
  }
  cache.remove(key);
  const inquiry = findInquiry_(id);
  if (!inquiry || inquiry.get(COL.STATUS) !== STATUS.FIXING) {
    replyToOwner_(ev.replyToken, [textMessage_(id + ' は修正を待っていません。')]);
    return;
  }
  const instruction = String(ev.message.text).slice(0, 2000);
  const lang = inquiry.get(COL.LANG) || 'en';
  inquiry.set({ [COL.FIX]: instruction });
  appendHistory_(id, new Date(), KIND.FIX, instruction, '', '');
  try {
    const draft = generateDraft_(draftContext_(inquiry, instruction));
    saveDraft_(inquiry, draft, lang);
    notifyNewDraft_(findInquiry_(id), ev.replyToken);
  } catch (err) {
    // 作り直せなかったときは前の下書きのまま承認待ちに戻す
    inquiry.set({ [COL.STATUS]: STATUS.WAITING });
    replyToOwner_(ev.replyToken, [textMessage_('下書きを作り直せませんでした。前の下書きのままです。\n' + String(err).slice(0, 200))]);
  }
}

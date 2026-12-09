/**
 * Web アプリの入口。Cloudflare Pages Functions からだけ呼ばれる。
 * 受け取る形: { type: 'inquiry' | 'process' | 'line', secret: string, payload: object }
 * GAS はリクエストヘッダーを読めないため、合言葉（GAS_SHARED_SECRET）は本文で受け取る。
 */
function doPost(e) {
  let body;
  try {
    body = JSON.parse(e && e.postData ? e.postData.contents : '');
  } catch (err) {
    return jsonOut_({ ok: false, error: 'bad_request' });
  }
  const expected = getProp_(PROP.SHARED_SECRET);
  if (!expected || !safeEqual_(String(body.secret || ''), expected)) {
    return jsonOut_({ ok: false, error: 'forbidden' });
  }
  try {
    switch (body.type) {
      case 'inquiry':
        return jsonOut_(handleInquiry_(body.payload || {}));
      case 'process':
        processInquiry_(String((body.payload || {}).id || ''));
        return jsonOut_({ ok: true });
      case 'line':
        handleLineEvents_((body.payload || {}).events || []);
        return jsonOut_({ ok: true });
      default:
        return jsonOut_({ ok: false, error: 'unknown_type' });
    }
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return jsonOut_({ ok: false, error: 'server_error' });
  }
}

/** ブラウザで URL を開いたときの表示（動いているかの確認用。中身は返さない） */
function doGet() {
  return ContentService.createTextOutput('Mivork inquiry endpoint').setMimeType(ContentService.MimeType.TEXT);
}

/** @param {Object} obj */
function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** 長さと内容を一定時間で比べる（合言葉の比較用） */
function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * フォームの問い合わせを受け付ける。
 * 記録 → 自動返信 の順に行い、受付番号を返す。AI 下書きは 'process' で別に行う。
 */
function handleInquiry_(payload) {
  const input = sanitizeInquiry_(payload);
  if (!input) return { ok: false, error: 'invalid' };

  const lang = detectLanguage_(input.message, input.pageLang);
  const now = new Date();
  const id = nextInquiryId_(now);

  appendInquiry_({
    id: id,
    receivedAt: now,
    name: input.name,
    email: input.email,
    company: input.company,
    category: input.category,
    lang: lang,
    pageLang: input.pageLang,
    message: input.message,
  });
  appendHistory_(id, now, KIND.RECEIVED, input.message, '', '');

  // 同じアドレスからの連続投稿には自動返信しない（第三者のアドレスを使った迷惑メール対策）
  if (allowAutoReply_(input.email)) {
    try {
      const sent = sendAutoReply_(id, input, lang);
      appendHistory_(id, new Date(), KIND.AUTO_REPLY, sent.body, '', '');
    } catch (err) {
      console.error('auto reply failed', id, err);
      notifyOwnerError_(id, '受付の自動返信メールを送れませんでした。' + String(err));
    }
  } else {
    notifyOwnerError_(id, '同じメールアドレスから短時間に何度も送信があったため、自動返信を送りませんでした。内容をご確認ください。');
  }
  return { ok: true, id: id };
}

/** サイト側と同じ上限で、念のためもう一度確かめる */
function sanitizeInquiry_(p) {
  const clean = (v, max) => String(v == null ? '' : v)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
  const name = clean(p.name, 100);
  const email = clean(p.email, 254);
  const message = clean(p.message, 5000);
  const company = clean(p.company, 100);
  const category = CATEGORY_LABELS[p.category] ? String(p.category) : 'other';
  const pageLang = ['ja', 'en', 'ko'].indexOf(p.lang) >= 0 ? p.lang : 'ja';
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { name, email, message, company, category, pageLang };
}

/** 1つのアドレスにつき24時間で3通まで自動返信する */
function allowAutoReply_(email) {
  const cache = CacheService.getScriptCache();
  const key = 'ar_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email.toLowerCase()));
  const count = Number(cache.get(key) || '0');
  if (count >= 3) return false;
  cache.put(key, String(count + 1), 6 * 60 * 60); // CacheService の上限は6時間
  return true;
}

/** 受付番号 MV-YYYYMMDD-0001 を、同時の受付でも重ならないように作る */
function nextInquiryId_(now) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const day = Utilities.formatDate(now, TIME_ZONE, 'yyyyMMdd');
    const props = PropertiesService.getScriptProperties();
    const key = 'SEQ_' + day;
    const next = Number(props.getProperty(key) || '0') + 1;
    props.setProperty(key, String(next));
    cleanupOldSequences_(props, day);
    return ID_PREFIX + '-' + day + '-' + ('000' + next).slice(-4);
  } finally {
    lock.releaseLock();
  }
}

/** 前日以前の連番は使わないので消す */
function cleanupOldSequences_(props, today) {
  Object.keys(props.getProperties()).forEach((k) => {
    if (k.indexOf('SEQ_') === 0 && k !== 'SEQ_' + today) props.deleteProperty(k);
  });
}

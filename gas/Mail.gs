/**
 * メール。お客様へは判定した言語、運営者へは必ず日本語で送る。
 * 送信は Gmail（1日およそ100通まで）。
 */

const MAIL_TEXT = Object.freeze({
  ja: {
    autoSubject: '【Mivork】お問い合わせを受け付けました',
    replySubject: '【Mivork】お問い合わせへのご返信',
    greeting: (name) => name + ' 様',
    autoBody: (id) => [
      'このたびは Mivork にお問い合わせいただき、ありがとうございます。',
      '以下の内容で受け付けました。受付番号は ' + id + ' です。',
      '',
      '3日以内（日本時間）を目安にご返信します。',
      '個人で運営しているため、ご依頼が重なった場合はお待ちいただくことがあります。',
      'ご返信の作成には AI を利用し、内容は運営者が確認してからお送りします。',
      '',
      'このメールに返信していただくと、同じお問い合わせへの追記として受け付けます。件名の受付番号は消さずにお送りください。',
    ],
    copyHeading: '― お問い合わせ内容 ―',
    footer: ['※このメールにお心当たりがない場合は、お手数ですが破棄してください。'],
  },
  en: {
    autoSubject: 'We have received your inquiry - Mivork',
    replySubject: 'Re: Your inquiry to Mivork',
    greeting: (name) => 'Dear ' + name + ',',
    autoBody: (id) => [
      'Thank you for contacting Mivork.',
      'We have received your inquiry with the details below. Your reference number is ' + id + '.',
      '',
      'We aim to reply within 3 days (Japan Standard Time).',
      'Mivork is run by one person, so replies may take longer when requests overlap.',
      'Our replies are drafted with the help of AI and are checked by the operator before they are sent.',
      '',
      'If you reply to this email, it will be added to the same inquiry. Please keep the reference number in the subject line.',
    ],
    copyHeading: '--- Your inquiry ---',
    footer: ['If you did not send this inquiry, please disregard this email.'],
  },
  ko: {
    autoSubject: '[Mivork] 문의가 접수되었습니다',
    replySubject: '[Mivork] 문의에 대한 답변',
    greeting: (name) => name + ' 님',
    autoBody: (id) => [
      'Mivork에 문의해 주셔서 감사합니다.',
      '아래 내용으로 접수되었습니다. 접수 번호는 ' + id + '입니다.',
      '',
      '3일 이내(일본 시간)를 목표로 답변드리겠습니다.',
      '개인이 운영하고 있어 의뢰가 겹치는 경우 기다리실 수 있습니다.',
      '답변 작성에는 AI를 활용하며, 운영자가 내용을 확인한 후 보내드립니다.',
      '',
      '이 메일에 회신하시면 같은 문의에 대한 추가 내용으로 접수됩니다. 제목의 접수 번호는 지우지 말고 보내 주세요.',
    ],
    copyHeading: '--- 문의 내용 ---',
    footer: ['본인이 보내신 문의가 아니라면 이 메일은 삭제해 주세요.'],
  },
});

function mailText_(lang) {
  return MAIL_TEXT[lang] || MAIL_TEXT.en;
}

/** 件名の最後に受付番号を付ける。お客様の返信をこの番号で見分ける */
function subjectWithId_(subject, id) {
  return subject + ' [' + id + ']';
}

function signature_() {
  return ['', '―', 'Mivork', getProp_(PROP.SITE_URL, DEFAULTS.SITE_URL)].join('\n');
}

/** 受付の自動返信 */
function sendAutoReply_(id, input, lang) {
  const t = mailText_(lang);
  const body = [
    t.greeting(input.name),
    '',
    t.autoBody(id).join('\n'),
    '',
    t.copyHeading,
    categoryLabel_(input.category, lang),
    '',
    input.message,
    '',
    t.footer.join('\n'),
    signature_(),
  ].join('\n');
  sendMail_(input.email, subjectWithId_(t.autoSubject, id), body);
  return { body: body };
}

/** 承認された下書きをお客様に送る */
function sendCustomerReply_(inquiry) {
  const lang = inquiry.get(COL.LANG) || 'en';
  const t = mailText_(lang);
  const id = inquiry.get(COL.ID);
  const body = [String(inquiry.get(COL.DRAFT)).trim(), signature_()].join('\n');
  sendMail_(inquiry.get(COL.EMAIL), subjectWithId_(t.replySubject, id), body);
  return body;
}

function sendMail_(to, subject, body) {
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('今日のメール送信の上限に達しました。');
  GmailApp.sendEmail(to, subject, body, { name: SENDER_NAME });
}

/** 運営者への日本語の通知（下書きができたとき） */
function notifyOwnerByMail_(inquiry, heading) {
  const id = inquiry.get(COL.ID);
  const lang = inquiry.get(COL.LANG);
  const lines = [
    heading,
    '',
    '受付番号: ' + id,
    'お名前: ' + inquiry.get(COL.NAME),
    'メール: ' + inquiry.get(COL.EMAIL),
    '会社・団体名: ' + (inquiry.get(COL.COMPANY) || 'なし'),
    'ご相談の種類: ' + inquiry.get(COL.CATEGORY),
    '判定した言語: ' + (LANG_NAME_JA[lang] || lang),
    '',
    '■ 最新の内容（日本語訳）',
    latestCustomerTextJa_(inquiry),
    '',
    '■ AI の下書き（日本語訳）',
    String(inquiry.get(COL.DRAFT_JA) || inquiry.get(COL.DRAFT)),
  ];
  if (lang !== 'ja') {
    lines.push('', '■ AI の下書き（' + LANG_NAME_JA[lang] + 'の原文。この文面がお客様に届きます）', String(inquiry.get(COL.DRAFT)));
  }
  lines.push(
    '',
    '承認・時刻指定・修正の指示は LINE から行ってください。このメールに返信しても操作にはなりません。',
    'スプレッドシート: ' + spreadsheetUrl_());
  sendOwnerMail_('【Mivork】' + heading + ' [' + id + ']', lines.join('\n'));
}

/** 運営者へのエラー通知（メールと LINE） */
function notifyOwnerError_(id, message) {
  const text = '【要確認】' + (id ? '受付番号 ' + id + '\n' : '') + message;
  try { sendOwnerMail_('【Mivork】要確認' + (id ? ' [' + id + ']' : ''), text + '\n\nスプレッドシート: ' + spreadsheetUrl_()); } catch (err) { console.error(err); }
  try { pushToOwner_([textMessage_(text)]); } catch (err) { console.error(err); }
}

function sendOwnerMail_(subject, body) {
  const remaining = MailApp.getRemainingDailyQuota();
  if (remaining < 1) return;
  if (remaining < MAIL_QUOTA_WARNING) body += '\n\n（今日のメール送信の残りが ' + remaining + ' 通です）';
  GmailApp.sendEmail(ownerEmail_(), subject, body, { name: SENDER_NAME + ' 通知' });
}

/**
 * お客様からの返信メールを取り込む（5分ごとの定期実行から呼ぶ）。
 * 件名の受付番号と、登録されたメールアドレスが両方一致したものだけを受け付ける。
 */
function collectCustomerReplies_() {
  const threads = GmailApp.search('subject:"' + ID_PREFIX + '-" newer_than:14d -from:me', 0, 30);
  if (!threads.length) return;
  const known = knownMessageIds_();
  const me = ownerEmail_().toLowerCase();
  threads.forEach((thread) => {
    thread.getMessages().forEach((msg) => {
      const messageId = msg.getId();
      if (known[messageId]) return;
      const match = ID_PATTERN.exec(msg.getSubject());
      if (!match) return;
      const inquiry = findInquiry_(match[1]);
      if (!inquiry) return;
      const from = extractAddress_(msg.getFrom());
      if (from === me || from !== String(inquiry.get(COL.EMAIL)).toLowerCase()) return;
      const text = stripQuoted_(msg.getPlainBody()).slice(0, 5000);
      const lang = inquiry.get(COL.LANG);
      appendHistory_(inquiry.get(COL.ID), msg.getDate(), KIND.CUSTOMER_REPLY, text, toJapanese_(text, lang), messageId);
      known[messageId] = true;
      inquiry.set({ [COL.STATUS]: STATUS.DRAFTING, [COL.SCHEDULED_AT]: '' });
      processInquiry_(inquiry.get(COL.ID));
    });
  });
}

function extractAddress_(from) {
  const m = /<([^>]+)>/.exec(from);
  return (m ? m[1] : from).trim().toLowerCase();
}

/** 返信メールの引用部分（「>」で始まる行や「On ... wrote:」以降）を取り除く */
function stripQuoted_(body) {
  const lines = String(body).split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    if (/^\s*>/.test(line)) break;
    if (/^(On .+wrote:|.+님이 작성:|.+さんは書きました:|\d{4}年\d{1,2}月\d{1,2}日.+:)\s*$/.test(line.trim())) break;
    out.push(line);
  }
  return out.join('\n').trim();
}

/**
 * 5分ごとの定期実行（Setup.gs の installTrigger で登録する）。
 * 1. 予約時刻になった返信を送る
 * 2. 下書きができていない問い合わせを作り直す
 * 3. お客様からの返信メールを取り込む
 */
function runScheduledJobs() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return; // 前の実行が続いていれば今回は休む
  try {
    sendDueReplies_();
  } catch (err) {
    console.error('sendDueReplies failed', err);
  } finally {
    lock.releaseLock();
  }
  try { retryDrafts_(); } catch (err) { console.error('retryDrafts failed', err); }
  try { collectCustomerReplies_(); } catch (err) { console.error('collectCustomerReplies failed', err); }
  try { recoverStaleFixes_(); } catch (err) { console.error('recoverStaleFixes failed', err); }
}

function sendDueReplies_() {
  const now = Date.now();
  inquiriesWithStatus_([STATUS.SCHEDULED]).forEach((inquiry) => {
    const at = inquiry.get(COL.SCHEDULED_AT);
    if (!(at instanceof Date) || at.getTime() > now) return;
    const result = sendApprovedDraft_(inquiry);
    // プッシュの回数を節約するため、予約送信の結果はメールで知らせる。失敗したときだけ LINE でも知らせる
    if (inquiry.get(COL.STATUS) === STATUS.SENT) {
      try { sendOwnerMail_('【Mivork】予約した返信を送信しました [' + inquiry.get(COL.ID) + ']', result); } catch (err) { console.error(err); }
    } else {
      notifyOwnerError_(inquiry.get(COL.ID), '予約した返信を送れませんでした。\n' + result);
    }
  });
}

function retryDrafts_() {
  const now = Date.now();
  inquiriesWithStatus_([STATUS.DRAFTING]).forEach((inquiry) => {
    const updated = inquiry.get(COL.UPDATED_AT);
    if (updated instanceof Date && now - updated.getTime() < RETRY_AFTER_MS) return;
    processInquiry_(inquiry.get(COL.ID));
  });
}

/** 修正の指示を30分待っても届かなかったものは、承認待ちに戻す */
function recoverStaleFixes_() {
  const now = Date.now();
  inquiriesWithStatus_([STATUS.FIXING]).forEach((inquiry) => {
    const updated = inquiry.get(COL.UPDATED_AT);
    if (updated instanceof Date && now - updated.getTime() > 30 * 60 * 1000) {
      inquiry.set({ [COL.STATUS]: STATUS.WAITING });
    }
  });
}

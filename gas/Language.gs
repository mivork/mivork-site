/**
 * 言語の判定と翻訳。外部の有料 API は使わない。
 * 判定は文字の種類を数える自作の方法、翻訳は GAS に組み込みの LanguageApp（無料）を使う。
 */

/**
 * @param {string} text お客様が書いた本文
 * @param {string} pageLang フォームを送ったページの言語（ja / en / ko）
 * @return {'ja'|'en'|'ko'}
 */
function detectLanguage_(text, pageLang) {
  let hangul = 0, kana = 0, han = 0, latin = 0;
  for (const ch of String(text)) {
    const c = ch.codePointAt(0);
    if ((c >= 0xac00 && c <= 0xd7a3) || (c >= 0x1100 && c <= 0x11ff) || (c >= 0x3130 && c <= 0x318f)) hangul++;
    else if ((c >= 0x3040 && c <= 0x30ff) || (c >= 0x31f0 && c <= 0x31ff) || (c >= 0xff66 && c <= 0xff9d)) kana++;
    else if (c >= 0x4e00 && c <= 0x9fff) han++;
    else if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || (c >= 0xc0 && c <= 0x24f)) latin++;
  }
  const fallback = ['ja', 'en', 'ko'].indexOf(pageLang) >= 0 ? pageLang : 'en';
  // 仮名とハングルは、それぞれの言語にしか出てこない
  if (hangul > 0 && hangul >= kana) return 'ko';
  if (kana > 0) return 'ja';
  // 漢字だけの短い文は日本語とみなす（中国語は受け付け言語に入っていない）
  if (han > 0 && han >= latin) return 'ja';
  if (latin > 0) return fallback === 'ja' || fallback === 'ko' ? 'en' : fallback;
  return fallback;
}

/**
 * 日本語に訳す。日本語ならそのまま返す。失敗したら空文字を返す（翻訳がなくても処理は続ける）。
 * @param {string} text @param {string} from
 */
function toJapanese_(text, from) {
  if (!text || from === 'ja') return text || '';
  return translateSafe_(text, from, 'ja');
}

/** @param {string} text @param {string} from @param {string} to */
function translateSafe_(text, from, to) {
  if (!text || from === to) return text || '';
  try {
    return LanguageApp.translate(text, from, to);
  } catch (err) {
    console.error('translate failed', err);
    return '';
  }
}

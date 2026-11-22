/* =========================================================
   sender.js ― 先生のスプレッドシート（GAS）へ記録を送る
   ---------------------------------------------------------
   しくみ：
     ゲーム（GitHub Pages） ──GET──> GAS のウェブアプリ ──> スプレッドシートに1行追加
   ・URL の後ろに ?game=inscribed&className=… のように情報をつけて送る
   ・GAS の返事（{"status":"ok"} など）を読んで、本当に記録されたか確かめる
   ・混んでいて失敗したら、少し待って自動でやり直す（最大4回）
   ・同じ記録には同じ送信ID（rid）をつけるので、やり直しても2行にはならない
   ・名前は送らない（クラスと出席番号だけ）
========================================================= */
const SEND_TRIES = 4;            // 何回まで送ってみるか
const SEND_FIRST_WAIT_MS = 3000; // 最初に 0〜3秒 ランダムに待つ（全員が同時に押しても送信がばらける）

const wait = ms => new Promise(r => setTimeout(r, ms));

// 1回だけ送る。返り値 'ok' / 'invalid'（値がおかしい：やり直しても無駄） / 'retry'（もう一度試す）
async function sendOnce(url) {
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
    if (!res.ok) return 'retry';
    const data = await res.json();
    if (data.status === 'ok') return 'ok';
    if (data.reason === 'invalid') return 'invalid';
    return 'retry';   // busy（混んでいる）・server（GAS 側のエラー）
  } catch (e) {
    return 'retry';   // 通信エラー・返事が JSON でない（GAS の同時実行が多すぎるときなど）
  }
}

// onStatus(メッセージ) で途中経過を画面に出せる
async function sendResult(rec, profile, onStatus = () => {}) {
  if (!CONFIG.GAS_URL) return { ok: false, reason: 'nourl' };

  const params = new URLSearchParams({
    game:      CONFIG.GAME_ID,
    rid:       rec.rid,
    className: profile.className || '',
    number:    profile.number || '',
    level:     rec.level,
    correct:   rec.correct,
    total:     rec.total,
    rate:      rec.rate,
    usedSec:   rec.usedSec,
    timeout:   rec.timeout,
    rank:      rec.rank,
    maxStreak: rec.maxStreak,
    // 間違えた種類（例：'接弦定理(2) / 弧の長さと円周角の比(1)'）
    weak: Object.entries(rec.byType)
      .filter(([, [ok, n]]) => ok < n)
      .map(([k, [ok, n]]) => `${TYPES[k].name}(${n - ok})`)
      .join(' / '),
  });
  const url = `${CONFIG.GAS_URL}?${params.toString()}`;

  await wait(Math.random() * SEND_FIRST_WAIT_MS);
  for (let i = 1; i <= SEND_TRIES; i++) {
    const r = await sendOnce(url);
    if (r === 'ok') return { ok: true };
    if (r === 'invalid') return { ok: false, reason: 'invalid' };
    if (i < SEND_TRIES) {
      onStatus(`混んでいるので、もう一度送っています…（${i + 1}/${SEND_TRIES}回目）`);
      await wait(2000 * 2 ** (i - 1) + Math.random() * 2000);   // 2秒・4秒・8秒 ＋ ばらつき
    }
  }
  return { ok: false, reason: 'network' };
}

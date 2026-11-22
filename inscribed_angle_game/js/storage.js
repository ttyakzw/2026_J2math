/* =========================================================
   storage.js ― この端末のブラウザに記録を保存する
   ---------------------------------------------------------
   localStorage は「ブラウザの中の小さなデータベース」です。
   ・キー（名前）と 値（文字列）の組で保存する
   ・オブジェクトは JSON.stringify で文字列にして保存し、
     読むときに JSON.parse でオブジェクトにもどす
   ・同じ端末・同じブラウザでしか見えない（先生には届かない）

   保存するデータの形（スキーマ）
   {
     profile: { className: '2年A組', number: '12' },
     history: [   ← 1回のトライアルが1件（1行）
       { id, rid, date, level, correct, total, rate, usedSec,
         timeout, rank, maxStreak,
         byType: { center: [正解数, 出題数], ... },
         sent: false }
     ]
   }
   くわしくは docs/データ設計.md を見てください。
========================================================= */
const Store = {
  load() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return { profile: data.profile || { className: '', number: '' }, history: data.history || [] };
    } catch (e) {
      return { profile: { className: '', number: '' }, history: [] };
    }
  },

  save(data) {
    try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* 保存できない環境では何もしない */ }
  },

  saveProfile(className, number) {
    const d = this.load();
    d.profile = { className, number };
    this.save(d);
  },

  // 1回分の記録を追加して、その記録を返す
  addRecord(rec) {
    const d = this.load();
    rec.id = Date.now().toString(36);   // かんたんな通し番号
    // 送信ID：先生のシートで同じ記録が2行にならないように使う（ほかの生徒とかぶらないようにランダムな文字を足す）
    rec.rid = rec.id + Math.random().toString(36).slice(2, 10);
    rec.sent = false;
    d.history.push(rec);
    if (d.history.length > 200) d.history = d.history.slice(-200);  // 古いものから捨てる
    this.save(d);
    return rec;
  },

  markSent(id) {
    const d = this.load();
    const r = d.history.find(h => h.id === id);
    if (r) { r.sent = true; this.save(d); }
  },

  // 種類ごとの累計 { center: [正解, 出題], ... }
  totalsByType() {
    const t = {};
    this.load().history.forEach(h => {
      Object.entries(h.byType || {}).forEach(([k, [ok, n]]) => {
        t[k] = t[k] || [0, 0];
        t[k][0] += ok; t[k][1] += n;
      });
    });
    return t;
  },

  clearHistory() {
    const d = this.load();
    d.history = [];
    this.save(d);
  },
};

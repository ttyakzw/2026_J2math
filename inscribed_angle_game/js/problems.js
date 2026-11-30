/* =========================================================
   problems.js ― 問題をランダムに作る
   ---------------------------------------------------------
   1つの問題は、次の形のオブジェクト（データのかたまり）です。
   {
     type:   'center',          // 問題の種類（TYPES のキー）
     text:   '問題文',
     fig:    '<svg>…</svg>',    // 図
     answer: 65,                // 正しい ∠x（度）
     hint:   'ヒント',
     steps:  ['解説1', '解説2'] // 解説（順番に表示）
   }
   図は「答えに合うように点の位置を計算して」描いているので、
   どの問題も見た目と数値がだいたい一致します。
========================================================= */

// ---- 小さな道具 ----
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;                // 最大公約数（比を約分した形にするため）
const arc = s => `<span class="arcname">${s}</span>`;   // 弧の記号（上に弧の線がつく）

/* ---------------------------------------------------------
   問題の種類と、授業プリントの対応
   （結果画面の「プリント No. 表」と「復習ガイド」に使います）
   nos ＝ その種類を復習するときに見るプリントの番号
   練習の番号はプリント（練習101〜）に合わせてあります
--------------------------------------------------------- */
const TYPES = {
  center:   { name: '円周角と中心角',       nos: [2, 3], review: 'No.2 円周角の定理1 ／ No.3 練習105(2)(3)' },
  same:     { name: '同じ弧に対する円周角', nos: [2, 3], review: 'No.2 円周角の定理1(ii) ／ No.3 練習104(1)(2)' },
  diameter: { name: '直径に対する円周角',   nos: [3],    review: 'No.3 半円の円周角 ／ 練習104(3)・練習105(5)(6)' },
  minor:    { name: '反対側の弧の円周角',   nos: [3],    review: 'No.3 練習105(1)' },
  ratio:    { name: '弧の長さと円周角の比', nos: [4],    review: 'No.4 円周角の定理2 ／ 練習107・練習108' },
  equal:    { name: '円周を等分した点',     nos: [4],    review: 'No.4 練習109(2)' },
  chord:    { name: '交わる弦と円周角',     nos: [3, 6], review: 'No.3 練習105(4) ／ No.6 練習113' },
  cyclic:   { name: '円に内接する四角形',   nos: [7],    review: 'No.7 円に内接する四角形 ／ 練習116' },
  tangent:  { name: '接弦定理',             nos: [12],   review: 'No.12 接弦定理 ／ No.13 練習205〜207' },
};

/* 授業プリントの番号とテーマ（結果画面の No. 表に出す） */
const PRINTS = {
  1: '円の定義・中心角・弧と弦',
  2: '円周角の定理1',
  3: '半円の円周角',
  4: '円周角の定理2',
  5: '円の内部と外部',
  6: '共円条件1',
  7: '円に内接する四角形',
  8: '三角形の相似と円',
  9: '共円条件2',
  12: '接弦定理',
};

/* =========================================================
   問題の作り方（1）中心角・同じ弧・直径
========================================================= */

// 円周角と中心角：基本（50%）、2つの円周角の和（25%）、三角形と組み合わせ（25%）
function genCenter() {
  const r = Math.random();
  if (r < 0.25) return genCenterSum();
  if (r < 0.5) return genCenterTri();
  return genCenterBasic();
}

// 2つの円周角から中心角を求める（∠AOC ＝ 2∠APB ＋ 2∠BQC）
function genCenterSum() {
  const a = rnd(20, 40), b = rnd(20, 40), m = 270 + rnd(-8, 8);
  const A = onCircle(m - 2 * a), B = onCircle(m), C = onCircle(m + 2 * b);
  const P = onCircle(rnd(112, 128)), Q = onCircle(rnd(52, 68));
  const F = new Figure().circle().center(0, -14);
  F.seg(P, A).seg(P, B).seg(Q, B).seg(Q, C).seg(F.O, A).seg(F.O, C);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(P, 'P').label(Q, 'Q');
  F.angle(P, A, B, `${a}°`, { r: 30 });
  F.angle(Q, B, C, `${b}°`, { r: 30 });
  F.angle(F.O, A, C, 'x', { q: true, r: 20 });
  const ans = 2 * (a + b);
  return {
    type: 'center', answer: ans, fig: F.svg('円Oの周上の点A,B,C,P,Q。PからA,Bへ、QからB,Cへ線分。OからA,Cへ半径'),
    text: `O は円の中心です。∠APB ＝ ${a}°、∠BQC ＝ ${b}° のとき、∠x（∠AOC）の大きさを求めよう。`,
    hint: '補助線 OB をひいて、∠AOC を ∠AOB と ∠BOC に分けて考えよう。',
    steps: [
      '補助線 OB をひく',
      `∠AOB は ${arc('AB')} に対する中心角なので　∠AOB ＝ ${a} × 2 ＝ ${2 * a}°`,
      `∠BOC は ${arc('BC')} に対する中心角なので　∠BOC ＝ ${b} × 2 ＝ ${2 * b}°`,
      `x ＝ ${2 * a} ＋ ${2 * b} ＝ <b>${ans}°</b>`,
    ],
  };
}

// 中心角と三角形の角を組み合わせる（弦ACと半径OBの交点D）
function genCenterTri() {
  let a, b;
  do { b = rnd(52, 68); a = rnd(22, 50); } while (b - a < 12);
  const tB = 250;
  const A = onCircle(tB - (180 - 2 * b)), B = onCircle(tB), C = onCircle(tB + 2 * a);
  const F = new Figure().circle().center(0, -14);
  const D = intersect(A, C, F.O, B);
  F.seg(A, C).seg(F.O, B).seg(F.O, C).seg(A, B);
  F.label(A, 'A').label(B, 'B').label(C, 'C');
  F.text(vAdd(D, vMul(vNrm(vSub(vAdd(B, C), vMul(D, 2))), 16)), 'D');
  F.angle(D, A, F.O, `${a + b}°`, { r: 14, gap: 18 });
  F.angle(B, A, F.O, `${b}°`, { r: 24, gap: 13 });
  F.angle(C, F.O, A, 'x', { q: true, r: 36 });
  const ans = b - a;
  return {
    type: 'center', answer: ans, fig: F.svg('円Oの周上の点A,B,C。弦ACと半径OBが点Dで交わる'),
    text: `O は円の中心で、弦 AC と半径 OB が点 D で交わっています。∠ADO ＝ ${a + b}°、∠ABO ＝ ${b}° のとき、∠x（∠OCA）の大きさを求めよう。`,
    hint: 'まず △ABD で ∠BAC を求めよう。∠BAC と ∠BOC は、同じ弧に対する円周角と中心角だよ。',
    steps: [
      `∠ADO は △ABD の外角なので　∠BAC ＝ ${a + b} − ${b} ＝ ${a}°`,
      `∠BAC は ${arc('BC')} に対する円周角なので　∠BOC ＝ ${a} × 2 ＝ ${2 * a}°`,
      `∠ODC ＝ ∠ADB ＝ 180 − ${a + b} ＝ ${180 - a - b}°（対頂角）`,
      `△ODC の内角の和より　x ＝ 180 − ${2 * a} − ${180 - a - b} ＝ <b>${ans}°</b>`,
    ],
  };
}

// 円周角と中心角（∠APB ＝ ½∠AOB）
function genCenterBasic() {
  const a = pick([60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160]);  // ∠AOB
  const A = onCircle(270 - a / 2), B = onCircle(270 + a / 2), P = onCircle(90 + rnd(-35, 35));
  const F = new Figure().circle().center(0, -14);
  F.seg(F.O, A).seg(F.O, B).seg(P, A).seg(P, B);
  F.label(A, 'A').label(B, 'B').label(P, 'P');
  const askP = Math.random() < 0.6;
  F.angle(F.O, A, B, askP ? `${a}°` : 'x', { q: !askP, r: 20 });
  F.angle(P, A, B, askP ? 'x' : `${a / 2}°`, { q: askP, r: 26 });
  const fig = F.svg('円Oの弦ABと中心O、円周上の点P');
  if (askP) return {
    type: 'center', fig, answer: a / 2,
    text: `O は円の中心です。∠AOB ＝ ${a}° のとき、∠x（∠APB）の大きさを求めよう。`,
    hint: '1つの弧に対する円周角は、その弧に対する中心角の半分。',
    steps: [`∠APB と ∠AOB は、どちらも ${arc('AB')} に対する角`, `円周角は中心角の半分なので　x ＝ ${a} ÷ 2 ＝ <b>${a / 2}°</b>`],
  };
  return {
    type: 'center', fig, answer: a,
    text: `O は円の中心です。∠APB ＝ ${a / 2}° のとき、∠x（∠AOB）の大きさを求めよう。`,
    hint: '中心角は、同じ弧に対する円周角の2倍。',
    steps: [`∠APB と ∠AOB は、どちらも ${arc('AB')} に対する角`, `中心角は円周角の2倍なので　x ＝ ${a / 2} × 2 ＝ <b>${a}°</b>`],
  };
}

// 同じ弧に対する円周角：基本（60%）、円の外で交わる直線と組み合わせ（40%）
function genSame() {
  return Math.random() < 0.4 ? genSameOut() : genSameBasic();
}

// 直線 AD と BC が円の外の点 P で交わる（△DBP の外角）
function genSameOut() {
  let b, c, A, B, C, D, P;
  for (;;) {
    b = rnd(20, 35); c = rnd(45, 70);
    if (c - b < 15) continue;
    const tA = rnd(110, 130), tC = rnd(300, 320);
    if (tC - (tA + 2 * c) < 50) continue;   // B と C が近すぎると角の印が重なる
    A = onCircle(tA); B = onCircle(tA + 2 * c); C = onCircle(tC); D = onCircle(tC + 2 * b);
    P = intersect(A, D, B, C);
    if (P.x > C.x + 20 && P.x < 420 && P.y > 40 && P.y < FIG.H - 40) break;
  }
  const F = new Figure().circle().view(16, 16, Math.max(FIG.W, P.x + 28) - 16, FIG.H - 32);
  F.seg(A, P).seg(B, P).seg(B, D).seg(A, C);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(D, 'D');
  F.text(vAdd(P, V2(14, 0)), 'P');
  F.angle(B, D, C, `${b}°`, { r: 46 });
  F.angle(C, B, A, `${c}°`, { r: 20, gap: 13 });
  F.angle(P, A, B, 'x', { q: true, r: 34 });
  const ans = c - b;
  return {
    type: 'same', answer: ans, fig: F.svg('円周上の4点A,B,C,D。直線ADとBCが円の外の点Pで交わる'),
    text: `4点 A, B, C, D は円周上にあり、直線 AD と BC は点 P で交わっています。∠DBC ＝ ${b}°、∠ACB ＝ ${c}° のとき、∠x（∠APB）の大きさを求めよう。`,
    hint: '∠ACB と同じ弧に対する円周角を探そう。そのあと △DBP の外角を考えよう。',
    steps: [
      `∠ADB と ∠ACB は、どちらも ${arc('AB')} に対する円周角なので　∠ADB ＝ ${c}°`,
      '∠ADB は △DBP の外角なので　∠ADB ＝ ∠DBP ＋ ∠DPB',
      `x ＝ ${c} − ${b} ＝ <b>${ans}°</b>`,
    ],
  };
}

// 同じ弧に対する円周角は等しい
function genSameBasic() {
  const b = rnd(25, 70);
  const A = onCircle(270 - b), B = onCircle(270 + b);
  const P = onCircle(90 + rnd(25, 55)), Q = onCircle(90 - rnd(25, 55));
  const F = new Figure().circle();
  F.seg(P, A).seg(P, B).seg(Q, A).seg(Q, B);
  F.label(A, 'A').label(B, 'B').label(P, 'P').label(Q, 'Q');
  F.angle(P, A, B, `${b}°`, { r: 26 });
  F.angle(Q, A, B, 'x', { q: true, r: 26 });
  return {
    type: 'same', answer: b, fig: F.svg('円周上の4点A,B,P,Q。PとQからAとBに線が引かれている'),
    text: `∠APB ＝ ${b}° のとき、∠x（∠AQB）の大きさを求めよう。`,
    hint: '∠APB と ∠AQB は、どちらもどの弧に対する円周角かな？',
    steps: [`∠APB と ∠AQB は、どちらも ${arc('AB')} に対する円周角`, `同じ弧に対する円周角は等しいので　<b>x ＝ ${b}°</b>`],
  };
}

// 直径に対する円周角は 90°
function genDiameter() {
  if (Math.random() < 0.34) return genDiameterSame();
  const th = pick([40, 50, 60, 70, 80, 100, 110, 120, 130, 140]) + pick([0, 2, 4, 6]);
  const h = th / 2;
  if (Math.random() < 0.5) {
    // BC が直径。∠ABC が分かっていて ∠ACB を求める
    const B = onCircle(180), C = onCircle(0), A = onCircle(th);
    const F = new Figure().circle().center(0, 14);
    F.poly([A, B, C]); F.label(A, 'A').label(B, 'B').label(C, 'C');
    F.angle(B, A, C, `${h}°`, { r: 28 });
    F.angle(C, A, B, 'x', { q: true, r: 28 });
    return {
      type: 'diameter', answer: 90 - h, fig: F.svg('BCが円Oの直径。円周上の点Aと三角形ABC'),
      text: `BC は円 O の直径です。∠ABC ＝ ${h}° のとき、∠x（∠ACB）の大きさを求めよう。`,
      hint: '直径に対する円周角は何度？ そのあと三角形の内角の和を使おう。',
      steps: ['BC は直径なので、半円の弧に対する円周角　∠BAC ＝ 90°', `△ABC の内角の和より　x ＝ 180 − 90 − ${h} ＝ <b>${90 - h}°</b>`],
    };
  }
  // AB が直径。C は上側、D は下側。∠CAB から ∠ADC を求める
  const A = onCircle(180), B = onCircle(0), C = onCircle(th), D = onCircle(rnd(225, 315));
  const F = new Figure().circle().center(0, -14);
  F.seg(A, B).seg(A, C).seg(C, B).seg(A, D).seg(D, C);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(D, 'D');
  F.angle(A, C, B, `${h}°`, { r: 34 });
  F.angle(D, A, C, 'x', { q: true, r: 24 });
  return {
    type: 'diameter', answer: 90 - h, fig: F.svg('ABが円Oの直径。上側に点C、下側に点D'),
    text: `AB は円 O の直径です。∠CAB ＝ ${h}° のとき、∠x（∠ADC）の大きさを求めよう。`,
    hint: `まず ∠ACB を考えよう。∠ADC と同じ弧に対する円周角はどれ？`,
    steps: ['AB は直径なので　∠ACB ＝ 90°', `△ABC で　∠ABC ＝ 180 − 90 − ${h} ＝ ${90 - h}°`, `∠ADC と ∠ABC は、どちらも ${arc('AC')} に対する円周角なので　<b>x ＝ ${90 - h}°</b>`],
  };
}

// AC が直径。∠BDC（＝∠BAC）から ∠ACB を求める
function genDiameterSame() {
  let d, tA, tD;
  // BD が中心 O の近くを通らないようにする（B と D が直径の両はしに近いと O の文字と重なる）
  do { d = rnd(40, 70); tA = 150 + rnd(-10, 10); tD = rnd(45, 80); }
  while (Math.abs(tA + 180 - 2 * d - tD - 180) < 25);
  const tC = tA + 180;
  const A = onCircle(tA), C = onCircle(tC), B = onCircle(tC - 2 * d), D = onCircle(tD);
  const F = new Figure().circle().center(0, -15);
  F.seg(A, C).poly([A, B, C, D]).seg(B, D);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(D, 'D');
  F.angle(D, B, C, `${d}°`, { r: 30 });
  F.angle(C, A, B, 'x', { q: true, r: 30 });
  return {
    type: 'diameter', answer: 90 - d, fig: F.svg('ACが円Oの直径。円周上の点B,Dと四角形ABCD'),
    text: `AC は円 O の直径です。∠BDC ＝ ${d}° のとき、∠x（∠ACB）の大きさを求めよう。`,
    hint: '∠BDC と同じ弧に対する円周角はどれ？ 直径に対する円周角も使おう。',
    steps: [
      `∠BAC と ∠BDC は、どちらも ${arc('BC')} に対する円周角なので　∠BAC ＝ ${d}°`,
      'AC は直径なので　∠ABC ＝ 90°',
      `△ABC の内角の和より　x ＝ 180 − 90 − ${d} ＝ <b>${90 - d}°</b>`,
    ],
  };
}

/* =========================================================
   問題の作り方（2）反対側の弧・弧の比・等分・交わる弦
========================================================= */

// P が短いほうの弧の上にある（∠APB ＝ (360 − ∠AOB) ÷ 2）
function genMinor() {
  const a = pick([80, 90, 100, 110, 120, 130, 140, 150, 160]);
  const P = onCircle(90), A = onCircle(90 + a / 2), B = onCircle(90 - a / 2);
  const F = new Figure().circle().center(0, 16);
  F.seg(P, A).seg(P, B).seg(F.O, A).seg(F.O, B);
  F.label(P, 'P').label(A, 'A').label(B, 'B');
  F.angle(F.O, A, B, `${a}°`, { r: 20 });
  F.angle(P, A, B, 'x', { q: true, r: 20 });
  const ans = 180 - a / 2;
  return {
    type: 'minor', answer: ans, fig: F.svg('円Oの中心角AOBと、短いほうの弧の上の点P'),
    text: `O は円の中心です。∠AOB ＝ ${a}° のとき、∠x（∠APB）の大きさを求めよう。`,
    hint: `∠APB は、P をふくまない ${arc('AB')}（下側の大きい弧）に対する円周角だよ。`,
    steps: [`∠APB は、P をふくまない ${arc('AB')} に対する円周角`, `その弧に対する中心角は　360 − ${a} ＝ ${360 - a}°`, `x ＝ ${360 - a} ÷ 2 ＝ <b>${ans}°</b>`],
  };
}

// 弧の長さと円周角は比例する
function genRatio() {
  if (Math.random() < 0.5) {
    // 弧AB : 弧BC : 弧CA ＝ p : q : r から三角形の角を求める
    let p, q, r;
    // 比は約分した形（2:4:6 ではなく 1:2:3）だけを使う
    do { p = rnd(1, 6); q = rnd(1, 6); r = rnd(1, 6); } while (180 % (p + q + r) !== 0 || (p === q && q === r) || gcd(gcd(p, q), r) !== 1);
    const s = p + q + r, a0 = 90 + rnd(-30, 30);
    const A = onCircle(a0), B = onCircle(a0 + 360 * p / s), C = onCircle(a0 + 360 * (p + q) / s);
    const F = new Figure().circle();
    F.poly([A, B, C]); F.label(A, 'A').label(B, 'B').label(C, 'C');
    const which = pick(['A', 'B', 'C']);
    const info = {
      A: { at: A, s1: B, s2: C, arcN: 'BC', k: q },
      B: { at: B, s1: A, s2: C, arcN: 'CA', k: r },
      C: { at: C, s1: A, s2: B, arcN: 'AB', k: p },
    }[which];
    F.angle(info.at, info.s1, info.s2, 'x', { q: true, r: 24 });
    const ans = 180 * info.k / s;
    return {
      type: 'ratio', answer: ans, fig: F.svg('円に内接する三角形ABC'),
      text: `${arc('AB')} : ${arc('BC')} : ${arc('CA')} ＝ ${p} : ${q} : ${r} のとき、∠x（∠${which}）の大きさを求めよう。`,
      hint: '三角形の3つの角は、それぞれ向かい合う弧に対する円周角。円周角は弧の長さに比例する。',
      steps: [`∠${which} は ${arc(info.arcN)} に対する円周角`, `3つの角の和 180° を ${p} : ${q} : ${r} に分ける`, `x ＝ 180 × ${info.k}/${s} ＝ <b>${ans}°</b>`],
    };
  }
  // ∠BAC と 弧BC : 弧CD から ∠CAD を求める
  let m, n, a, x;
  do { m = rnd(1, 4); n = rnd(1, 4); a = rnd(20, 60); x = a * n / m; }
  while (m === n || gcd(m, n) !== 1 || !Number.isInteger(x) || x < 15 || x > 70 || a + x > 110);
  const A = onCircle(100), B = onCircle(200), C = onCircle(200 + 2 * a), D = onCircle(200 + 2 * a + 2 * x);
  const F = new Figure().circle();
  F.seg(A, B).seg(A, C).seg(A, D);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(D, 'D');
  F.angle(A, B, C, `${a}°`, { r: 30 });
  F.angle(A, C, D, 'x', { q: true, r: 46 });
  return {
    type: 'ratio', answer: x, fig: F.svg('円周上の点A,B,C,D。AからB,C,Dに線分'),
    text: `${arc('BC')} : ${arc('CD')} ＝ ${m} : ${n}、∠BAC ＝ ${a}° のとき、∠x（∠CAD）の大きさを求めよう。`,
    hint: '円周角の大きさは、弧の長さに比例する。',
    steps: [`∠BAC は ${arc('BC')}、∠CAD は ${arc('CD')} に対する円周角`, `円周角は弧の長さに比例するので　${a} : x ＝ ${m} : ${n}`, `x ＝ ${a} × ${n}/${m} ＝ <b>${x}°</b>`],
  };
}

// 円周を n 等分した点
function genEqual() {
  const n = pick([9, 10, 12]);
  const L = 'ABCDEFGHIJKL'.slice(0, n).split('');
  const pts = L.map((_, i) => onCircle(90 + i * 360 / n));
  const k = rnd(2, Math.min(5, n - 3));
  const d1 = rnd(1, n - 1 - k);
  const v = rnd(0, n - 1), u = (v + d1) % n, w = (u + k) % n;
  const F = new Figure().circle();
  F.seg(pts[v], pts[u]).seg(pts[v], pts[w]);
  pts.forEach((p, i) => { F.dot(p); F.label(p, L[i]); });
  F.angle(pts[v], pts[u], pts[w], 'x', { q: true, r: 30 });
  const unit = 180 / n, ans = unit * k;
  return {
    type: 'equal', answer: ans, fig: F.svg(`円周を${n}等分する点`),
    text: `点 ${L[0]}〜${L[n - 1]} は、円周を ${n} 等分する点です。∠x（∠${L[u]}${L[v]}${L[w]}）の大きさを求めよう。`,
    hint: `円周全体の中心角は 360°。1区間の弧に対する円周角は何度かな？`,
    steps: [`1区間の弧に対する中心角は　360 ÷ ${n} ＝ ${360 / n}°、円周角はその半分で ${unit}°`, `∠${L[u]}${L[v]}${L[w]} は ${arc(L[u] + L[w])}（${k} 区間ぶん）に対する円周角`, `x ＝ ${unit} × ${k} ＝ <b>${ans}°</b>`],
  };
}

// 2本の弦が円の内部で交わる
function genChord() {
  const a = rnd(20, 45), b = rnd(20, 45), s = rnd(70, 120), t0 = rnd(120, 200);
  const A = onCircle(t0), B = onCircle(t0 + 2 * b), C = onCircle(t0 + 2 * b + s), D = onCircle(t0 + 2 * b + s + 2 * a);
  const E = intersect(A, C, B, D);
  const F = new Figure().circle();
  F.seg(A, C).seg(B, D).seg(A, D).seg(B, C);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(D, 'D');
  F.text(vAdd(E, vMul(vNrm(vSub(vAdd(C, D), vMul(E, 2))), 18)), 'E');
  F.angle(A, D, C, `${a}°`, { r: 30 });
  F.angle(D, A, B, `${b}°`, { r: 30 });
  F.angle(E, A, B, 'x', { q: true, r: 18 });
  return {
    type: 'chord', answer: a + b, fig: F.svg('円周上の4点A,B,C,D。弦ACとBDが点Eで交わる'),
    text: `弦 AC と BD が点 E で交わっています。∠DAC ＝ ${a}°、∠ADB ＝ ${b}° のとき、∠x（∠AEB）の大きさを求めよう。`,
    hint: '△EBC に注目。∠DBC・∠ACB と同じ弧に対する円周角はどれ？',
    steps: [`${arc('DC')} に対する円周角なので　∠DBC ＝ ∠DAC ＝ ${a}°`, `${arc('AB')} に対する円周角なので　∠ACB ＝ ∠ADB ＝ ${b}°`, `∠AEB は △EBC の外角なので　x ＝ ${a} ＋ ${b} ＝ <b>${a + b}°</b>`],
  };
}

/* =========================================================
   問題の作り方（3）内接四角形・接弦定理
========================================================= */

// 円に内接する四角形
function genCyclic() {
  const kind = pick(['opp', 'ext', 'center']);
  const a = kind === 'center' ? rnd(40, 80) : rnd(64, 116);   // ∠BAD
  // 延長（ext）のときは図を 35° 回して、C の先の点 E が図の外に出ないようにする
  const rot = kind === 'ext' ? 35 : 0;
  const A = onCircle(90 + rot + rnd(-15, 15)), B = onCircle(270 - a + rot), C = onCircle(270 + rot + rnd(-12, 12)), D = onCircle(270 + a + rot);
  const F = new Figure().circle();
  F.poly([A, B, C, D]);
  F.label(A, 'A').label(B, 'B').label(C, 'C').label(D, 'D');
  if (kind === 'opp') {
    F.angle(A, B, D, `${a}°`, { r: 24 }); F.angle(C, B, D, 'x', { q: true, r: 24 });
    return {
      type: 'cyclic', answer: 180 - a, fig: F.svg('円に内接する四角形ABCD'),
      text: `四角形 ABCD は円に内接しています。∠BAD ＝ ${a}° のとき、∠x（∠BCD）の大きさを求めよう。`,
      hint: '円に内接する四角形では、向かい合う角の和は何度？',
      steps: ['円に内接する四角形の、向かい合う角の和は 180°', `x ＝ 180 − ${a} ＝ <b>${180 - a}°</b>`],
    };
  }
  if (kind === 'ext') {
    // E までの長さ：60 か、図のはしまでの余白（文字のぶん 12 を引く）の短いほう
    const u = vNrm(vSub(C, B));
    const room = Math.min(u.y > 0 ? (FIG.H - 12 - C.y) / u.y : 1e9,
                          u.x > 0 ? (FIG.W - 12 - C.x) / u.x : u.x < 0 ? (12 - C.x) / u.x : 1e9) - 12;
    const E = vAdd(C, vMul(u, Math.min(60, room)));
    F.seg(C, E); F.label(E, 'E', C, 12);
    F.angle(A, B, D, `${a}°`, { r: 24 }); F.angle(C, D, E, 'x', { q: true, r: 22 });
    return {
      type: 'cyclic', answer: a, fig: F.svg('円に内接する四角形ABCD。辺BCをCの先へのばした点E'),
      text: `四角形 ABCD は円に内接し、辺 BC の延長上に点 E があります。∠BAD ＝ ${a}° のとき、∠x（∠DCE）の大きさを求めよう。`,
      hint: '∠DCE は ∠BCD の外角。∠BCD を先に求めてもいいよ。',
      steps: [`向かい合う角の和は 180° なので　∠BCD ＝ 180 − ${a} ＝ ${180 - a}°`, `∠DCE ＝ 180 − ∠BCD ＝ <b>${a}°</b>`, '1つの内角は、向かい合う内角の外角に等しい（∠DCE ＝ ∠BAD）'],
    };
  }
  F.center(0, -14).seg(F.O, B, 'aux').seg(F.O, D, 'aux');
  F.angle(F.O, B, D, `${2 * a}°`, { r: 20 }); F.angle(C, B, D, 'x', { q: true, r: 22 });
  return {
    type: 'cyclic', answer: 180 - a, fig: F.svg('円Oに内接する四角形ABCDと中心角BOD'),
    text: `O は円の中心で、四角形 ABCD は円に内接しています。∠BOD ＝ ${2 * a}° のとき、∠x（∠BCD）の大きさを求めよう。`,
    hint: 'まず ∠BAD を中心角から求めよう。',
    steps: [`∠BAD は C をふくむ ${arc('BD')} に対する円周角なので　∠BAD ＝ ${2 * a} ÷ 2 ＝ ${a}°`, `向かい合う角の和は 180° なので　x ＝ 180 − ${a} ＝ <b>${180 - a}°</b>`],
  };
}

// 接弦定理
function genTangent() {
  const A = onCircle(270);
  const S = V2(A.x - 125, A.y), T = V2(A.x + 125, A.y);
  if (Math.random() < 0.5) {
    const t = rnd(30, 75);
    const B = onCircle(270 + 2 * t), C = onCircle(rnd(115, 195));
    const F = new Figure().circle();
    F.seg(S, T).poly([A, B, C]);
    F.label(A, 'A').label(B, 'B').label(C, 'C');
    F.text(V2(T.x - 4, T.y + 16), 'T'); F.text(V2(S.x + 4, S.y + 16), 'S');
    const askA = Math.random() < 0.5;
    F.angle(A, B, T, askA ? 'x' : `${t}°`, { q: askA, r: 30 });
    F.angle(C, A, B, askA ? `${t}°` : 'x', { q: !askA, r: 24 });
    return {
      type: 'tangent', answer: t, fig: F.svg('直線STは点Aで円に接する。円に内接する三角形ABC'),
      text: askA
        ? `直線 ST は点 A で円に接しています。∠ACB ＝ ${t}° のとき、∠x（∠BAT）の大きさを求めよう。`
        : `直線 ST は点 A で円に接しています。∠BAT ＝ ${t}° のとき、∠x（∠ACB）の大きさを求めよう。`,
      hint: '接線と弦がつくる角は、その角の内部にある弧に対する円周角に等しい。',
      steps: [`∠BAT は、接線 AT と弦 AB がつくる角。その内側にある弧は ${arc('AB')}`, `接弦定理より　∠BAT ＝ ∠ACB（${arc('AB')} に対する円周角）`, `<b>x ＝ ${t}°</b>`],
    };
  }
  // ∠BAT と ∠BAC から ∠ABC を求める
  let s, t;
  do { s = rnd(35, 70); t = rnd(35, 70); } while (180 - s - t < 45);
  const u = 180 - s - t;
  const B = onCircle(270 + 2 * t), C = onCircle(270 - 2 * s);
  const F = new Figure().circle();
  F.seg(S, T).poly([A, B, C]);
  F.label(A, 'A').label(B, 'B').label(C, 'C');
  F.text(V2(T.x - 4, T.y + 16), 'T'); F.text(V2(S.x + 4, S.y + 16), 'S');
  F.angle(A, B, T, `${t}°`, { r: 26 }); F.angle(A, C, B, `${u}°`, { r: 40 }); F.angle(B, A, C, 'x', { q: true, r: 24 });
  return {
    type: 'tangent', answer: s, fig: F.svg('直線STは点Aで円に接する。三角形ABC'),
    text: `直線 ST は点 A で円に接しています。∠BAT ＝ ${t}°、∠BAC ＝ ${u}° のとき、∠x（∠ABC）の大きさを求めよう。`,
    hint: '接弦定理で ∠ACB を求めてから、三角形の内角の和を使おう。',
    steps: [`接弦定理より　∠ACB ＝ ∠BAT ＝ ${t}°`, `△ABC の内角の和より　x ＝ 180 − ${u} − ${t} ＝ <b>${s}°</b>`, `（別解）接弦定理より ∠CAS ＝ ∠ABC。180 − ${t} − ${u} ＝ ${s}°`],
  };
}

/* =========================================================
   レベルごとの出題リスト（どの問題がどのレベルに出るかは、ここだけで決まります）
   ここを書きかえると、出題される問題の種類が変わります
========================================================= */
//   short：記録の表やグラフに出る短い名前
//   hideType: true にすると、出題中に問題の種類名を出さない（どの定理を使うか自分で見抜く練習）
const LEVELS = {
  1: { name: 'Lv.1 基本', short: 'Lv1', sub: '必ず身につけたい基本：中心角・同じ弧・直径・弧の比（三角形との組み合わせもあり）',
       gens: [genCenter, genSame, genDiameter, genRatio] },
  2: { name: 'Lv.2 発展', short: 'Lv2', sub: '基本の組み合わせ：反対側の弧・等分・交わる弦・内接四角形・接弦定理',
       gens: [genMinor, genEqual, genChord, genCyclic, genTangent] },
  3: { name: '総合（ランダム）', short: '総合', sub: '全9種類からランダムに出題。問題の種類名は表示されません', hideType: true,
       gens: [genCenter, genSame, genDiameter, genMinor, genRatio, genEqual, genChord, genCyclic, genTangent] },
};

// レベル lv の問題を count 問つくる
// ・種類がかたよらないように、リストを一巡するまで同じ問題は出さない
// ・同じ種類の問題が2問続かないようにする
function buildQuestions(lv, count) {
  const gens = LEVELS[lv].gens;
  const kinds = new Set(gens).size;
  const list = [];
  let pool = [];
  let prev = null;
  while (list.length < count) {
    if (pool.length === 0) pool = shuffle(gens);
    // 直前と同じ種類が出そうなら、プールの中の別の種類と入れかえる
    let i = pool.length - 1;
    if (kinds > 1 && pool[i] === prev) {
      const j = pool.findIndex(g => g !== prev);
      if (j >= 0) [pool[i], pool[j]] = [pool[j], pool[i]];
      else { pool = shuffle(gens.filter(g => g !== prev)); i = pool.length - 1; }
    }
    prev = pool.pop();
    list.push(prev());
  }
  return list;
}

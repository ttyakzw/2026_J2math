/* =========================================================
   theory.js ― 定理の確認ページ（点をドラッグして角の大きさを観察する）
   ---------------------------------------------------------
   ・円周上の点は「角度（度）」で持っています（0°=右、90°=上、反時計回りが＋）
   ・ドラッグした点は 2° きざみにそろえるので、弧も円周角もいつも整数になります
     （円周角 ＝ 弧に対する中心角 ÷ 2 を、図の測定値ではなく弧から計算して表示）
   ・テーマを増やしたいときは、下の THEOREMS に1つ追加するだけ
========================================================= */
const norm = d => ((d % 360) + 360) % 360;
const ccw = (from, to) => norm(to - from);          // from から反時計回りに to まで何度か
// t が「from から反時計回りに to まで」の弧の外にあり、両はしから m 度以上はなれているか
const outsideArc = (t, from, to, m = 8) => ccw(from, t) > ccw(from, to) + m - 1e-9 && ccw(t, from) >= m;
const P_ = deg => onCircle(deg);
// 点 q と線分 uv のきょり
function distSeg(q, u, v) {
  const w = vSub(v, u), l2 = w.x * w.x + w.y * w.y;
  const t = Math.max(0, Math.min(1, ((q.x - u.x) * w.x + (q.y - u.y) * w.y) / l2));
  return vLen(vSub(q, vAdd(u, vMul(w, t))));
}

const THEOREMS = [
  {
    tab: '円周角と中心角', no: 'No.2',
    title: '円周角の定理（1）',
    statement: '1つの弧に対する円周角の大きさは、その弧に対する中心角の大きさの<b>半分</b>である。',
    init: { A: 210, B: 330, P: 110 },
    drag: ['A', 'B', 'P'],
    valid: p => ccw(p.A, p.B) >= 20 && ccw(p.A, p.B) <= 170 && outsideArc(p.P, p.A, p.B),
    draw(F, p) {
      const c = ccw(p.A, p.B), A = P_(p.A), B = P_(p.B), P = P_(p.P);
      F.arc(p.A, p.B).circle().center(0, -14);
      F.seg(F.O, A).seg(F.O, B).seg(P, A).seg(P, B);
      F.angle(F.O, A, B, `${c}°`, { r: 20 });
      F.angle(P, A, B, `${c / 2}°`, { q: true, r: 26 });
      return {
        read: [['∠APB', c / 2, 'q'], ['∠AOB', c, '']],
        eq: `∠APB ＝ ${c} ÷ 2 ＝ <b>${c / 2}°</b>`,
        why: `色のついた ${arc('AB')} に対する中心角が ∠AOB、円周角が ∠APB。点 P をどこへ動かしても ∠APB は変わらず、いつも ∠AOB の半分。A や B を動かして弧の長さを変えると、2つの角はいっしょに変わる。`,
      };
    },
  },
  {
    tab: '同じ弧の円周角', no: 'No.2',
    title: '円周角の定理（2）',
    statement: '同じ弧に対する円周角の大きさは<b>等しい</b>。',
    init: { A: 220, B: 320, P: 150, Q: 95, R: 40 },
    drag: ['A', 'B', 'P', 'Q', 'R'],
    valid: p => ccw(p.A, p.B) >= 20 && ccw(p.A, p.B) <= 200 && ['P', 'Q', 'R'].every(k => outsideArc(p[k], p.A, p.B)),
    draw(F, p) {
      const c = ccw(p.A, p.B), A = P_(p.A), B = P_(p.B);
      F.arc(p.A, p.B).circle();
      ['P', 'Q', 'R'].forEach(k => { const X = P_(p[k]); F.seg(X, A).seg(X, B); F.angle(X, A, B, `${c / 2}°`, { q: true, r: 24 }); });
      return {
        read: [['∠APB', c / 2, 'q'], ['∠AQB', c / 2, 'q'], ['∠ARB', c / 2, 'q']],
        eq: `∠APB ＝ ∠AQB ＝ ∠ARB ＝ <b>${c / 2}°</b>`,
        why: `3つの角は、どれも色のついた ${arc('AB')} に対する円周角。どれも同じ中心角 ∠AOB（${c}°）の半分なので、等しくなる。`,
      };
    },
  },
  {
    tab: '直径と円周角', no: 'No.3',
    title: '半円の弧に対する円周角',
    statement: '半円の弧に対する円周角は <b>90°</b> である。（直径に対する円周角は直角）',
    init: { A: 180, B: 0, P: 120 },
    drag: ['P'],
    valid: p => ccw(0, p.P) >= 8 && ccw(p.P, 180) >= 8 || ccw(180, p.P) >= 8 && ccw(p.P, 360) >= 8,
    draw(F, p) {
      const A = P_(180), B = P_(0), P = P_(p.P), up = p.P > 0 && p.P < 180;
      F.arc(up ? 180 : 0, up ? 360 : 180).circle().center(0, up ? 15 : -15);
      F.seg(A, B).seg(P, A).seg(P, B);
      F.right(P, A, B, 12);
      return {
        read: [['∠APB', 90, 'q'], ['∠AOB', 180, '']],
        eq: `∠APB ＝ 180 ÷ 2 ＝ <b>90°</b>`,
        why: '直径 AB に対する中心角 ∠AOB は一直線で 180°。円周角はその半分なので、P をどこへ動かしても 90°（直角）になる。',
      };
    },
  },
  {
    tab: '内接する四角形', no: 'No.7',
    title: '円に内接する四角形',
    statement: '円に内接する四角形では、<b>向かい合う角の和は 180°</b>。また、1つの内角は、それに向かい合う角の<b>外角に等しい</b>。',
    init: { A: 110, B: 200, C: 290, D: 20 },
    drag: ['A', 'B', 'C', 'D'],
    valid: p => {
      const g = [ccw(p.A, p.B), ccw(p.B, p.C), ccw(p.C, p.D), ccw(p.D, p.A)];
      return g.every(x => x >= 20) && g.reduce((s, x) => s + x, 0) === 360;
    },
    draw(F, p) {
      const A = P_(p.A), B = P_(p.B), C = P_(p.C), D = P_(p.D);
      const aA = ccw(p.B, p.D) / 2, aC = 180 - aA, aB = ccw(p.C, p.A) / 2, aD = 180 - aB;
      const E = vAdd(C, vMul(vNrm(vSub(C, B)), 60));
      // 青：∠A と、∠A に対する弧 BCD・その中心角　／　オレンジ：∠C と、弧 DAB・その中心角
      F.arc(p.B, p.D, 'hl').arc(p.D, p.B, 'hl2').circle();
      F.poly([A, B, C, D]).seg(C, E, 'aux').seg(F.O, B, 'aux').seg(F.O, D, 'aux');
      F.text(vAdd(E, vMul(vNrm(vSub(C, B)), 12)), 'E');
      F.centralAngle(p.B, p.D, 16, 'b', `${2 * aA}°`);
      F.centralAngle(p.D, p.B, 26, 'o', `${2 * aC}°`);
      // O の文字は、線や角の数字からいちばん遠い場所に置く
      const mid = p.B + ccw(p.B, p.D) / 2;
      const at = (t, k) => V2(FIG.CX + k * Math.cos(t * Math.PI / 180), FIG.CY - k * Math.sin(t * Math.PI / 180));
      const segs = [[A, B], [B, C], [C, D], [D, A], [F.O, B], [F.O, D]];
      const marks = [at(mid, 31), at(mid + 180, 41)];
      // 中心に近い順にさがし、線から 14 以上はなれた場所が見つかったらそこに決める
      let best = null, bs = -1;
      for (const k of [36, 44, 52]) {
        for (let t = 0; t < 360; t += 10) {
          const q = at(t, k);
          const sc = Math.min(...segs.map(([u, v]) => distSeg(q, u, v)), ...marks.map(m => vLen(vSub(q, m))));
          if (sc > bs) { bs = sc; best = q; }
        }
        if (bs >= 14) break;
      }
      F.dot(F.O, 3.2).text(best, 'O');
      F.angle(A, B, D, `${aA}°`, { cls: 'b', r: 24 });
      F.angle(C, B, D, `${aC}°`, { cls: 'o', r: 22 });
      F.angle(B, A, C, `${aB}°`, { cls: 'g', r: 18 });
      F.angle(D, A, C, `${aD}°`, { cls: 'g', r: 18 });
      F.angle(C, D, E, `${aA}°`, { cls: 'b', r: 30 });
      return {
        read: [
          ['中心角（青 ＋ オレンジ）', `${2 * aA} ＋ ${2 * aC} ＝ 360`, ''],
          ['∠A（青の中心角の半分）', aA, 'b'],
          ['∠C（オレンジの中心角の半分）', aC, 'o'],
          ['∠DCE（外角）', aA, 'b'],
        ],
        eq: `∠A ＋ ∠C ＝ 360 ÷ 2 ＝ <b>180°</b>　／　∠DCE ＝ ∠A`,
        why: `∠A は青い ${arc('BCD')}、∠C はオレンジの ${arc('DAB')} に対する円周角。2つの弧の中心角を合わせると、中心 O のまわり1周で 360°。円周角はそれぞれその半分なので、∠A ＋ ∠C ＝ 360 ÷ 2 ＝ 180°。∠B ＋ ∠D も同じ理由で 180°。∠DCE は 180 − ∠C なので ∠A と等しい。`,
      };
    },
  },
  {
    tab: '接弦定理', no: 'No.12',
    title: '接弦定理',
    statement: '円の接線と、接点を通る弦がつくる角は、その角の内部にある弧に対する<b>円周角に等しい</b>。',
    init: { A: 270, B: 40, C: 160 },
    drag: ['B', 'C'],
    valid: p => ccw(270, p.B) >= 20 && ccw(270, p.B) <= 300 && outsideArc(p.C, 270, p.B),
    draw(F, p) {
      const c = ccw(270, p.B), A = P_(270), B = P_(p.B), C = P_(p.C);
      const S = V2(A.x - 130, A.y), T = V2(A.x + 130, A.y);
      F.arc(270, p.B).circle();
      F.seg(S, T).poly([A, B, C]);
      F.text(V2(T.x - 4, T.y + 16), 'T'); F.text(V2(S.x + 4, S.y + 16), 'S');
      F.angle(A, B, T, `${c / 2}°`, { q: true, r: 30 });
      F.angle(C, A, B, `${c / 2}°`, { q: true, r: 24 });
      return {
        read: [['∠BAT', c / 2, 'q'], ['∠ACB', c / 2, 'q']],
        eq: `∠BAT ＝ ∠ACB ＝ <b>${c / 2}°</b>`,
        why: `∠BAT の内部にある弧は、色のついた ${arc('AB')}。∠ACB はその弧に対する円周角なので、2つの角は等しい。B や C を動かしても、いつも等しいままになる。`,
      };
    },
  },
];

const TH = { i: 0, pts: {}, drag: null, back: 'screen-start' };

function openTheory(back) {
  TH.back = back || 'screen-start';
  $('thTabs').innerHTML = THEOREMS.map((t, i) => `<button type="button" class="ttab" data-i="${i}">${t.tab}</button>`).join('');
  $('thTabs').querySelectorAll('.ttab').forEach(b => b.onclick = () => selectTheorem(+b.dataset.i));
  selectTheorem(TH.i);
  showScreen('screen-theory');
}

function selectTheorem(i) {
  TH.i = i;
  TH.pts = Object.assign({}, THEOREMS[i].init);
  $('thTabs').querySelectorAll('.ttab').forEach((b, k) => b.classList.toggle('on', k === i));
  const t = THEOREMS[i];
  $('thTitle').textContent = t.title;
  $('thStatement').innerHTML = t.statement;
  $('thRef').textContent = `授業プリント ${t.no}`;
  renderTheory();
}

function renderTheory() {
  const t = THEOREMS[TH.i], p = TH.pts;
  const F = new Figure();
  const r = t.draw(F, p);
  // 名前と、動かせる点の「つまみ」
  Object.keys(p).forEach(k => {
    const X = P_(p[k]);
    if (t.drag.includes(k)) F.front.push(`<circle class="hd${TH.drag === k ? ' on' : ''}" cx="${f1(X.x)}" cy="${f1(X.y)}" r="11"/>`);
    F.dot(X).label(X, k, F.O, 22);
  });
  $('thFig').innerHTML = F.inner();
  $('thRead').innerHTML = r.read.map(([n, v, c]) => `<div class="rd ${c}"><span>${n}</span><b>${v}°</b></div>`).join('') +
    `<div class="rdeq">${r.eq}</div>`;
  $('thWhy').innerHTML = `<b>なぜ？</b><br>${r.why}`;
}

// 画面上の位置 → SVG の座標
function svgPoint(svg, e) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

function setupTheory() {
  const svg = $('thFig');
  svg.addEventListener('pointerdown', e => {
    const q = svgPoint(svg, e), t = THEOREMS[TH.i];
    let best = null, bd = 34;   // 34 以内の点をつかむ（指でも押しやすいように広め）
    t.drag.forEach(k => { const d = vLen(vSub(P_(TH.pts[k]), q)); if (d < bd) { bd = d; best = k; } });
    if (!best) return;
    TH.drag = best;
    svg.setPointerCapture(e.pointerId);
    e.preventDefault();
    renderTheory();
  });
  svg.addEventListener('pointermove', e => {
    if (!TH.drag) return;
    const q = svgPoint(svg, e);
    const deg = norm(Math.round(Math.atan2(FIG.CY - q.y, q.x - FIG.CX) * 180 / Math.PI / 2) * 2);
    const next = Object.assign({}, TH.pts, { [TH.drag]: deg });
    if (next[TH.drag] === TH.pts[TH.drag] || !THEOREMS[TH.i].valid(next)) return;
    TH.pts = next;
    renderTheory();
  });
  const end = () => { if (TH.drag) { TH.drag = null; renderTheory(); } };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  $('btnThReset').onclick = () => selectTheorem(TH.i);
  $('btnThBack').onclick = () => {
    if (TH.back === 'screen-start') renderStart();
    showScreen(TH.back);
  };
}

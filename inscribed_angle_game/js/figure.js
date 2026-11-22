/* =========================================================
   figure.js ― 円の図（SVG）を組み立てる道具箱
   ---------------------------------------------------------
   SVG は「線・円・文字」を座標で指定して描く画像形式です。
   ここでは 円周上の点を「角度（度）」で指定できるようにしています。
     0° = 右、90° = 上、180° = 左、270° = 下（反時計回りが＋）
========================================================= */
const FIG = { W: 320, H: 300, CX: 160, CY: 150, R: 112 };

// ---- ベクトルの小さな計算 ----
const V2 = (x, y) => ({ x, y });
const vAdd = (p, q) => V2(p.x + q.x, p.y + q.y);
const vSub = (p, q) => V2(p.x - q.x, p.y - q.y);
const vMul = (p, k) => V2(p.x * k, p.y * k);
const vLen = p => Math.hypot(p.x, p.y);
const vNrm = p => { const l = vLen(p) || 1; return V2(p.x / l, p.y / l); };
const f1 = n => n.toFixed(1);

// 円周上の点（deg は度数法）
function onCircle(deg) {
  const t = deg * Math.PI / 180;
  return V2(FIG.CX + FIG.R * Math.cos(t), FIG.CY - FIG.R * Math.sin(t));
}

// 2直線 p1p2 と p3p4 の交点
function intersect(p1, p2, p3, p4) {
  const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / d;
  return V2(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t);
}

class Figure {
  constructor() {
    this.O = V2(FIG.CX, FIG.CY);
    this.back = [];   // 線など（下の層）
    this.front = [];  // 点・文字（上の層）
  }

  // 円そのもの
  circle() {
    this.back.push(`<circle class="circ" cx="${FIG.CX}" cy="${FIG.CY}" r="${FIG.R}"/>`);
    return this;
  }

  // 中心Oの点と文字（dy で文字の位置を上下にずらす）
  center(dx = 12, dy = 12) {
    this.front.push(`<circle class="dot" cx="${FIG.CX}" cy="${FIG.CY}" r="3.2"/>`);
    this.front.push(`<text class="vl" x="${f1(FIG.CX + dx)}" y="${f1(FIG.CY + dy)}">O</text>`);
    return this;
  }

  // 線分（cls='aux' で点線）
  seg(p, q, cls = 'ln') {
    this.back.push(`<line class="${cls}" x1="${f1(p.x)}" y1="${f1(p.y)}" x2="${f1(q.x)}" y2="${f1(q.y)}"/>`);
    return this;
  }

  // 多角形（点を順番に結ぶ）
  poly(pts, cls = 'ln') {
    this.back.push(`<polygon class="${cls}" points="${pts.map(p => f1(p.x) + ',' + f1(p.y)).join(' ')}"/>`);
    return this;
  }

  dot(p, r = 2.6) {
    this.front.push(`<circle class="dot" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r}"/>`);
    return this;
  }

  // 頂点の名前。from（ふつうは中心）から外側へずらして置く
  label(p, text, from = this.O, dist = 15) {
    const u = vNrm(vSub(p, from));
    const q = vAdd(p, vMul(u, dist));
    this.front.push(`<text class="vl" x="${f1(q.x)}" y="${f1(q.y)}">${text}</text>`);
    return this;
  }

  // 好きな位置に文字
  text(p, text, cls = 'vl') {
    this.front.push(`<text class="${cls}" x="${f1(p.x)}" y="${f1(p.y)}">${text}</text>`);
    return this;
  }

  /* 角の印：頂点 Vx、2本の辺の先 A, B。小さいほうの角に弧を描く
     text … '50°' や 'x'
     opt.q … true なら「求める角」の色
     opt.r … 弧の半径 */
  angle(Vx, A, B, text, opt = {}) {
    const r = opt.r || 22;
    const u1 = vNrm(vSub(A, Vx)), u2 = vNrm(vSub(B, Vx));
    const cross = u1.x * u2.y - u1.y * u2.x;
    const s = vAdd(Vx, vMul(u1, r)), e = vAdd(Vx, vMul(u2, r));
    this.back.push(`<path class="${opt.q ? 'mkq' : 'mk'}" d="M${f1(s.x)} ${f1(s.y)} A${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${f1(e.x)} ${f1(e.y)}"/>`);
    if (text) {
      let bis = vAdd(u1, u2);
      if (vLen(bis) < 0.05) bis = V2(-u1.y, u1.x);   // ほぼ180°のとき
      const pos = vAdd(Vx, vMul(vNrm(bis), r + (opt.gap || 15)));
      this.front.push(`<text class="${opt.q ? 'aq' : 'al'}" x="${f1(pos.x)}" y="${f1(pos.y)}">${text}</text>`);
    }
    return this;
  }

  // 直角の印
  right(Vx, A, B, s = 10) {
    const u1 = vMul(vNrm(vSub(A, Vx)), s), u2 = vMul(vNrm(vSub(B, Vx)), s);
    const p1 = vAdd(Vx, u1), p2 = vAdd(p1, u2), p3 = vAdd(Vx, u2);
    this.back.push(`<path class="rt" d="M${f1(p1.x)} ${f1(p1.y)} L${f1(p2.x)} ${f1(p2.y)} L${f1(p3.x)} ${f1(p3.y)}"/>`);
    return this;
  }

  svg(aria) {
    return `<svg class="fig" viewBox="0 0 ${FIG.W} ${FIG.H}" role="img" aria-label="${aria || '図'}">${this.back.join('')}${this.front.join('')}</svg>`;
  }
}

/* =========================================================
   main.js ― ゲームの流れ（画面の切りかえ・タイマー・採点）
   ---------------------------------------------------------
   流れ：スタート → 出題（10問） → 結果 → 送信／自分の記録
   S（State＝状態）に「いま何問目か」「残り時間」などをまとめて持ちます。
========================================================= */
const $ = id => document.getElementById(id);

const S = {
  level: 1,
  questions: [],
  idx: 0,          // いま何問目か（0から数える）
  input: '',       // 入力中の数字
  answered: false, // この問題の答え合わせが済んだか
  correct: 0,
  streak: 0,
  maxStreak: 0,
  hintUsed: 0,
  log: [],         // 1問ごとの結果 { q, user, ok, timeout }
  timeLeft: 0,
  timerId: null,
  running: false,  // タイマーが動いているか（解説中は止まる）
  lastRec: null,   // 最後に保存した記録
};

/* ---------------- 画面の切りかえ ---------------- */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  $('app').classList.toggle('quizmode', id === 'screen-quiz' || id === 'screen-theory');  // 出題・定理の画面は横に広げる
  window.scrollTo(0, 0);
}

/* ---------------- スタート画面 ---------------- */
function renderStart() {
  const data = Store.load();
  $('selClass').innerHTML = '<option value="">選んでください</option>' +
    CONFIG.CLASS_LIST.map(c => `<option ${c === data.profile.className ? 'selected' : ''}>${c}</option>`).join('');
  $('inpNumber').value = data.profile.number || '';

  // レベルごとの自己ベスト
  const best = lv => {
    const rs = data.history.filter(h => h.level === lv);
    return rs.length ? `ベスト ${Math.max(...rs.map(h => h.rate))}%` : 'まだ挑戦していない';
  };
  $('levelList').innerHTML = Object.entries(LEVELS).map(([lv, L]) => `
    <button class="lvbtn ${+lv === S.level ? 'picked' : ''}" data-lv="${lv}">
      <span><div class="lvn">${L.name}</div><div class="lvs">${L.sub}</div></span>
      <span class="lvr">${best(+lv)}</span>
    </button>`).join('');
  document.querySelectorAll('.lvbtn').forEach(b => b.onclick = () => { S.level = +b.dataset.lv; renderStart(); });

  $('ruleText').innerHTML = `全部で <b>${CONFIG.TOTAL_QUESTIONS}問</b>、制限時間は合計 <b>${CONFIG.TIME_LIMIT_SEC[S.level]}秒</b>。<br>
    答え合わせ・解説を読んでいる間はタイマーが止まります。時間切れになったら、そこで終了！`;
  $('topStat').textContent = `これまで ${data.history.length} 回挑戦`;
}

function startGame() {
  Store.saveProfile($('selClass').value, $('inpNumber').value.trim());
  S.questions = buildQuestions(S.level, CONFIG.TOTAL_QUESTIONS);
  S.idx = 0; S.correct = 0; S.streak = 0; S.maxStreak = 0; S.log = [];
  S.timeLeft = CONFIG.TIME_LIMIT_SEC[S.level];
  showScreen('screen-quiz');
  showQuestion();
  startTimer();
}

/* ---------------- タイマー ---------------- */
function startTimer() {
  stopTimer();
  S.running = true;
  updateTimer();
  S.timerId = setInterval(() => {
    if (!S.running) return;
    S.timeLeft--;
    updateTimer();
    if (S.timeLeft <= 0) onTimeout();
  }, 1000);
}
function stopTimer() { if (S.timerId) clearInterval(S.timerId); S.timerId = null; }
function updateTimer() {
  const lim = CONFIG.TIME_LIMIT_SEC[S.level];
  const r = S.timeLeft / lim;
  const cls = r <= 0.15 ? 'danger' : r <= 0.35 ? 'warn' : '';
  $('timerNum').textContent = Math.max(0, S.timeLeft);
  $('timerNum').className = `timer ${cls} ${S.running ? '' : 'paused'}`;
  $('timerFill').style.width = (Math.max(0, r) * 100) + '%';
  $('timerFill').className = `fill ${cls}`;
}

/* ---------------- 出題 ---------------- */
function showQuestion() {
  const q = S.questions[S.idx];
  S.input = ''; S.answered = false; S.hintUsed = 0;
  // 総合（ランダム）では種類名を出さない（どの定理を使うか自分で見抜く）
  $('qTag').textContent = LEVELS[S.level].hideType ? LEVELS[S.level].name : TYPES[q.type].name;
  $('qProg').textContent = `${S.idx + 1} / ${CONFIG.TOTAL_QUESTIONS} 問`;
  $('streak').textContent = S.streak >= 3 ? `${S.streak}連続正解` : '';
  $('qText').innerHTML = q.text;
  $('qFig').innerHTML = q.fig;
  $('ansBox').className = 'numbox';
  renderInput();
  ['hintBox', 'fbBox'].forEach(id => $(id).className = 'msg');
  $('explainBox').className = 'explain';
  $('preBtns').hidden = false; $('postBtns').hidden = true;
  $('qRight').classList.remove('done');      // 数字パッドを再び表示
  $('qRight').scrollTop = 0;
  $('btnHint').disabled = false;
}

function renderInput() { $('ansBox').textContent = S.input; }

function pressKey(k) {
  if (S.answered) return;
  if (k === 'del') S.input = S.input.slice(0, -1);
  else if (k === 'clr') S.input = '';
  else if (S.input.length < 3 && !(S.input === '' && k === '0')) S.input += k;
  renderInput();
}

function showHint() {
  if (S.answered) return;
  S.hintUsed = 1;
  $('hintBox').className = 'msg show hintm';
  $('hintBox').innerHTML = 'ヒント：' + S.questions[S.idx].hint;
  $('btnHint').disabled = true;
}

/* ---------------- 答え合わせ ---------------- */
function checkAnswer() {
  if (S.answered) return;
  if (S.input === '') {
    $('fbBox').className = 'msg show info';
    $('fbBox').textContent = '数字を入れてから「答え合わせ」を押そう。';
    return;
  }
  const q = S.questions[S.idx];
  const ok = parseInt(S.input, 10) === q.answer;
  finishQuestion(ok, false);
}

function finishQuestion(ok, timeout) {
  const q = S.questions[S.idx];
  S.answered = true;
  S.running = false; updateTimer();          // 解説を読む間はタイマーを止める
  S.log.push({ q, user: S.input, ok, timeout, hint: S.hintUsed });

  if (ok) { S.correct++; S.streak++; S.maxStreak = Math.max(S.maxStreak, S.streak); }
  else S.streak = 0;

  $('ansBox').className = 'numbox ' + (ok ? 'ok' : 'ng');
  const fb = $('fbBox');
  if (ok) {
    fb.className = 'msg show ok';
    fb.innerHTML = '<span class="big">✓ 正解！</span>';
  } else {
    fb.className = 'msg show ng';
    fb.innerHTML = `<span class="big">${timeout ? '時間切れ' : '✗ 不正解'}</span><br>正しい答え：<b>∠x ＝ ${q.answer}°</b>`;
  }
  $('explainBox').className = 'explain show';
  $('explainBox').innerHTML = '<b>解説</b><div class="steps">' +
    q.steps.map((s, i) => `<div class="st"><span class="stn">${i + 1}</span><div>${s}</div></div>`).join('') +
    `</div><div class="ref">プリント：${TYPES[q.type].review}</div>`;
  $('preBtns').hidden = true; $('postBtns').hidden = false;
  $('qRight').classList.add('done');         // 答えたら数字パッドを隠し、結果・次へ・解説を上に詰める
  $('fbBox').scrollIntoView({ block: 'nearest' });
  $('btnNext').textContent = (timeout || S.idx + 1 >= CONFIG.TOTAL_QUESTIONS) ? '結果を見る ▶' : '次の問題 ▶';
  $('btnNext').dataset.end = timeout ? '1' : '';
}

function nextQuestion() {
  if ($('btnNext').dataset.end === '1' || S.idx + 1 >= CONFIG.TOTAL_QUESTIONS) { finishGame(); return; }
  S.idx++;
  showQuestion();
  S.running = true; updateTimer();
  window.scrollTo(0, 0);
}

function onTimeout() {
  S.timeLeft = 0;
  if (!S.answered) finishQuestion(false, true);
  stopTimer();
}

/* ---------------- 結果 ---------------- */
function finishGame() {
  stopTimer();
  const total = CONFIG.TOTAL_QUESTIONS;
  const rate = Math.round(S.correct / total * 100);
  const rank = CONFIG.RANK_RULE.find(r => rate >= r.min).rank;
  const byType = {};
  S.log.forEach(l => {
    byType[l.q.type] = byType[l.q.type] || [0, 0];
    byType[l.q.type][1]++;
    if (l.ok) byType[l.q.type][0]++;
  });
  const now = new Date();
  S.lastRec = Store.addRecord({
    date: now.toISOString(),
    level: S.level,
    correct: S.correct,
    total,
    rate,
    usedSec: CONFIG.TIME_LIMIT_SEC[S.level] - S.timeLeft,
    timeout: S.timeLeft <= 0,
    rank,
    maxStreak: S.maxStreak,
    byType,
  });
  renderResult();
  showScreen('screen-result');
}

function renderResult() {
  const r = S.lastRec, p = Store.load().profile;
  const msg = { S: 'パーフェクト！', A: 'すごい！よくできました', B: 'あと少し！もう一度挑戦しよう', C: '解説とプリントで復習してから再挑戦しよう！' }[r.rank];
  $('resultCard').innerHTML = `
    <div class="rank rank-${r.rank}">RANK ${r.rank}</div>
    <div class="rmsg">${msg}</div>
    <div class="stats">
      <div><b>${r.correct}/${r.total}</b><span>正解</span></div>
      <div><b>${r.rate}%</b><span>正答率</span></div>
      <div><b>${r.usedSec}s</b><span>使った時間</span></div>
      <div><b>${r.maxStreak}</b><span>最大連続</span></div>
    </div>
    <div class="subid">${LEVELS[r.level].name}　${p.className || 'クラス未入力'} ${p.number ? p.number + '番' : '番号未入力'}${r.timeout ? '　（時間切れ）' : ''}</div>`;

  // プリント No. 表：No.1〜9（接弦定理が出たときは No.12 も）。
  // そのプリントの種類で1問でも間違えたら ✗、全部正解なら ✓、出題がなければ －
  const noStat = {};
  Object.entries(r.byType).forEach(([k, [ok, n]]) => TYPES[k].nos.forEach(no => {
    noStat[no] = noStat[no] || { ok: 0, n: 0 };
    noStat[no].ok += ok; noStat[no].n += n;
  }));
  const nos = [1, 2, 3, 4, 5, 6, 7, 8, 9].concat(noStat[12] ? [12] : []);
  $('noGrid').innerHTML = nos.map(no => {
    const st = noStat[no];
    const c = !st ? 'none' : st.ok === st.n ? 'ok' : 'ng';
    const mark = { none: '－', ok: '✓', ng: '✗ 復習' }[c];
    return `<button type="button" class="nochip ${c}" data-no="${no}" ${st ? '' : 'disabled'}>
      <b>No.${no}</b><span class="nomark">${mark}</span><span class="notitle">${PRINTS[no]}</span></button>`;
  }).join('');
  $('noGrid').querySelectorAll('.nochip:not([disabled])').forEach(b => b.onclick = () => {
    const el = document.querySelector(`#reviewList [data-nos~="${b.dataset.no}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  });

  // 復習ガイド：間違えた種類を上に
  const entries = Object.entries(r.byType).sort((a, b) => (a[1][0] - a[1][1]) - (b[1][0] - b[1][1]));
  $('reviewList').innerHTML = entries.map(([k, [ok, n]]) => `
    <div class="review ${ok === n ? 'okk' : ''}" data-nos="${TYPES[k].nos.join(' ')}">
      <b>${ok === n ? '✓' : '✗'} ${TYPES[k].name}　${ok}/${n} 正解</b>
      プリント：${TYPES[k].review}
    </div>`).join('') || '<p class="empty">解いた問題がありません</p>';

  $('qList').innerHTML = S.log.map((l, i) => `
    <div class="qitem">
      <b>${i + 1}.</b>
      <span class="qs">${TYPES[l.q.type].name}（No.${TYPES[l.q.type].nos.join('・No.')}）　答え ${l.q.answer}°${l.ok ? '' : `（あなた：${l.timeout ? '時間切れ' : l.user + '°'}）`}</span>
      <span class="badge ${l.ok ? 'ok' : 'ng'}">${l.ok ? '✓ 正解' : '✗ 不正解'}</span>
    </div>`).join('');

  $('btnSend').disabled = false;
  $('sendMsg').textContent = CONFIG.GAS_URL ? 'ボタンを押すと、先生のスプレッドシートに記録されます。' : '（送信先が未設定です：config.js の GAS_URL）';
}

async function onSend() {
  const p = Store.load().profile;
  if (!p.className || !/^[0-9]{1,3}$/.test(p.number)) {
    $('sendMsg').textContent = 'クラスと出席番号（数字）が入っていません。スタート画面で入力してから、もう一度挑戦してね。';
    return;
  }
  $('btnSend').disabled = true;
  $('sendMsg').textContent = '送信中…';
  const res = await sendResult(S.lastRec, p, m => { $('sendMsg').textContent = m; });
  if (res.ok) { Store.markSent(S.lastRec.id); $('sendMsg').textContent = '送信しました。'; return; }
  $('btnSend').disabled = res.reason === 'nourl';
  $('sendMsg').textContent = {
    nourl: '送信先が未設定です（config.js の GAS_URL）。',
    invalid: '記録の内容を受け付けてもらえませんでした。クラスと出席番号を確かめて、先生に伝えてください。',
  }[res.reason] || '送信できませんでした。少し待ってから、もう一度押してね。記録はこの端末に残っています。';
}

/* ---------------- 自分の記録 ---------------- */
function renderRecords() {
  const hist = Store.load().history;
  const last = hist.slice(-10);

  // 正答率の棒グラフ（SVG を文字列で組み立てる）
  if (last.length === 0) $('chartRate').innerHTML = '<p class="empty">まだ記録がありません</p>';
  else {
    const W = 340, H = 170, pad = 24, bw = (W - pad * 2) / 10;
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="最近10回の正答率">`;
    [0, 50, 100].forEach(v => { const y = H - pad - (H - pad * 2) * v / 100; s += `<line class="gl" x1="${pad}" x2="${W - pad / 2}" y1="${y}" y2="${y}"/><text x="${pad - 12}" y="${y + 4}">${v}</text>`; });
    last.forEach((h, i) => {
      const bh = (H - pad * 2) * h.rate / 100, x = pad + i * bw + 4, y = H - pad - bh;
      s += `<rect class="bar" x="${x}" y="${y}" width="${bw - 8}" height="${bh}" rx="3"/>`;
      s += `<text x="${x + (bw - 8) / 2}" y="${y - 5}">${h.rate}</text>`;
      s += `<text x="${x + (bw - 8) / 2}" y="${H - 8}">${LEVELS[h.level] ? LEVELS[h.level].short : 'Lv' + h.level}</text>`;
    });
    $('chartRate').innerHTML = s + '</svg>';
  }

  // 種類ごとの正答率
  const t = Store.totalsByType();
  $('typeBars').innerHTML = Object.keys(TYPES).filter(k => t[k]).map(k => {
    const [ok, n] = t[k], p = Math.round(ok / n * 100);
    return `<div class="tbar"><span>${TYPES[k].name}</span><div class="bg"><div class="fg" style="width:${p}%"></div></div><span class="v">${p}%（${n}問）</span></div>`;
  }).join('') || '<p class="empty">まだ記録がありません</p>';

  // 表
  $('histTable').innerHTML = '<tr><th>日時</th><th>レベル</th><th>正解</th><th>ランク</th><th>時間</th><th>送信</th></tr>' +
    hist.slice().reverse().map(h => {
      const d = new Date(h.date);
      return `<tr><td>${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}</td><td>${LEVELS[h.level] ? LEVELS[h.level].short : 'Lv' + h.level}</td><td>${h.correct}/${h.total}</td><td>${h.rank}</td><td>${h.usedSec}s</td><td>${h.sent ? '済' : '—'}</td></tr>`;
    }).join('');
  showScreen('screen-records');
}

/* ---------------- 途中でタイトルにもどる ---------------- */
// 確認してから中断する。途中の結果は記録しない
function quitGame() {
  const wasRunning = S.running;
  S.running = false;
  if (!confirm('タイトルにもどりますか？\nこの回の結果は記録されません。')) { S.running = wasRunning; return; }
  stopTimer();
  renderStart();
  showScreen('screen-start');
}

/* ---------------- ボタンとキーボード ---------------- */
function setup() {
  $('numpad').innerHTML = [7, 8, 9, 4, 5, 6, 1, 2, 3].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('') +
    '<button type="button" class="wide" data-k="clr">クリア</button><button type="button" data-k="0">0</button><button type="button" class="wide" data-k="del">1字消す</button>';
  $('numpad').querySelectorAll('button').forEach(b => b.onclick = () => pressKey(b.dataset.k));

  $('btnStart').onclick = startGame;
  $('btnCheck').onclick = checkAnswer;
  $('btnHint').onclick = showHint;
  $('btnNext').onclick = nextQuestion;
  $('btnSend').onclick = onSend;
  $('btnRetry').onclick = startGame;
  $('btnHome').onclick = () => { renderStart(); showScreen('screen-start'); };
  $('btnQuit').onclick = quitGame;
  $('btnRecords').onclick = renderRecords;
  $('btnRecords2').onclick = renderRecords;
  $('btnBack').onclick = () => { renderStart(); showScreen('screen-start'); };
  $('btnTheory').onclick = () => openTheory('screen-start');
  $('btnTheory2').onclick = () => openTheory('screen-result');
  setupTheory();
  $('selClass').onchange = $('inpNumber').oninput = () => Store.saveProfile($('selClass').value, $('inpNumber').value.trim());

  // PC のキーボードでも答えられるように
  document.addEventListener('keydown', e => {
    if (!$('screen-quiz').classList.contains('active')) return;
    if (/^[0-9]$/.test(e.key)) pressKey(e.key);
    else if (e.key === 'Backspace') { e.preventDefault(); pressKey('del'); }
    else if (e.key === 'Enter') { e.preventDefault(); S.answered ? nextQuestion() : checkAnswer(); }
  });

  renderStart();
}

setup();

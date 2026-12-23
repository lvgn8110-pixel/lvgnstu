/* LvgnStu — Toán & Vật lý: công thức, phòng thi, phần yếu, mô phỏng */
(() => {
'use strict';
const { reg, regPre, route, esc, $, $$, S, save, toast, modal, closeModal, confirmBox, fd, today, uid, clone } = window.LV;
const DATA = {}, LOADING = {};
function load(n) {
  if (DATA[n]) return Promise.resolve(DATA[n]);
  if (window.LVDATA && window.LVDATA[n]) return Promise.resolve(DATA[n] = window.LVDATA[n]);
  if (!LOADING[n]) LOADING[n] = fetch(n + '.json?v=20261220e').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => (DATA[n] = j)).finally(() => { delete LOADING[n]; });
  return LOADING[n];
}
// KaTeX đi kèm trang (không phụ thuộc CDN)
let kP = null;
function kx() {
  if (kP) return kP;
  kP = new Promise(res => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'katex/katex.css'; document.head.append(l);
    const s = document.createElement('script'); s.src = 'katex/katex.min.js';
    s.onload = () => { const a = document.createElement('script'); a.src = 'katex/auto-render.min.js'; a.onload = () => res(true); a.onerror = () => res(false); document.head.append(a); };
    s.onerror = () => res(false); document.head.append(s);
  });
  return kP;
}
function tex(el) {
  if (!el) return;
  kx().then(ok => {
    if (!ok || !el.isConnected || !window.renderMathInElement) return;
    try { window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: 'ignore', ignoredClasses: ['nomath'] }); } catch (e) { console.warn(e); }
  });
}
const rt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
// kí hiệu (ví dụ “v: vận tốc (m/s)”) + bài tập ví dụ có lời giải, đặt dưới công thức của mỗi bài
const lesX = l => ((l.kh || []).length ? '<div class="khb"><div class="khh">Kí hiệu</div><ul class="kh">' + l.kh.map(k => '<li>' + rt(k) + '</li>').join('') + '</ul></div>' : '') +
  (l.vd || []).map(v => '<div class="vdb"><div class="khh">Bài tập ví dụ</div><div>' + rt(v.q) + '</div><details class="sol"><summary>Xem lời giải</summary><div>' + rt(v.s) + '</div></details></div>').join('');
const SUB = { toan: { name: 'math', label: 'Toán', base: 'toan', exam: 'toan-thi', col: 'var(--c-toan)', pre: 'T', full: 90, L: { mc: 12, tf: 4, sa: 6 }, pt: { mc: .25, sa: .5 } }, ly: { name: 'physics', label: 'Vật lý', base: 'ly', exam: 'ly-thi', col: 'var(--c-ly)', pre: 'L', full: 50, L: { mc: 18, tf: 4, sa: 6 }, pt: { mc: .25, sa: .25 } } };
const TFP = [0, .1, .25, .5, 1];
const GR = ['10', '11', '12'];
const loading = v => { v.innerHTML = '<p class="mut">Đang tải nội dung…</p>'; };
const failed = (v, e) => { v.innerHTML = '<div class="card"><h2>Chưa tải được nội dung</h2><p class="mut">Kiểm tra kết nối rồi tải lại trang. (' + esc(e && e.message) + ')</p></div>'; };
function chapById(D, id) { for (const g of GR) for (const c of D[g]) if (c.id === id) return c; return null; }

// ---------- hình minh hoạ
const HERO_LY = '<svg viewBox="0 0 420 220" aria-hidden="true"><g fill="none" stroke-linecap="round">' +
  [20, 42, 64, 86, 108, 130].map(r => '<circle cx="300" cy="70" r="' + r + '" stroke="#fff" stroke-opacity=".13" stroke-width="2"/><circle cx="300" cy="150" r="' + r + '" stroke="#fff" stroke-opacity=".13" stroke-width="2"/>').join('') +
  '<path d="M0 110 C 26 50, 52 50, 78 110 S 130 170, 156 110 S 208 50, 234 110 S 286 170, 312 110 S 364 50, 390 110 S 442 170, 468 110" stroke="#ac94e8" stroke-width="6"/>' +
  '<path d="M0 110 H420" stroke="#fff" stroke-opacity=".25" stroke-dasharray="4 7" stroke-width="2"/></g><circle cx="300" cy="70" r="7" fill="#fff"/><circle cx="300" cy="150" r="7" fill="#fff"/><circle cx="117" cy="140" r="9" fill="#6cc3c1"/><circle cx="195" cy="80" r="9" fill="#6cc3c1"/></svg>';
const HERO_TOAN = '<svg viewBox="0 0 420 220" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M20 200 H400 M60 210 V12" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' +
  [100, 140, 180, 220, 260, 300, 340, 380].map(x => '<path d="M' + x + ' 200 V20" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>').join('') +
  '<path d="M70 30 Q 190 330 330 40" stroke="#d993b6" stroke-width="6"/><path d="M40 170 C 120 170, 140 60, 220 70 S 330 150, 400 60" stroke="#ac94e8" stroke-width="5" stroke-dasharray="1 12"/>' +
  '<path d="M120 196 L 330 60" stroke="#fff" stroke-opacity=".5" stroke-width="3"/></g><circle cx="200" cy="181" r="8" fill="#fff"/><text x="214" y="176" fill="#fff" font-size="18" font-weight="800" font-family="Nunito">I</text></svg>';

// ---------- trang khối lớp (công thức)
function gradePage(v, subj, g) {
  const X = SUB[subj]; if (!GR.includes(g)) g = '11';
  loading(v);
  load(X.name).then(D => {
    const chs = D[g];
    v.innerHTML = '<div class="top"><div><a class="btn sm gh" href="#' + X.base + '">← ' + X.label + '</a><h1 style="margin-top:10px">' + X.label + ' ' + g + ' — công thức & lưu ý</h1><p class="sub">Bám SGK Kết nối tri thức (Chương trình 2018). Bấm vào chương để mở; cuối mỗi chương có bài luyện kèm lời giải.</p></div><input id="gq" placeholder="Tìm công thức, ví dụ: tiệm cận" style="max-width:300px" aria-label="Tìm trong ' + X.label + ' ' + g + '"></div>' +
      '<div class="tabs">' + GR.map(x => '<a class="tab' + (x === g ? ' on' : '') + '" href="#' + X.base + '-' + x + '" style="text-decoration:none;color:inherit">Lớp ' + x + '</a>').join('') + '<a class="tab" href="#' + X.exam + '-' + g + '" style="text-decoration:none;color:inherit">' + (subj === 'ly' ? 'Đề online lớp ' + g : 'Luyện đề lớp ' + g) + '</a></div>' +
      chs.map(c => '<details class="ch" data-c="' + c.id + '"><summary><span style="flex:1;min-width:12ch">' + esc(c.t) + '</span><span class="chip" style="font-weight:700">' + c.ls.length + ' bài · ' + c.ex.length + ' câu</span></summary><div class="chb">' +
        c.ls.map((l, li) => '<div class="les" data-li="' + li + '"><h3>' + esc(l.t) + '</h3><ul class="fl">' + l.f.map(f => '<li>' + rt(f) + '</li>').join('') + '</ul>' + l.n.map(n => '<div class="note"><b>Lưu ý:</b> ' + rt(n) + '</div>').join('') + lesX(l) + (l.s.length ? '<div class="row" style="margin-top:8px">' + l.s.map(s => SIMS[s] ? '<a class="btn sm ac" href="#ly-sim-' + s + '">Mô phỏng: ' + esc(SIMS[s].t) + '</a>' : '').join('') + '</div>' : '') + '</div>').join('') +
        '<div class="row" style="margin-top:16px"><button class="btn" data-prac>Luyện bài chương này (' + c.ex.length + ' câu)</button><button class="btn gh" data-weak>Đánh dấu là phần yếu</button></div></div></details>').join('');
    $$('details.ch', v).forEach(d => {
      d.addEventListener('toggle', () => { if (d.open && !d.dataset.tx) { d.dataset.tx = 1; tex(d); } });
      const c = chs.find(x => x.id === d.dataset.c);
      d.querySelector('[data-prac]').onclick = () => practice(v, subj, c);
      d.querySelector('[data-weak]').onclick = () => addWeakDialog(subj, g, c.id);
    });
    const gq = $('#gq');
    gq.oninput = () => {
      const q = gq.value.trim().toLowerCase();
      $$('details.ch', v).forEach(d => {
        const c = chs.find(x => x.id === d.dataset.c); let any = !q || c.t.toLowerCase().includes(q);
        $$('.les', d).forEach(el => { const l = c.ls[+el.dataset.li]; const hit = !q || (l.t + ' ' + l.f.join(' ') + ' ' + l.n.join(' ') + ' ' + (l.kh || []).join(' ')).toLowerCase().includes(q); el.hidden = !hit && !c.t.toLowerCase().includes(q); if (hit) any = true; });
        d.hidden = !any; if (q && any && !d.open) d.open = true;
      });
    };
  }).catch(e => failed(v, e));
}
function practice(v, subj, c) { location.hash = SUB[subj].base + '-luyen-' + c.id; }

// ---------- ngân hàng đề & mã đề
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildTest(D, subj, g, seed) {
  const X = SUB[subj], r = rng(seed), chs = g === '00' ? GR.flatMap(x => D[x]) : D[g], all = chs.flatMap(c => c.ex);
  const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return ['mc', 'tf', 'sa'].flatMap(t => sh(all.filter(e => e.t === t)).slice(0, X.L[t]));
}
function parseCode(s) { const m = String(s || '').trim().toUpperCase().match(/^([TL])(10|11|12|00)-(\d{1,6})$/); return m ? { subj: m[1] === 'T' ? 'toan' : 'ly', g: m[2], seed: +m[3] } : null; }
const codeOf = (subj, g, seed) => SUB[subj].pre + g + '-' + String(seed).padStart(2, '0');
const NCAT = 10;
const shortCh = t => String(t || '').replace(/^Chương\s+[IVXLC\d]+\.?\s*/i, '').replace(/^Bài\s+\d+\.?\s*/i, '');
const minutesFor = (subj, n) => { const X = SUB[subj], full = X.L.mc + X.L.tf + X.L.sa; return n >= full ? X.full : Math.max(10, Math.round(X.full * n / full)); };
function saOk(u, a) {
  const n = s => String(s || '').replace(/\s/g, '').replace(',', '.').replace(/^\+/, '').toLowerCase();
  const x = n(u); if (!x) return false;
  return String(a).split('|').some(b => { const y = n(b); if (/^-?\d*\.?\d+$/.test(x) && /^-?\d*\.?\d+$/.test(y)) return Math.abs(parseFloat(x) - parseFloat(y)) < 1e-6; return x === y; });
}

// ---------- động cơ làm bài
let EXT = null;
function runExam(v, cfg) {
  const X = SUB[cfg.subj], qs = cfg.qs;
  const ans = qs.map(q => q.t === 'tf' ? [null, null, null, null] : null);
  let done = false, tmr = null, end = cfg.min ? Date.now() + cfg.min * 60000 : 0;
  S.busy = true;
  const parts = [['mc', 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn'], ['tf', 'PHẦN II. Câu trắc nghiệm đúng sai'], ['sa', 'PHẦN III. Câu trắc nghiệm trả lời ngắn']];
  const qHTML = (q, i, k) => {
    let b = '<div class="q" id="q' + i + '"><div class="qh">Câu ' + k + (q.ai ? ' <span class="chip">Claude tạo</span>' : '') + '<span class="sp"></span><span class="xs mut" data-st></span></div><div>' + rt(q.q) + '</div>';
    if (q.t === 'mc') b += '<div class="opts" style="margin-top:10px">' + q.o.map((o, j) => '<label class="opt" data-o="' + j + '"><input type="radio" name="r' + i + '" value="' + j + '"><b class="k">' + 'ABCD'[j] + '.</b><span>' + rt(o) + '</span></label>').join('') + '</div>';
    if (q.t === 'tf') b += '<div style="margin-top:8px">' + q.st.map((s, j) => '<div class="tfr" data-j="' + j + '"><b>' + 'abcd'[j] + ')</b><div>' + rt(s[0]) + '</div><div class="tg"><button type="button" data-v="1">Đúng</button><button type="button" data-v="0">Sai</button></div></div>').join('') + '</div>';
    if (q.t === 'sa') b += '<input data-sa style="margin-top:10px;max-width:280px" inputmode="decimal" autocomplete="off" placeholder="Đáp án (ví dụ 2,45)">';
    return b + '<div data-res></div></div>';
  };
  let html = '<div class="top"><div><a class="btn sm gh" href="' + esc(cfg.back) + '">← Thoát</a><h1 style="margin-top:10px">' + esc(cfg.title) + '</h1><p class="sub">' + qs.length + ' câu' + (cfg.code ? ' · mã đề <b>' + esc(cfg.code) + '</b>' : '') + (cfg.min ? ' · ' + cfg.min + ' phút' : '') + '. Điểm: trắc nghiệm ' + String(X.pt.mc).replace('.', ',') + ' đ/câu; đúng/sai 0,1 – 0,25 – 0,5 – 1 đ theo số ý đúng; trả lời ngắn ' + String(X.pt.sa).replace('.', ',') + ' đ/câu.</p></div></div>' +
    '<div class="card xbar"><div class="row"><b id="xcnt"></b><span class="sp"></span><b id="xtime" style="font-variant-numeric:tabular-nums"></b><button class="btn" id="xsub">Nộp bài</button></div></div><div id="xsum"></div>';
  let idx = 0;
  for (const [t, name] of parts) { const L = qs.map((q, i) => [q, i]).filter(([q]) => q.t === t); if (!L.length) continue; html += '<h2 style="margin:22px 0 10px">' + name + '</h2>' + L.map(([q, i], k) => qHTML(q, i, k + 1)).join(''); idx += L.length; }
  html += '<div class="row" style="margin-top:16px"><button class="btn" id="xsub2">Nộp bài</button></div>';
  v.innerHTML = html; tex(v);
  const cnt = () => { const n = ans.filter((a, i) => qs[i].t === 'tf' ? a.every(x => x != null) : a != null && a !== '').length; $('#xcnt').textContent = 'Đã làm ' + n + '/' + qs.length; };
  qs.forEach((q, i) => {
    const el = $('#q' + i);
    if (q.t === 'mc') $$('input[type=radio]', el).forEach(r => r.onchange = () => { ans[i] = +r.value; $$('.opt', el).forEach(o => o.classList.toggle('sel', +o.dataset.o === ans[i])); cnt(); });
    if (q.t === 'tf') $$('.tfr', el).forEach(row => $$('button', row).forEach(b => b.onclick = () => { if (done) return; ans[i][+row.dataset.j] = b.dataset.v === '1'; $$('button', row).forEach(x => x.classList.toggle('on', x === b)); cnt(); }));
    if (q.t === 'sa') $('[data-sa]', el).oninput = e => { ans[i] = e.target.value; cnt(); };
  });
  cnt();
  clearInterval(EXT);
  const tick = () => { if (!end || done) return; const xt = $('#xtime'); if (!xt) { clearInterval(tmr); return; } const r = Math.max(0, Math.round((end - Date.now()) / 1000)); xt.textContent = 'Còn ' + String(Math.floor(r / 60)).padStart(2, '0') + ':' + String(r % 60).padStart(2, '0'); if (r <= 0) { toast('Hết giờ — bài đã được nộp'); submit(); } };
  if (end) { EXT = tmr = setInterval(tick, 1000); tick(); }
  const submit = () => {
    if (done) return; done = true; clearInterval(tmr); S.busy = false;
    let pts = 0, max = 0, right = 0;
    qs.forEach((q, i) => {
      const el = $('#q' + i); let ok = false, p = 0;
      if (q.t === 'mc') { max += X.pt.mc; ok = ans[i] === q.a; p = ok ? X.pt.mc : 0; $$('.opt', el).forEach(o => { const j = +o.dataset.o; o.querySelector('input').disabled = true; if (j === q.a) o.classList.add('good'); else if (j === ans[i]) o.classList.add('badd'); }); }
      if (q.t === 'tf') { max += 1; const n = q.st.reduce((s, x, j) => s + (ans[i][j] === x[1] ? 1 : 0), 0); p = TFP[n]; ok = n === 4; $$('.tfr', el).forEach(row => { const j = +row.dataset.j, tv = q.st[j][1]; $$('button', row).forEach(b => { b.disabled = true; const bv = b.dataset.v === '1'; if (bv === tv) b.classList.add('good'); else if (ans[i][j] === bv) b.classList.add('badd'); }); }); $('[data-st]', el).textContent = n + '/4 ý đúng'; }
      if (q.t === 'sa') { max += X.pt.sa; ok = saOk(ans[i], q.a); p = ok ? X.pt.sa : 0; $('[data-sa]', el).disabled = true; }
      pts += p; if (ok) right++; q._ok = ok;
      el.classList.add(ok ? 'ok' : 'no');
      $('[data-res]', el).innerHTML = '<p style="margin:10px 0 0"><b style="color:' + (ok ? 'var(--ok)' : 'var(--bad)') + '">' + (ok ? 'Đúng' : q.t === 'tf' ? 'Chưa đúng hết' : 'Sai') + '</b> · +' + String(Math.round(p * 100) / 100).replace('.', ',') + ' điểm' +
        (q.t === 'mc' ? ' · Đáp án: ' + 'ABCD'[q.a] : q.t === 'tf' ? ' · Đáp án: ' + q.st.map((x, j) => 'abcd'[j] + ') ' + (x[1] ? 'Đ' : 'S')).join(', ') : ' · Đáp án: ' + esc(String(q.a).split('|')[0].replace('.', ','))) + '</p>' +
        '<details class="sol"><summary>Lời giải chi tiết</summary><div>' + rt(q.L) + '</div></details><details class="sol"><summary>Trình bày ngắn gọn (như đi thi)</summary><div>' + rt(q.G) + '</div></details>';
    });
    const sc10 = max ? pts / max * 10 : 0;
    S.st.scores = (S.st.scores || []).concat([{ d: today(), subj: cfg.subj, title: cfg.title, code: cfg.code || '', sc: Math.round(sc10 * 100) / 100, pts: Math.round(pts * 100) / 100, max, n: qs.length, right }]).slice(-120);
    if (cfg.weakId) { const w = (S.st.weak || []).find(x => x.id === cfg.weakId); if (w) w.att = (w.att || []).concat([{ d: today(), sc: Math.round(sc10 * 10) / 10 }]).slice(-20); }
    save();
    const wrongCh = [...new Set(qs.filter(q => !q._ok && q.ch).map(q => q.ch))];
    $('#xsum').innerHTML = '<section class="card" style="margin-top:16px"><div class="row" style="align-items:flex-end"><div><div class="score">' + sc10.toFixed(2).replace('.', ',') + '<span style="font-size:22px">/10</span></div><p class="mut" style="margin:6px 0 0">' + String(Math.round(pts * 100) / 100).replace('.', ',') + '/' + String(max).replace('.', ',') + ' điểm thô · đúng hoàn toàn ' + right + '/' + qs.length + ' câu</p></div><span class="sp"></span><button class="btn gh" id="xagain">Làm lại</button>' + (wrongCh.length && !cfg.weakId ? '<button class="btn" id="xweak">Thêm chương sai vào Phần yếu (' + wrongCh.length + ')</button>' : '') + '</div><p class="sm" style="margin:12px 0 0">Xem lời giải ngay dưới mỗi câu. Câu sai được viền đỏ.</p></section>';
    $('#xsub').disabled = true; $('#xsub2').disabled = true; $('#xtime').textContent = '';
    $('#xagain').onclick = () => { qs.forEach(q => delete q._ok); runExam(v, cfg); window.scrollTo(0, 0); };
    const xw = $('#xweak'); if (xw) xw.onclick = () => { let n = 0; for (const id of wrongCh) { if ((S.st.weak || []).some(w => w.ch === id && !w.done)) continue; const g = id.slice(1, 3); S.st.weak.push({ id: uid(), subj: id[0] === 'm' ? 'toan' : 'ly', g, ch: id, li: -1, note: 'Làm sai trong ' + (cfg.code ? 'đề ' + cfg.code : '"' + cfg.title + '"') + ' ngày ' + fd(today()), d: today(), done: false, att: [], gen: [] }); n++; } save(); toast(n ? 'Đã thêm ' + n + ' phần yếu' : 'Các chương này đã có trong Phần yếu'); xw.disabled = true; };
    tex(v); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const ask = () => { if (done) return; const left = ans.filter((a, i) => qs[i].t === 'tf' ? a.some(x => x == null) : a == null || a === '').length; if (left) confirmBox('Còn ' + left + ' câu chưa làm xong. Nộp bài luôn?', submit, 'Nộp bài'); else submit(); };
  $('#xsub').onclick = ask; $('#xsub2').onclick = ask;
  return () => { clearInterval(tmr); clearInterval(EXT); S.busy = false; };
}

// ---------- phòng thi: danh mục mã đề, xem trước, tải Word
const bankOf = (D, g) => (g === '00' ? GR.flatMap(x => D[x]) : D[g]).flatMap(c => c.ex);
const bestOf = code => { const L = (S.st.scores || []).filter(x => x.code === code); return L.length ? { n: L.length, best: Math.max(...L.map(x => x.sc)) } : null; };
const vn2 = x => String(Math.round(x * 100) / 100).replace('.', ',');
function examRoom(v, subj, g0) {
  const X = SUB[subj]; const g = GR.includes(g0) || g0 === '00' ? g0 : '11';
  loading(v);
  load(X.name).then(D => {
    const all = bankOf(D, g), c = { mc: all.filter(e => e.t === 'mc').length, tf: all.filter(e => e.t === 'tf').length, sa: all.filter(e => e.t === 'sa').length };
    const few = c.mc <= X.L.mc && c.tf <= X.L.tf && c.sa <= X.L.sa, part = c.mc <= X.L.mc || c.tf <= X.L.tf || c.sa <= X.L.sa;
    const hist = (S.st.scores || []).filter(s => s.subj === subj).slice(-10).reverse();
    const rows = Array.from({ length: NCAT }, (_, i) => {
      const seed = i + 1, code = codeOf(subj, g, seed), qs = buildTest(D, subj, g, seed), chs = [...new Set(qs.map(q => q.ch))].map(id => shortCh((chapById(D, id) || {}).t)).filter(Boolean), b = bestOf(code);
      return '<tr><td><b>Đề ' + String(seed).padStart(2, '0') + '</b></td><td><button class="codeb" data-cp="' + code + '" title="Bấm để copy mã">' + code + '</button></td><td class="sm">' + qs.filter(q => q.t === 'mc').length + ' TN · ' + qs.filter(q => q.t === 'tf').length + ' Đ/S · ' + qs.filter(q => q.t === 'sa').length + ' TLN · ' + minutesFor(subj, qs.length) + ' phút<div class="xs mut">' + esc(chs.slice(0, 4).join(' · ') + (chs.length > 4 ? ' · …' : '')) + '</div></td><td class="sm">' + (b ? '<b style="color:' + (b.best >= 8 ? 'var(--ok)' : b.best >= 6.5 ? 'var(--acc)' : 'var(--bad)') + '">' + vn2(b.best) + '</b>/10 · ' + b.n + ' lần' : '<span class="mut">Chưa làm</span>') + '</td><td style="white-space:nowrap"><a class="btn sm gh" href="#' + X.exam + '-xem-' + code + '">Xem trước</a> <a class="btn sm" href="#' + X.exam + '-ma-' + code + '">Làm bài</a> <button class="btn sm gh" data-word="' + code + '" title="Tải file Word để in">Word</button></td></tr>';
    }).join('');
    v.innerHTML = '<div class="top"><div><a class="btn sm gh" href="#' + X.base + '">← ' + X.label + '</a><h1 style="margin-top:10px">' + (subj === 'ly' ? 'Phòng thi Vật lý' : 'Luyện đề Toán') + '</h1><p class="sub">Định dạng đề tốt nghiệp THPT từ 2025: ' + X.L.mc + ' câu trắc nghiệm 4 lựa chọn · ' + X.L.tf + ' câu đúng/sai · ' + X.L.sa + ' câu trả lời ngắn, ' + X.full + ' phút. Mỗi đề có mã — cùng mã luôn ra cùng đề.</p></div><div class="seg"><a class="' + (subj === 'toan' ? 'on' : '') + '" href="#toan-thi-' + g + '">Toán</a><a class="' + (subj === 'ly' ? 'on' : '') + '" href="#ly-thi-' + g + '">Vật lý</a></div></div>' +
      '<div class="tabs" role="tablist">' + GR.concat(['00']).map(x => '<a class="tab' + (x === g ? ' on' : '') + '" href="#' + X.exam + '-' + x + '" role="tab" aria-selected="' + (x === g) + '">' + (x === '00' ? 'Tổng hợp 10–12' : 'Lớp ' + x) + '</a>').join('') + '</div>' +
      '<section class="card"><div class="row"><h2 style="margin:0">Danh mục đề ' + (g === '00' ? 'tổng hợp' : 'lớp ' + g) + '</h2><span class="sp"></span><span class="pill">Ngân hàng: ' + c.mc + ' TN · ' + c.tf + ' Đ/S · ' + c.sa + ' TLN</span></div>' +
      (few ? '<p class="note">Ngân hàng phạm vi này chưa nhiều hơn số câu một đề, nên các mã đề có cùng câu hỏi, chỉ khác thứ tự. Chọn “Tổng hợp 10–12” để có đề khác nhau.</p>' : part ? '<p class="note">Một số phần của ngân hàng chưa nhiều hơn số câu một đề, nên các đề có thể trùng câu ở phần đó.</p>' : '') +
      '<div class="scroll"><table class="stack cat"><thead><tr><th>Đề</th><th>Mã đề</th><th>Nội dung</th><th>Kết quả</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="xs mut" style="margin:8px 0 0">Bấm vào mã đề để copy. “Word” tải đề dạng .docx (công thức là phương trình Word thật) — chọn kèm đáp án hoặc lời giải khi tải.</p></section>' +
      '<div class="grid g2"><section class="card"><h2>Đề ngẫu nhiên</h2><p class="sm mut" style="margin-top:-4px">Tạo một mã đề mới trong phạm vi đang chọn.</p><label class="tk"><input type="checkbox" id="etm" checked> Bấm giờ như thi thật</label><div class="row" style="margin-top:12px"><button class="btn" id="ego">Vào phòng thi</button><button class="btn gh" id="eprev">Xem trước đề ngẫu nhiên</button></div></section>' +
      '<section class="card"><h2>Nhập mã đề</h2><p class="sm mut" style="margin-top:-4px">Ví dụ <b>' + X.pre + g + '-01</b>. Mã có dạng <b>' + X.pre + '</b> + lớp (10, 11, 12 hoặc 00 là tổng hợp) + số đề.</p><div class="row" style="flex-wrap:nowrap"><input id="ecode" placeholder="' + X.pre + g + '-01" autocapitalize="characters"><button class="btn gh" id="ecprev">Xem</button><button class="btn" id="ecgo">Làm</button></div></section></div>' +
      '<section class="card"><h2>Lịch sử làm bài</h2>' + (hist.length ? '<div class="scroll"><table class="stack"><thead><tr><th>Ngày</th><th>Bài</th><th>Mã đề</th><th>Điểm</th><th></th></tr></thead><tbody>' + hist.map(h => '<tr><td>' + fd(h.d) + '</td><td>' + esc(h.title) + '</td><td>' + esc(h.code || '—') + '</td><td><b>' + String(h.sc).replace('.', ',') + '</b>/10</td><td>' + (h.code ? '<button class="btn sm gh" data-redo="' + esc(h.code) + '">Làm lại</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="mut">Chưa có bài nào.</p>') + '</section>';
    const rnd = () => codeOf(subj, g, 1000 + Math.floor(Math.random() * 9000));
    $('#ego').onclick = () => { location.hash = X.exam + '-ma-' + rnd() + ($('#etm').checked ? '' : '-nt'); };
    $('#eprev').onclick = () => { location.hash = X.exam + '-xem-' + rnd(); };
    const byCode = (c, how) => { const p = parseCode(c); if (!p) { toast('Mã đề chưa đúng dạng, ví dụ ' + X.pre + g + '-01'); return; } location.hash = SUB[p.subj].exam + '-' + how + '-' + codeOf(p.subj, p.g, p.seed); };
    $('#ecgo').onclick = () => byCode($('#ecode').value, 'ma'); $('#ecprev').onclick = () => byCode($('#ecode').value, 'xem'); $('#ecode').addEventListener('keydown', e => { if (e.key === 'Enter') byCode(e.target.value, 'ma'); });
    $$('[data-redo]', v).forEach(b => b.onclick = () => byCode(b.dataset.redo, 'ma'));
    $$('[data-cp]', v).forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.cp); toast('Đã copy mã ' + b.dataset.cp); } catch (e) { toast('Mã đề: ' + b.dataset.cp); } });
    $$('[data-word]', v).forEach(b => b.onclick = () => { const p = parseCode(b.dataset.word); wordDialog(D, p); });
  }).catch(e => failed(v, e));
}
const PARTS = [['mc', 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.', n => 'Thí sinh trả lời từ câu 1 đến câu ' + n + '. Mỗi câu hỏi thí sinh chỉ chọn một phương án.'], ['tf', 'PHẦN II. Câu trắc nghiệm đúng sai.', n => 'Thí sinh trả lời từ câu 1 đến câu ' + n + '. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.'], ['sa', 'PHẦN III. Câu trắc nghiệm trả lời ngắn.', n => 'Thí sinh trả lời từ câu 1 đến câu ' + n + '.']];
const saAns = q => String(q.a).split('|')[0].replace('.', ',');
function examMeta(p) { const X = SUB[p.subj]; return { X, title: (p.subj === 'ly' ? 'VẬT LÍ' : 'TOÁN') + ' — ' + (p.g === '00' ? 'TỔNG HỢP LỚP 10, 11, 12' : 'LỚP ' + p.g), code: codeOf(p.subj, p.g, p.seed) }; }
function examPreview(v, subj, arg) {
  const p = parseCode(arg);
  if (!p) { v.innerHTML = '<div class="card"><h2>Mã đề không hợp lệ</h2><a class="btn" href="#' + SUB[subj].exam + '">Về phòng thi</a></div>'; return; }
  loading(v);
  load(SUB[p.subj].name).then(D => {
    const qs = buildTest(D, p.subj, p.g, p.seed), M = examMeta(p), X = M.X, min = minutesFor(p.subj, qs.length);
    const opt = { ans: false, sol: '' };
    const draw = () => {
      let h = '<div class="top"><div><a class="btn sm gh" href="#' + X.exam + '-' + p.g + '">← Danh mục đề</a><h1 style="margin-top:10px">Xem trước · ' + M.code + '</h1><p class="sub">' + qs.length + ' câu · ' + min + ' phút. Xem trước đề, rồi làm online hoặc tải Word để in.</p></div><div class="row"><a class="btn" href="#' + X.exam + '-ma-' + M.code + '">Làm bài (bấm giờ)</a><a class="btn gh" href="#' + X.exam + '-ma-' + M.code + '-nt">Làm không bấm giờ</a><button class="btn ac" id="pword">Tải Word</button></div></div>' +
        '<div class="row" style="margin-bottom:12px"><label class="tk" style="margin:0"><input type="checkbox" id="pans"' + (opt.ans ? ' checked' : '') + '> Hiện đáp án</label><label class="fld" style="display:flex;gap:8px;align-items:center;margin:0"><span class="sm" style="font-weight:700">Lời giải</span><select id="psol" style="width:auto;min-height:36px;padding:4px 10px"><option value="">Ẩn</option><option value="L"' + (opt.sol === 'L' ? ' selected' : '') + '>Chi tiết</option><option value="G"' + (opt.sol === 'G' ? ' selected' : '') + '>Ngắn gọn (như đi thi)</option></select></label></div>' +
        '<article class="paper"><div class="phd"><div><b>LvgnStu</b><div class="xs">ĐỀ LUYỆN TẬP</div></div><div style="text-align:center"><b>ĐỀ THEO CẤU TRÚC THI TỐT NGHIỆP THPT TỪ 2025</b><div>Môn: ' + esc(M.title) + '</div><div class="xs">Thời gian làm bài: ' + min + ' phút, không kể thời gian phát đề</div></div><div style="text-align:right"><span class="codeb">Mã đề ' + M.code + '</span></div></div><p class="sm">Họ, tên thí sinh: ………………………………………… Số báo danh: ………………</p>';
      for (const [t, name, ins] of PARTS) {
        const L = qs.filter(q => q.t === t); if (!L.length) continue;
        h += '<h3>' + name + '</h3><p class="xs" style="margin-top:-6px"><i>' + ins(L.length) + '</i></p>';
        L.forEach((q, k) => {
          h += '<div class="pq"><b>Câu ' + (k + 1) + '.</b> ' + rt(q.q);
          if (t === 'mc') h += '<div class="popt">' + q.o.map((o, j) => '<div' + (opt.ans && j === q.a ? ' class="ok"' : '') + '><b>' + 'ABCD'[j] + '.</b> ' + rt(o) + '</div>').join('') + '</div>';
          if (t === 'tf') h += '<div class="ptf">' + q.st.map((x, j) => '<div><b>' + 'abcd'[j] + ')</b> ' + rt(x[0]) + (opt.ans ? ' <span class="pill" style="color:' + (x[1] ? 'var(--ok)' : 'var(--bad)') + '">' + (x[1] ? 'Đúng' : 'Sai') + '</span>' : '') + '</div>').join('') + '</div>';
          if (t === 'sa' && opt.ans) h += '<div class="sm" style="margin-top:4px"><b style="color:var(--ok)">Đáp án: ' + esc(saAns(q)) + '</b></div>';
          if (t === 'mc' && opt.ans) h += '<div class="sm" style="margin-top:4px"><b style="color:var(--ok)">Đáp án: ' + 'ABCD'[q.a] + '</b></div>';
          if (opt.sol) h += '<div class="psol"><b>' + (opt.sol === 'L' ? 'Lời giải' : 'Trình bày ngắn') + ':</b> ' + rt(opt.sol === 'L' ? q.L : q.G) + '</div>';
          h += '</div>';
        });
      }
      h += '<p style="text-align:center;margin-top:18px"><b>——— HẾT ———</b></p></article>';
      v.innerHTML = h; tex(v);
      $('#pans').onchange = e => { opt.ans = e.target.checked; draw(); };
      $('#psol').onchange = e => { opt.sol = e.target.value; draw(); };
      $('#pword').onclick = () => wordDialog(D, p, opt);
    };
    draw();
  }).catch(e => failed(v, e));
}
let DLs;
async function dls() { if (DLs === undefined) { try { DLs = window.claude && window.claude.use ? await window.claude.use('downloads') : window.LV.dlShim; } catch (e) { DLs = null; } } return DLs; }
function wordDialog(D, p, o) {
  o = o || {};
  const M = examMeta(p);
  modal('<h2>Tải đề ' + M.code + ' (Word)</h2><p class="sm mut" style="margin-top:-4px">File .docx khổ A4, phông Times New Roman 12; công thức là phương trình Word nên sửa được. In thẳng hoặc chỉnh trước khi in.</p><label class="tk"><input type="checkbox" id="wk"' + (o.ans ? ' checked' : '') + '> Kèm bảng đáp án ở trang cuối</label><label class="fld" style="margin-top:10px"><span class="f">Lời giải</span><select id="ws"><option value="">Không kèm</option><option value="L"' + (o.sol === 'L' ? ' selected' : '') + '>Lời giải chi tiết (sau đáp án)</option><option value="G"' + (o.sol === 'G' ? ' selected' : '') + '>Trình bày ngắn gọn (sau đáp án)</option></select></label><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="wok">Tải file</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    $('#wok').onclick = async () => {
      const ans = $('#wk').checked, sol = $('#ws').value, btn = $('#wok'); btn.disabled = true; btn.textContent = 'Đang tạo…';
      try {
        const dl = await dls(); if (!dl) { toast('Tải file chỉ dùng được khi mở LvgnStu trong Claude'); btn.disabled = false; btn.textContent = 'Tải file'; return; }
        await kx(); const bytes = examDocx(D, p, { ans, sol });
        await dl.save({ filename: 'De ' + M.code + (ans || sol ? ' (co dap an)' : '') + '.docx', data: new Blob([bytes]) });
        closeModal(); toast('Đã tải đề ' + M.code);
      } catch (e) { if (!(e && e.code === 'declined')) toast(e && e.code === 'host_unavailable' ? 'Ứng dụng này chưa lưu file được — mở trên trình duyệt máy tính' : 'Chưa tạo được file'); console.warn(e); btn.disabled = false; btn.textContent = 'Tải file'; }
    };
  });
}
function examDocx(Dt, p, o) {
  const Wd = window.LVDOCX, qs = buildTest(Dt, p.subj, p.g, p.seed), M = examMeta(p), min = minutesFor(p.subj, qs.length);
  const D = Wd.newDoc({ font: 'Times New Roman', size: 12, title: 'Đề ' + M.code }), R = Wd.run, T = Wd.texRuns;
  D.p(R('LvgnStu — ĐỀ LUYỆN TẬP', { b: true }), { align: 'center', after: 0 });
  D.p(R('ĐỀ THEO CẤU TRÚC THI TỐT NGHIỆP THPT TỪ 2025', { b: true }), { align: 'center', after: 0 });
  D.p(R('Môn: ' + M.title, { b: true }), { align: 'center', after: 0 });
  D.p(R('Thời gian làm bài: ' + min + ' phút, không kể thời gian phát đề', { i: true }), { align: 'center', after: 120 });
  D.p(R('Họ, tên thí sinh: ……………………………………………\tSố báo danh: ……………\tMã đề: ') + R(M.code, { b: true }), { tabs: [6000, 8200], bdrBottom: true, after: 160 });
  const idx = {};
  for (const [t, name, ins] of PARTS) {
    const L = qs.filter(q => q.t === t); if (!L.length) continue;
    D.p(R(name, { b: true }) + R(' ' + ins(L.length), { i: true }), { before: 160, after: 80, keepNext: true });
    L.forEach((q, k) => {
      idx[t] = (idx[t] || 0) + 1;
      D.p(R('Câu ' + (k + 1) + '. ', { b: true }) + T(q.q), { keepNext: true, after: 40 });
      if (t === 'mc') q.o.forEach((x, j) => D.p(R('ABCD'[j] + '. ', { b: true }) + T(x), { ind: 284, after: 20, keepNext: j < 3 }));
      if (t === 'tf') q.st.forEach((x, j) => D.p(R('abcd'[j] + ') ', { b: true }) + T(x[0]), { ind: 284, after: 20, keepNext: j < 3 }));
    });
  }
  D.p(R('——— HẾT ———', { b: true }), { align: 'center', before: 240 });
  if (o.ans || o.sol) {
    D.p(R('ĐÁP ÁN — MÃ ĐỀ ' + M.code, { b: true, sz: 14 }), { align: 'center', pageBreak: true, after: 160 });
    const mc = qs.filter(q => q.t === 'mc'), tf = qs.filter(q => q.t === 'tf'), sa = qs.filter(q => q.t === 'sa');
    if (mc.length) { D.p(R('Phần I', { b: true })); for (let s = 0; s < mc.length; s += 12) { const sl = mc.slice(s, s + 12); D.add(Wd.table([[R('Câu', { b: true })].concat(sl.map((_, i) => R(String(s + i + 1), { b: true }))), [R('Chọn', { b: true })].concat(sl.map(q => R('ABCD'[q.a])))], { center: true, head: true, widths: [1000].concat(sl.map(() => Math.floor(8638 / sl.length))) })); } }
    if (tf.length) { D.p(R('Phần II', { b: true })); D.add(Wd.table([[R('Câu', { b: true }), R('a)', { b: true }), R('b)', { b: true }), R('c)', { b: true }), R('d)', { b: true })]].concat(tf.map((q, i) => [R(String(i + 1))].concat(q.st.map(x => R(x[1] ? 'Đúng' : 'Sai'))))), { center: true, head: true })); }
    if (sa.length) { D.p(R('Phần III', { b: true })); D.add(Wd.table([[R('Câu', { b: true })].concat(sa.map((_, i) => R(String(i + 1), { b: true }))), [R('Đáp án', { b: true })].concat(sa.map(q => R(saAns(q))))], { center: true, head: true })); }
    D.p(R('Cách tính điểm: Phần I mỗi câu ' + String(SUB[p.subj].pt.mc).replace('.', ',') + ' điểm; Phần II mỗi câu đúng 1, 2, 3, 4 ý được 0,1 – 0,25 – 0,5 – 1 điểm; Phần III mỗi câu ' + String(SUB[p.subj].pt.sa).replace('.', ',') + ' điểm.', { i: true, sz: 11 }), { before: 120 });
  }
  if (o.sol) {
    D.p(R(o.sol === 'L' ? 'LỜI GIẢI CHI TIẾT' : 'LỜI GIẢI NGẮN GỌN', { b: true, sz: 14 }), { align: 'center', pageBreak: true, after: 160 });
    for (const [t, name] of PARTS) {
      const L = qs.filter(q => q.t === t); if (!L.length) continue;
      D.p(R(name.replace(/\.$/, ''), { b: true }), { before: 120, keepNext: true });
      L.forEach((q, k) => D.p(R('Câu ' + (k + 1) + '. ', { b: true }) + T(o.sol === 'L' ? q.L : q.G), { after: 80 }));
    }
  }
  return D.build();
}
function examByCode(v, subj, arg) {
  const nt = /-NT$/i.test(arg), p0 = parseCode(arg.replace(/-NT$/i, '')), p = p0, code = p ? codeOf(p.subj, p.g, p.seed) : '';
  if (!p) { v.innerHTML = '<div class="card"><h2>Mã đề không hợp lệ</h2><a class="btn" href="#' + SUB[subj].exam + '">Về phòng thi</a></div>'; return; }
  loading(v); let clean = null;
  load(SUB[p.subj].name).then(D => { const qs = buildTest(D, p.subj, p.g, p.seed).map(q => clone(q)); clean = runExam(v, { subj: p.subj, title: (p.subj === 'ly' ? 'Đề Vật lý ' : 'Đề Toán ') + (p.g === '00' ? 'tổng hợp' : 'lớp ' + p.g), code, qs, min: nt ? 0 : minutesFor(p.subj, qs.length), back: '#' + SUB[p.subj].exam }); }).catch(e => failed(v, e));
  return () => { if (clean) clean(); };
}
function chapterPractice(v, subj, id) {
  loading(v); let clean = null;
  load(SUB[subj].name).then(D => { const c = chapById(D, id); if (!c) { v.innerHTML = '<div class="card"><h2>Không tìm thấy chương</h2></div>'; return; } clean = runExam(v, { subj, title: 'Luyện: ' + c.t, qs: c.ex.map(q => clone(q)), back: '#' + SUB[subj].base + '-' + c.g, chs: [c.id] }); }).catch(e => failed(v, e));
  return () => { if (clean) clean(); };
}

// ---------- trang chủ môn
function hub(v, subj) {
  const X = SUB[subj];
  v.innerHTML = '<section class="hero"><div><h1>' + (subj === 'ly' ? 'Vật lý' : 'Toán') + '</h1><p>' + (subj === 'ly' ? 'Công thức và lý thuyết Vật lý 10 – 11 – 12 theo từng chương, mô phỏng tương tác và phòng thi theo định dạng đề tốt nghiệp mới.' : 'Toàn bộ công thức Toán 10 – 11 – 12 kèm lưu ý dễ sai, bài luyện 3 dạng có lời giải chi tiết và trình bày ngắn gọn.') + '</p><div class="row" style="margin-top:16px"><a class="btn ac" href="#lop">Chọn lớp</a><a class="btn gh" href="#' + X.exam + '">' + (subj === 'ly' ? 'Nhập mã đề' : 'Luyện đề') + '</a>' + (subj === 'toan' ? '<a class="btn gh" href="#phanyeu">Phần yếu của mình</a>' : '') + '</div></div>' + (subj === 'ly' ? HERO_LY : HERO_TOAN) + '</section>' +
    '<h2 style="margin:28px 0 12px" id="lopc">Bạn đang học lớp nào?</h2><div class="grid g3" id="gcards">' + GR.map(g => '<div class="gcard" style="--k:' + X.col + '"><div class="big">' + g + '</div><div style="font-weight:800;margin:6px 0 2px">' + X.label + ' lớp ' + g + '</div><div class="sm mut" data-n="' + g + '">…</div><div class="row" style="margin-top:12px"><a class="btn sm" href="#' + X.base + '-' + g + '">Công thức & lý thuyết</a><a class="btn sm gh" href="#' + X.exam + '-' + g + '">' + (subj === 'ly' ? 'Đề online' : 'Luyện đề') + '</a></div></div>').join('') + '</div>' +
    (subj === 'ly' ? '<h2 style="margin:28px 0 12px">Mô phỏng — bắt đầu học ngay</h2><div class="grid g3">' + Object.keys(SIMS).map(k => '<a class="gcard" href="#ly-sim-' + k + '"><span class="chip">Lớp ' + SIMS[k].g + '</span><div style="font-weight:800;font-size:18px;margin:8px 0 4px">' + esc(SIMS[k].t) + '</div><div class="sm mut">' + esc(SIMS[k].d) + '</div></a>').join('') + '</div>' : '') +
    '<h2 style="margin:28px 0 12px">' + (subj === 'ly' ? 'Vào phòng thi' : 'Điểm gần đây') + '</h2><section class="card" id="hscore"></section>';
  const go = $('a[href="#lop"]', v); go.onclick = e => { e.preventDefault(); $('#lopc').scrollIntoView({ behavior: 'smooth' }); };
  const hist = (S.st.scores || []).filter(s => s.subj === subj).slice(-6).reverse();
  $('#hscore').innerHTML = (subj === 'ly' ? '<div class="row"><input id="hcode" placeholder="Nhập mã đề, ví dụ L11-01" style="max-width:320px"><button class="btn" id="hcgo">Vào phòng thi</button><a class="btn gh" href="#ly-thi">Tạo đề mới</a></div>' : '') +
    (hist.length ? '<table style="margin-top:10px"><tbody>' + hist.map(h => '<tr><td>' + fd(h.d) + '</td><td>' + esc(h.title) + (h.code ? ' · ' + esc(h.code) : '') + '</td><td style="text-align:right"><b>' + String(h.sc).replace('.', ',') + '</b>/10</td></tr>').join('') + '</tbody></table>' : '<p class="mut" style="margin:10px 0 0">Chưa có bài làm nào.</p>');
  const hc = $('#hcgo'); if (hc) { const f = () => { const c = $('#hcode').value; const p = parseCode(c); if (!p) { toast('Mã đề dạng L11-01'); return; } location.hash = SUB[p.subj].exam + '-ma-' + codeOf(p.subj, p.g, p.seed); }; hc.onclick = f; $('#hcode').addEventListener('keydown', e => { if (e.key === 'Enter') f(); }); }
  load(X.name).then(D => GR.forEach(g => { const el = $('[data-n="' + g + '"]', v); if (el) el.textContent = D[g].length + ' chương · ' + D[g].reduce((s, c) => s + c.ls.length, 0) + ' bài · ' + D[g].reduce((s, c) => s + c.ex.length, 0) + ' câu luyện'; })).catch(() => {});
}

// ---------- Phần yếu
function addWeakDialog(subj, g, chId) {
  Promise.all([load('math'), load('physics')]).then(([M, P]) => {
    const DD = { toan: M, ly: P };
    modal('<h2>Ghi lại phần yếu</h2><div class="stack"><div class="grid g2"><label class="fld"><span class="f">Môn</span><select id="ws">' + ['toan', 'ly'].map(s => '<option value="' + s + '"' + (s === subj ? ' selected' : '') + '>' + SUB[s].label + '</option>').join('') + '</select></label><label class="fld"><span class="f">Lớp</span><select id="wg">' + GR.map(x => '<option' + (x === g ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label></div><label class="fld"><span class="f">Chương</span><select id="wc"></select></label><label class="fld"><span class="f">Bài (tuỳ chọn)</span><select id="wl"></select></label><label class="fld"><span class="f">Mình yếu ở chỗ nào?</span><textarea id="wn" rows="3" placeholder="Ví dụ: hay nhầm dấu khi giải bất phương trình lôgarit cơ số nhỏ hơn 1"></textarea></label></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="wok">Lưu phần yếu</button></div>', m => {
      m.querySelector('[data-x]').onclick = closeModal;
      const fillC = () => { const D = DD[$('#ws').value][$('#wg').value]; $('#wc').innerHTML = D.map(c => '<option value="' + c.id + '"' + (c.id === chId ? ' selected' : '') + '>' + esc(c.t) + '</option>').join(''); fillL(); };
      const fillL = () => { const c = chapById(DD[$('#ws').value], $('#wc').value); $('#wl').innerHTML = '<option value="-1">Cả chương</option>' + (c ? c.ls.map((l, i) => '<option value="' + i + '">' + esc(l.t) + '</option>').join('') : ''); };
      $('#ws').onchange = fillC; $('#wg').onchange = fillC; $('#wc').onchange = fillL; fillC();
      $('#wok').onclick = () => { const s = $('#ws').value; S.st.weak.push({ id: uid(), subj: s, g: $('#wg').value, ch: $('#wc').value, li: +$('#wl').value, note: $('#wn').value.trim(), d: today(), done: false, att: [], gen: [] }); save(); closeModal(); toast('Đã lưu vào Phần yếu'); if (location.hash === '#phanyeu') route(true); };
    });
  }).catch(() => toast('Chưa tải được nội dung'));
}
function fromAI(o, ch) {
  if (!o || typeof o !== 'object') return null; const L = String(o.detail || ''), G = String(o.short || ''), q = String(o.q || '');
  if (!q) return null;
  if (o.type === 'mc' && Array.isArray(o.options) && o.options.length === 4 && Number.isInteger(+o.answer) && +o.answer >= 0 && +o.answer < 4) return { t: 'mc', q, o: o.options.map(String), a: +o.answer, L, G, ai: 1, ch };
  if (o.type === 'tf' && Array.isArray(o.statements) && o.statements.length === 4 && Array.isArray(o.truth) && o.truth.length === 4) return { t: 'tf', q, st: o.statements.map((s, i) => [String(s), o.truth[i] === true || o.truth[i] === 'true']), L, G, ai: 1, ch };
  if (o.type === 'sa' && o.answer != null && String(o.answer).trim()) return { t: 'sa', q, a: String(o.answer).trim(), L, G, ai: 1, ch };
  return null;
}
async function genFor(w, c, btn) {
  if (!S.ai) { toast('Tính năng hỏi Claude chưa bật ở chế độ xem này'); return; }
  const les = w.li >= 0 ? c.ls[w.li] : null, X = SUB[w.subj];
  const fm = (les ? [les] : c.ls).flatMap(l => l.f.concat(l.n)).join('\n').slice(0, 2600);
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Claude đang soạn bài… (khoảng 30 giây)';
  try {
    const r = await S.ai.json('Bạn là giáo viên ' + X.label + ' THPT Việt Nam, dạy theo Chương trình GDPT 2018 (SGK Kết nối tri thức).\nHọc sinh lớp 11 (mục tiêu ĐGNL HSA 130+ và thi khối A01) đang yếu phần: "' + c.t + '"' + (les ? ', bài "' + les.t + '"' : '') + ' — ' + X.label + ' lớp ' + w.g + '.\nHọc sinh tự ghi chú: "' + (w.note || 'không có') + '".\nKiến thức trọng tâm của phần này:\n' + fm +
      '\n\nHãy tạo 5 bài luyện MỚI bám đúng điểm yếu, theo định dạng đề tốt nghiệp THPT từ 2025: 2 câu trắc nghiệm 4 phương án (đúng 1), 1 câu đúng/sai gồm 4 ý, 2 câu trả lời ngắn (đáp án là MỘT số, ghi rõ yêu cầu làm tròn nếu cần). Độ khó tăng dần từ thông hiểu đến vận dụng. Viết công thức bằng LaTeX đặt trong $...$. Tự giải lại từng câu để chắc chắn đáp án đúng; nếu không chắc thì đổi đề.\nTrả về DUY NHẤT JSON dạng: {"questions":[{"type":"mc","q":"đề","options":["A","B","C","D"],"answer":0,"detail":"lời giải chi tiết có giải thích từng bước","short":"lời giải trình bày ngắn gọn như bài thi, không giải thích"},{"type":"tf","q":"đề chung","statements":["a","b","c","d"],"truth":[true,false,true,false],"detail":"...","short":"..."},{"type":"sa","q":"đề","answer":"2.5","detail":"...","short":"..."}]}', { modelTier: 'complex' });
    const qs = (r && Array.isArray(r.questions) ? r.questions : []).map(o => fromAI(o, c.id)).filter(Boolean);
    if (!qs.length) throw new Error('empty');
    w.gen = qs.slice(0, 6); save(); toast('Đã tạo ' + w.gen.length + ' bài mới — bắt đầu làm nhé');
    location.hash = 'phanyeu-ai-' + w.id;
  } catch (e) {
    if (e && e.code === 'not_granted') { S.ai = null; toast('Bạn chưa cho phép trang hỏi Claude'); } else if (e && e.code === 'rate_limited') toast('Hỏi hơi nhiều, đợi một lát nhé'); else toast('Chưa tạo được bài, thử lại sau');
    btn.disabled = false; btn.textContent = old;
  }
}
reg('phanyeu', v => {
  loading(v);
  Promise.all([load('math'), load('physics')]).then(([M, P]) => {
    const DD = { toan: M, ly: P };
    const draw = () => {
      const L = (S.st.weak || []).slice().sort((a, b) => (a.done - b.done) || (a.d < b.d ? 1 : -1));
      v.innerHTML = '<div class="top"><div><h1>Phần yếu của mình</h1><p class="sub">Ghi lại chỗ còn yếu; LvgnStu đưa ra đúng công thức, lưu ý và bài luyện của phần đó. Làm bài nào cũng được lưu điểm để thấy mình tiến bộ.</p></div><button class="btn" id="wadd">+ Ghi phần yếu</button></div>' +
        (L.length ? L.map(w => {
          const c = chapById(DD[w.subj], w.ch); if (!c) return '';
          const les = w.li >= 0 ? c.ls[w.li] : null, att = w.att || [];
          return '<section class="card' + (w.done ? '" style="opacity:.7' : '') + '" data-w="' + esc(w.id) + '"><div class="row">' + window.LV.chipSJ(w.subj) + '<span class="chip">Lớp ' + esc(w.g) + '</span>' + (w.done ? '<span class="chip" style="color:var(--ok)">Đã ổn</span>' : '') + '<span class="sp"></span><span class="xs mut">Ghi ngày ' + fd(w.d) + '</span></div><h2 style="margin:10px 0 4px">' + esc(c.t) + (les ? ' — ' + esc(les.t) : '') + '</h2>' + (w.note ? '<p style="margin:0 0 8px">' + esc(w.note) + '</p>' : '') +
            (att.length ? '<div class="srs">' + att.slice(-8).map(a => '<span class="' + (a.sc >= 8 ? 'ok' : '') + '">' + fd(a.d).slice(0, 5) + ': ' + String(a.sc).replace('.', ',') + '</span>').join('') + '</div>' : '') +
            '<div class="row" style="margin-top:12px"><button class="btn sm" data-learn>Ôn công thức & lưu ý</button><button class="btn sm gh" data-prac>Luyện bài có sẵn (' + c.ex.length + ')</button>' + (S.ai ? '<button class="btn sm ac" data-gen>Tạo 5 bài mới (Claude)</button>' : '') + ((w.gen || []).length ? '<a class="btn sm gh" href="#phanyeu-ai-' + esc(w.id) + '">Làm bộ bài Claude đã tạo (' + w.gen.length + ')</a>' : '') + '<span class="sp"></span><button class="btn sm gh" data-done>' + (w.done ? 'Mở lại' : 'Đánh dấu đã ổn') + '</button><button class="btn sm gh dn" data-del>Xoá</button></div><div data-box hidden style="margin-top:12px"></div></section>';
        }).join('') : '<div class="empty">Chưa có phần yếu nào. Bấm “Ghi phần yếu”, hoặc trong mục Toán/Vật lý chọn “Đánh dấu là phần yếu” ở chương bạn thấy khó.</div>');
      $('#wadd').onclick = () => addWeakDialog('toan', '11', null);
      $$('[data-w]', v).forEach(el => {
        const w = S.st.weak.find(x => x.id === el.dataset.w), c = chapById(DD[w.subj], w.ch);
        el.querySelector('[data-learn]').onclick = () => { const box = el.querySelector('[data-box]'); if (!box.hidden) { box.hidden = true; return; } const ls = w.li >= 0 ? [c.ls[w.li]] : c.ls; box.innerHTML = ls.map(l => '<div class="les"><h3>' + esc(l.t) + '</h3><ul class="fl">' + l.f.map(f => '<li>' + rt(f) + '</li>').join('') + '</ul>' + l.n.map(n => '<div class="note"><b>Lưu ý:</b> ' + rt(n) + '</div>').join('') + lesX(l) + '</div>').join(''); box.hidden = false; tex(box); };
        el.querySelector('[data-prac]').onclick = () => { location.hash = 'phanyeu-luyen-' + w.id; };
        const gb = el.querySelector('[data-gen]'); if (gb) gb.onclick = () => genFor(w, c, gb);
        el.querySelector('[data-done]').onclick = () => { w.done = !w.done; save(); draw(); };
        el.querySelector('[data-del]').onclick = () => confirmBox('Xoá phần yếu này?', () => { S.st.weak = S.st.weak.filter(x => x.id !== w.id); save(); draw(); }, 'Xoá');
      });
    };
    draw();
  }).catch(e => failed(v, e));
});
regPre('phanyeu-', (v, arg) => {
  const m = arg.match(/^(luyen|ai)-(.+)$/); const w = m && (S.st.weak || []).find(x => x.id === m[2]);
  if (!w) { v.innerHTML = '<div class="card"><h2>Không tìm thấy phần yếu</h2><a class="btn" href="#phanyeu">Về Phần yếu</a></div>'; return; }
  loading(v); let clean = null;
  load(SUB[w.subj].name).then(D => {
    const c = chapById(D, w.ch); const qs = m[1] === 'ai' ? clone(w.gen || []) : c.ex.map(q => clone(q));
    if (!qs.length) { v.innerHTML = '<div class="card"><h2>Chưa có bài</h2><a class="btn" href="#phanyeu">Về Phần yếu</a></div>'; return; }
    clean = runExam(v, { subj: w.subj, title: (m[1] === 'ai' ? 'Bài Claude tạo: ' : 'Luyện phần yếu: ') + c.t, qs, back: '#phanyeu', weakId: w.id, chs: [c.id] });
  }).catch(e => failed(v, e));
  return () => { if (clean) clean(); };
});

// ---------- đăng ký đường dẫn
reg('ly', v => hub(v, 'ly'));
reg('toan', v => hub(v, 'toan'));
regPre('ly-sim-', (v, id) => simPage(v, id));
regPre('ly-thi-xem-', (v, a) => examPreview(v, 'ly', a));
regPre('toan-thi-xem-', (v, a) => examPreview(v, 'toan', a));
regPre('ly-thi-ma-', (v, a) => examByCode(v, 'ly', a));
regPre('toan-thi-ma-', (v, a) => examByCode(v, 'toan', a));
regPre('ly-luyen-', (v, id) => chapterPractice(v, 'ly', id));
regPre('toan-luyen-', (v, id) => chapterPractice(v, 'toan', id));
reg('ly-thi', v => examRoom(v, 'ly', '11'));
reg('toan-thi', v => examRoom(v, 'toan', '11'));
regPre('ly-thi-', (v, g) => examRoom(v, 'ly', g));
regPre('toan-thi-', (v, g) => examRoom(v, 'toan', g));
regPre('ly-', (v, g) => gradePage(v, 'ly', g));
regPre('toan-', (v, g) => gradePage(v, 'toan', g));

// ---------- MÔ PHỎNG
function pal() { const p = document.createElement('span'); document.body.append(p); const g = x => { p.style.color = 'var(' + x + ')'; return getComputedStyle(p).color; }; const o = { ink: g('--ink'), mut: g('--mut'), line: g('--line'), acc: g('--acc'), pri: g('--pri'), ok: g('--ok'), bad: g('--bad'), sf: g('--sf'), sf2: g('--sf2'), ly: g('--c-ly'), warn: g('--warn'), toan: g('--c-toan') }; p.remove(); return o; }
const rgba = (c, a) => { const m = c.match(/[\d.]+/g); return m ? 'rgba(' + m[0] + ',' + m[1] + ',' + m[2] + ',' + a + ')' : c; };
const nf = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN', { maximumFractionDigits: d });
function label(ctx, txt, x, y, col, al = 'center', sz = 13) { ctx.fillStyle = col; ctx.font = '700 ' + sz + 'px Nunito, system-ui, sans-serif'; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y); }
function line(ctx, pts, col, w = 2, dash) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.setLineDash([]); }
function dot(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function arrow(ctx, x1, y1, x2, y2, col) { line(ctx, [[x1, y1], [x2, y2]], col, 2.5); const a = Math.atan2(y2 - y1, x2 - x1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(a - .4), y2 - 9 * Math.sin(a - .4)); ctx.lineTo(x2 - 9 * Math.cos(a + .4), y2 - 9 * Math.sin(a + .4)); ctx.fill(); }
const EPS = 1e-9;

const SIMS = {
  dhdh: {
    t: 'Dao động điều hòa – con lắc lò xo', g: '11', d: 'Đổi m, k, A, pha ban đầu; xem li độ, vận tốc và năng lượng thay đổi theo thời gian.',
    c: [{ id: 'm', l: 'Khối lượng m (kg)', min: .1, max: 2, s: .05, v: .5 }, { id: 'k', l: 'Độ cứng k (N/m)', min: 10, max: 200, s: 5, v: 50 }, { id: 'A', l: 'Biên độ A (cm)', min: 1, max: 10, s: .5, v: 5 }, { id: 'ph', l: 'Pha ban đầu φ', type: 'sel', o: [['0', '0 — bắt đầu ở biên dương'], ['-90', '−π/2 — qua VTCB theo chiều dương'], ['90', 'π/2 — qua VTCB theo chiều âm'], ['180', 'π — bắt đầu ở biên âm']], v: '0', reset: 1 }, { id: 'sp', l: 'Tốc độ hiển thị', min: .1, max: 1, s: .05, v: .5 }],
    f: ['$x=A\\cos(\\omega t+\\varphi)$, $\\omega=\\sqrt{\\dfrac km}$, $T=2\\pi\\sqrt{\\dfrac mk}$', '$v=-\\omega A\\sin(\\omega t+\\varphi)$, $a=-\\omega^2x$, $A^2=x^2+\\dfrac{v^2}{\\omega^2}$', '$W=\\tfrac12kA^2=W_d+W_t$, $W_t=\\tfrac12kx^2$'],
    q: st => { const w = Math.sqrt(st.k / st.m), ph = +st.ph * Math.PI / 180, x = st.A * Math.cos(w * (st.t || 0) + ph), v = -w * st.A * Math.sin(w * (st.t || 0) + ph); return { w, T: 2 * Math.PI / w, ph, x, v }; },
    frame(ctx, W, H, st, dt, C) {
      st.t = (st.t || 0) + dt * st.sp; const { w, T, ph, x, v } = this.q(st);
      const floorY = Math.min(H * .38, 170), cx = W * .56, sc = (W * .34) / 10, wallX = 26;
      ctx.fillStyle = C.line; ctx.fillRect(wallX - 12, floorY - 80, 12, 80);
      line(ctx, [[wallX, floorY], [W - 14, floorY]], C.line, 2);
      for (const [xx, t] of [[-st.A, '−A'], [0, 'O'], [st.A, '+A']]) { line(ctx, [[cx + xx * sc, floorY - 70], [cx + xx * sc, floorY + 6]], xx ? C.mut : C.acc, 1.5, [4, 5]); label(ctx, t, cx + xx * sc, floorY + 18, C.mut); }
      const bx = cx + x * sc, bw = 48, bh = 44, sy = floorY - bh / 2;
      const x1 = bx - bw / 2, n = 16, pts = [[wallX, sy], [wallX + 8, sy]];
      for (let i = 0; i < n; i++) pts.push([wallX + 8 + (x1 - wallX - 16) * (i + .5) / n, sy + (i % 2 ? -11 : 11)]);
      pts.push([x1 - 8, sy], [x1, sy]); line(ctx, pts, C.mut, 2);
      ctx.fillStyle = C.pri; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - bw / 2, floorY - bh, bw, bh, 8) : ctx.rect(bx - bw / 2, floorY - bh, bw, bh); ctx.fill();
      label(ctx, 'm', bx, floorY - bh / 2, C.sf, 'center', 15);
      if (Math.abs(v) > .05 * w * st.A) arrow(ctx, bx, floorY - bh - 14, bx + v / (w * st.A) * 60, floorY - bh - 14, C.acc);
      const gx0 = 46, gx1 = W - 16, gy0 = floorY + 40, gy1 = H - 26, gm = (gy0 + gy1) / 2, gh = (gy1 - gy0) / 2 - 6, tau = 2 * T;
      line(ctx, [[gx0, gm], [gx1, gm]], C.line, 1.5); line(ctx, [[gx0, gy0], [gx0, gy1]], C.line, 1.5);
      label(ctx, 'x(t)', gx0 + 6, gy0 + 4, C.pri, 'left'); label(ctx, 'v(t)', gx0 + 44, gy0 + 4, C.acc, 'left'); label(ctx, 't', gx1 - 6, gm - 12, C.mut);
      const px = [], pv = [];
      for (let i = 0; i <= 240; i++) { const tt = st.t - tau + tau * i / 240, X = gx0 + (gx1 - gx0) * i / 240; px.push([X, gm - Math.cos(w * tt + ph) * gh]); pv.push([X, gm + Math.sin(w * tt + ph) * gh]); }
      line(ctx, pv, C.acc, 2, [6, 5]); line(ctx, px, C.pri, 3); dot(ctx, gx1, gm - x / st.A * gh, 5, C.pri);
    },
    ro(st) { const { w, T, x, v } = this.q(st), k = st.k, Wt = .5 * k * (x / 100) ** 2, Wa = .5 * k * (st.A / 100) ** 2; return [['Tần số góc ω', nf(w) + ' rad/s'], ['Chu kì T', nf(T, 3) + ' s'], ['Tốc độ cực đại', nf(w * st.A, 1) + ' cm/s'], ['Gia tốc cực đại', nf(w * w * st.A / 100) + ' m/s²'], ['Cơ năng W', nf(Wa * 1000, 1) + ' mJ'], ['Li độ x', nf(x) + ' cm'], ['Vận tốc v', nf(v, 1) + ' cm/s'], ['Wđ : Wt', Math.round((1 - Wt / Wa) * 100) + '% : ' + Math.round(Wt / Wa * 100) + '%']]; }
  },
  songco: {
    t: 'Sóng cơ & độ lệch pha', g: '11', d: 'Quan sát hai điểm M, N trên dây, đổi khoảng cách để thấy cùng pha, ngược pha, vuông pha.',
    c: [{ id: 'lam', l: 'Bước sóng λ (cm)', min: 4, max: 40, s: 1, v: 20 }, { id: 'f', l: 'Tần số hiển thị f (Hz)', min: .2, max: 2, s: .1, v: .5 }, { id: 'xm', l: 'Vị trí M: OM (cm)', min: 0, max: 50, s: .5, v: 10 }, { id: 'd', l: 'Khoảng cách MN = d (cm)', min: 0, max: 50, s: .5, v: 10 }],
    btn: 'Phát sóng lại', reset: st => { st.t = 0; },
    f: ['$\\lambda=vT=\\dfrac vf$', '$\\Delta\\varphi=\\dfrac{2\\pi d}{\\lambda}$: cùng pha khi $d=k\\lambda$, ngược pha khi $d=\\left(k+\\tfrac12\\right)\\lambda$, vuông pha khi $d=(2k+1)\\dfrac\\lambda4$'],
    rel(st) { const r = st.d / st.lam, fr = r - Math.floor(r), nr = (a, b) => Math.abs(a - b) < 1e-7; return nr(fr, 0) || nr(fr, 1) ? 'Cùng pha' : nr(fr, .5) ? 'Ngược pha' : nr(fr, .25) || nr(fr, .75) ? 'Vuông pha' : 'Lệch pha bất kì'; },
    frame(ctx, W, H, st, dt, C) {
      st.t = (st.t || 0) + dt; const L = 100, x0 = 34, sc = (W - x0 - 20) / L, y0 = H * .42, A = Math.min(H * .16, 52), v = st.lam * st.f, front = v * st.t;
      line(ctx, [[x0, y0], [W - 20, y0]], C.line, 1.5, [4, 6]);
      const u = x => x > front ? 0 : Math.cos(2 * Math.PI * st.f * st.t - 2 * Math.PI * x / st.lam);
      const pts = []; for (let x = 0; x <= L; x += .25) pts.push([x0 + x * sc, y0 - A * u(x)]); line(ctx, pts, C.ly, 3.5);
      dot(ctx, x0, y0 - A * u(0), 7, C.ink); label(ctx, 'O (nguồn)', x0 + 4, y0 + A + 26, C.mut, 'left');
      const yb = y0 + A + 46; if (st.lam * sc > 30) { line(ctx, [[x0, yb], [x0 + st.lam * sc, yb]], C.acc, 2); line(ctx, [[x0, yb - 6], [x0, yb + 6]], C.acc, 2); line(ctx, [[x0 + st.lam * sc, yb - 6], [x0 + st.lam * sc, yb + 6]], C.acc, 2); label(ctx, 'λ = ' + st.lam + ' cm', x0 + st.lam * sc / 2, yb + 14, C.acc); }
      const pM = st.xm, pN = st.xm + st.d;
      for (const [p, n, col] of [[pM, 'M', C.pri], [pN, 'N', C.bad]]) { if (p > L) continue; const X = x0 + p * sc, Y = y0 - A * u(p); line(ctx, [[X, y0], [X, Y]], col, 1.5, [3, 4]); dot(ctx, X, Y, 7, col); label(ctx, n, X, y0 - A - 18, col, 'center', 15); }
      const R = Math.min(34, H * .09), cyc = H - R - 18;
      [[pM, 'M', C.pri, W - 3 * R - 40], [pN, 'N', C.bad, W - R - 20]].forEach(([p, n, col, cx]) => { ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cyc, R, 0, 7); ctx.stroke(); if (p <= front && p <= L) { const a = 2 * Math.PI * st.f * st.t - 2 * Math.PI * p / st.lam; arrow(ctx, cx, cyc, cx + R * Math.cos(a), cyc - R * Math.sin(a), col); } label(ctx, n, cx, cyc + R + 12, col); });
      label(ctx, 'Pha dao động', W - 2 * R - 30, cyc - R - 14, C.mut);
    },
    ro(st) { const r = 2 * st.d / st.lam; return [['Tốc độ v = λf', nf(st.lam * st.f, 1) + ' cm/s'], ['Chu kì T', nf(1 / st.f) + ' s'], ['Δφ = 2πd/λ', nf(r, 3) + 'π rad'], ['Quan hệ M, N', this.rel(st)]]; }
  },
  giaothoa: {
    t: 'Giao thoa sóng cơ', g: '11', d: 'Hai nguồn cùng pha A, B: đếm cực đại, cực tiểu trên đoạn AB, cạnh CD của hình chữ nhật ABCD và đường tròn tâm O.',
    c: [{ id: 'ab', l: 'Khoảng cách hai nguồn AB (cm)', min: 4, max: 20, s: .5, v: 10 }, { id: 'lam', l: 'Bước sóng λ (cm)', min: 1, max: 6, s: .1, v: 3 }, { id: 'R', l: 'Bán kính đường tròn tâm O (cm)', min: 1, max: 15, s: .5, v: 6 }, { id: 'h', l: 'Cạnh AD của hình chữ nhật ABCD (cm)', min: 1, max: 12, s: .5, v: 6 }],
    f: ['Cực đại: $d_2-d_1=k\\lambda$; cực tiểu: $d_2-d_1=\\left(k+\\tfrac12\\right)\\lambda$', 'Trên $AB$: $-\\dfrac{AB}\\lambda<k<\\dfrac{AB}\\lambda$ (cực đại), $-\\dfrac{AB}\\lambda<k+\\tfrac12<\\dfrac{AB}\\lambda$ (cực tiểu)', 'Trên $CD$: xét $\\Delta d$ tại $D$ và $C$ rồi đếm $k$ với $\\Delta d_D\\le k\\lambda\\le\\Delta d_C$'],
    n: 'Đường tròn tâm $O$ (trung điểm $AB$): mỗi đường cực đại/cực tiểu là một nhánh hypebol có đỉnh cách $O$ một đoạn $\\frac{|\\Delta d|}2$; nhánh cắt đường tròn tại 2 điểm khi đỉnh nằm trong đường tròn, tiếp xúc (1 điểm) khi đỉnh nằm trên đường tròn.',
    counts(st) {
      const AB = st.ab, l = st.lam, a = AB / 2, r = AB / l, K = Math.ceil(r) + 2, out = { abM: 0, abm: 0, cdM: 0, cdm: 0, cM: 0, cm: 0 };
      const dC = Math.sqrt(AB * AB + st.h * st.h) - st.h;
      const circ = L => { L = Math.abs(L); if (L >= AB - EPS) return 0; if (L < EPS) return 2; const s = L / 2; return s < st.R - 1e-7 ? 2 : Math.abs(s - st.R) <= 1e-7 ? 1 : 0; };
      for (let k = -K; k <= K; k++) {
        const M = k * l, m = (k + .5) * l;
        if (Math.abs(M) < AB - EPS) out.abM++; if (Math.abs(m) < AB - EPS) out.abm++;
        if (Math.abs(M) <= dC + 1e-7) out.cdM++; if (Math.abs(m) <= dC + 1e-7) out.cdm++;
        out.cM += circ(M); out.cm += circ(m);
      }
      return out;
    },
    frame(ctx, W, H, st, dt, C) {
      st.t = (st.t || 0) + dt;
      const a = st.ab / 2, X = Math.max(st.ab * .9, st.R + 1.5, a + 3), Y2 = Math.max(st.h, st.R) + 1.5, Y1 = Math.max(st.R, 3) + 1.5;
      const s = Math.min(W / (2 * X), H / (Y1 + Y2)), ox = W / 2, oy = (H - (Y1 + Y2) * s) / 2 + Y2 * s;
      const key = [W, H, st.ab, st.lam, st.R, st.h, C.pri].join('|');
      if (this._key !== key) {
        this._key = key; const cell = 3, cw = Math.ceil(W / cell), ch = Math.ceil(H / cell);
        const oc = this._oc || (this._oc = document.createElement('canvas')); oc.width = cw; oc.height = ch;
        const oc2 = oc.getContext('2d'), img = oc2.createImageData(cw, ch), pc = (C.pri.match(/[\d.]+/g) || [80, 60, 90]).map(Number), bg = (C.sf.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
        for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
          const x = ((i + .5) * cell - ox) / s, y = (oy - (j + .5) * cell) / s, d = Math.hypot(x + a, y) - Math.hypot(x - a, y), am = Math.abs(Math.cos(Math.PI * d / st.lam)) ** 2 * .78, p = (j * cw + i) * 4;
          img.data[p] = bg[0] + (pc[0] - bg[0]) * am; img.data[p + 1] = bg[1] + (pc[1] - bg[1]) * am; img.data[p + 2] = bg[2] + (pc[2] - bg[2]) * am; img.data[p + 3] = 255;
        }
        oc2.putImageData(img, 0, 0);
      }
      ctx.imageSmoothingEnabled = true; ctx.drawImage(this._oc, 0, 0, W, H);
      const P = (x, y) => [ox + x * s, oy - y * s];
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      const ph = (st.t * 1.2) % st.lam; ctx.globalAlpha = .18;
      for (const cx0 of [-a, a]) for (let r = ph; r < 2 * X + Y1 + Y2; r += st.lam) { ctx.strokeStyle = C.sf; ctx.lineWidth = 1.5; ctx.beginPath(); const [px, py] = P(cx0, 0); ctx.arc(px, py, r * s, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore();
      const [Ax, Ay] = P(-a, 0), [Bx] = P(a, 0), [, Cy] = P(a, st.h);
      line(ctx, [[Ax, Ay], [Bx, Ay]], C.ink, 2.5);
      line(ctx, [[Ax, Ay], [Ax, Cy], [Bx, Cy], [Bx, Ay]], C.ink, 1.5, [6, 5]);
      const [Ox, Oy] = P(0, 0); ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.arc(Ox, Oy, st.R * s, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const K = Math.ceil(st.ab / st.lam) + 1;
      for (let k = -K; k <= K; k++) { const x = k * st.lam / 2; if (Math.abs(k * st.lam) < st.ab - EPS) dot(ctx, ...P(x, 0), 4, C.bad); }
      dot(ctx, Ax, Ay, 7, C.ink); dot(ctx, Bx, Ay, 7, C.ink); label(ctx, 'A', Ax - 12, Ay + 14, C.ink, 'center', 15); label(ctx, 'B', Bx + 12, Ay + 14, C.ink, 'center', 15); label(ctx, 'D', Ax - 12, Cy - 10, C.ink, 'center', 15); label(ctx, 'C', Bx + 12, Cy - 10, C.ink, 'center', 15); label(ctx, 'O', Ox, Oy + 14, C.acc, 'center', 14);
      if (st.mx != null) { const x = (st.mx - ox) / s, y = (oy - st.my) / s, d = Math.hypot(x + a, y) - Math.hypot(x - a, y); const t = 'Δd = ' + nf(d) + ' cm = ' + nf(d / st.lam) + 'λ'; ctx.font = '700 13px Nunito, sans-serif'; const tw = ctx.measureText(t).width + 16, bx = Math.min(st.mx + 12, W - tw - 4), by = Math.max(st.my - 30, 4); ctx.fillStyle = rgba(C.sf, .92); ctx.fillRect(bx, by, tw, 24); label(ctx, t, bx + 8, by + 12, C.ink, 'left'); }
    },
    ro(st) { const o = this.counts(st); return [['Cực đại trên AB', o.abM], ['Cực tiểu trên AB', o.abm], ['Cực đại trên CD', o.cdM], ['Cực tiểu trên CD', o.cdm], ['Cực đại trên đường tròn', o.cM], ['Cực tiểu trên đường tròn', o.cm], ['AB/λ', nf(st.ab / st.lam, 3)], ['Rê chuột lên hình', 'để xem Δd']]; }
  },
  songdung: {
    t: 'Sóng dừng trên dây', g: '11', d: 'Đổi chiều dài, số bụng và kiểu đầu dây; xem nút, bụng và bước sóng.',
    c: [{ id: 'L', l: 'Chiều dài dây ℓ (cm)', min: 20, max: 120, s: 1, v: 60 }, { id: 'n', l: 'Số bụng sóng', min: 1, max: 8, s: 1, v: 3 }, { id: 'ty', l: 'Kiểu dây', type: 'sel', o: [['cc', 'Hai đầu cố định'], ['ct', 'Một đầu cố định, một đầu tự do']], v: 'cc' }, { id: 'f', l: 'Tần số f (Hz)', min: 10, max: 100, s: 1, v: 50 }],
    f: ['Hai đầu cố định: $\\ell=k\\dfrac\\lambda2$ ($k$ bụng, $k+1$ nút)', 'Một đầu cố định, một đầu tự do: $\\ell=(2k+1)\\dfrac\\lambda4$', 'Nút – nút: $\\dfrac\\lambda2$; nút – bụng: $\\dfrac\\lambda4$; $v=\\lambda f$'],
    lam: st => st.ty === 'cc' ? 2 * st.L / st.n : 4 * st.L / (2 * st.n - 1),
    frame(ctx, W, H, st, dt, C) {
      st.t = (st.t || 0) + dt; const lam = this.lam(st), x0 = 40, x1 = W - 40, sc = (x1 - x0) / st.L, y0 = H / 2, A = Math.min(H * .28, 74), cw = Math.cos(2 * Math.PI * .7 * st.t);
      ctx.fillStyle = C.line; ctx.fillRect(x0 - 14, y0 - 60, 14, 120);
      if (st.ty === 'cc') ctx.fillRect(x1, y0 - 60, 14, 120); else line(ctx, [[x1, y0 - A - 16], [x1, y0 + A + 16]], C.mut, 3);
      const env = [], env2 = [], str = [];
      for (let i = 0; i <= 300; i++) { const x = st.L * i / 300, sn = Math.sin(2 * Math.PI * x / lam), X = x0 + x * sc; env.push([X, y0 - A * Math.abs(sn)]); env2.push([X, y0 + A * Math.abs(sn)]); str.push([X, y0 - A * sn * cw]); }
      line(ctx, env, C.line, 1.5, [5, 5]); line(ctx, env2, C.line, 1.5, [5, 5]); line(ctx, str, C.ly, 3.5);
      if (st.ty === 'ct') { ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x1, str[300][1], 6, 10, 0, 0, 7); ctx.stroke(); }
      for (let k = 0; k * lam / 2 <= st.L + 1e-7; k++) { const X = x0 + k * lam / 2 * sc; dot(ctx, X, y0, 5, C.ink); label(ctx, 'N', X, y0 + A + 26, C.ink); }
      for (let k = 0; lam / 4 + k * lam / 2 <= st.L + 1e-7; k++) { const X = x0 + (lam / 4 + k * lam / 2) * sc; label(ctx, 'B', X, y0 - A - 22, C.acc); }
    },
    ro(st) { const lam = this.lam(st); let nN = 0, nB = 0; for (let k = 0; k * lam / 2 <= st.L + 1e-7; k++) nN++; for (let k = 0; lam / 4 + k * lam / 2 <= st.L + 1e-7; k++) nB++; return [['Bước sóng λ', nf(lam) + ' cm'], ['Tốc độ truyền v', nf(lam * st.f / 100) + ' m/s'], ['Số nút', nN], ['Số bụng', nB], ['Nút – nút', nf(lam / 2) + ' cm'], ['Nút – bụng', nf(lam / 4) + ' cm']]; }
  },
  nemxien: {
    t: 'Chuyển động ném', g: '10', d: 'Ném ngang (α = 0°) hoặc ném xiên từ độ cao bất kì; xem quỹ đạo, tầm cao, tầm xa.',
    c: [{ id: 'v0', l: 'Vận tốc đầu v₀ (m/s)', min: 1, max: 40, s: .5, v: 20, reset: 1 }, { id: 'a', l: 'Góc ném α (°)', min: 0, max: 90, s: 1, v: 45, reset: 1 }, { id: 'h0', l: 'Độ cao ban đầu h₀ (m)', min: 0, max: 50, s: .5, v: 0, reset: 1 }, { id: 'g', l: 'Gia tốc g (m/s²)', type: 'sel', o: [['9.8', '9,8'], ['10', '10']], v: '9.8', reset: 1 }],
    btn: 'Ném lại', reset: st => { st.t = 0; },
    f: ['$x=v_0\\cos\\alpha\\cdot t$, $y=h_0+v_0\\sin\\alpha\\cdot t-\\tfrac12gt^2$', 'Từ mặt đất: $H=\\dfrac{v_0^2\\sin^2\\alpha}{2g}$, $L=\\dfrac{v_0^2\\sin2\\alpha}g$, $t=\\dfrac{2v_0\\sin\\alpha}g$', 'Ném ngang từ độ cao $h$: $t=\\sqrt{\\dfrac{2h}g}$, $L=v_0\\sqrt{\\dfrac{2h}g}$'],
    q(st) { const g = +st.g, r = st.a * Math.PI / 180, vx = st.v0 * Math.cos(r), vy = st.v0 * Math.sin(r), tf = (vy + Math.sqrt(vy * vy + 2 * g * st.h0)) / g; return { g, vx, vy, tf, L: vx * tf, Hm: st.h0 + (vy > 0 ? vy * vy / (2 * g) : 0) }; },
    frame(ctx, W, H, st, dt, C) {
      st.t = (st.t || 0) + dt; const { g, vx, vy, tf, L, Hm } = this.q(st);
      if (st.t > tf + 1.4) st.t = 0;
      const gx = 54, gy = H - 34, xm = Math.max(L, 1) * 1.1, ym = Math.max(Hm, 1) * 1.18, s = Math.min((W - gx - 20) / xm, (gy - 16) / ym);
      line(ctx, [[gx - 10, gy], [W - 10, gy]], C.ink, 2); line(ctx, [[gx, gy + 6], [gx, 10]], C.line, 1.5);
      const step = [1, 2, 5, 10, 20, 25, 50, 100].find(u => ym / u <= 6) || 200;
      for (let y = step; y < ym; y += step) { line(ctx, [[gx - 4, gy - y * s], [W - 10, gy - y * s]], C.line, 1, [2, 6]); label(ctx, y + ' m', gx - 8, gy - y * s, C.mut, 'right', 12); }
      const pts = []; for (let i = 0; i <= 160; i++) { const t = tf * i / 160; pts.push([gx + vx * t * s, gy - (st.h0 + vy * t - .5 * g * t * t) * s]); }
      line(ctx, pts, C.acc, 2, [6, 6]);
      if (st.h0 > 0) { ctx.fillStyle = C.line; ctx.fillRect(gx - 16, gy - st.h0 * s, 16, st.h0 * s); }
      if (vy > 0) { const tH = vy / g, X = gx + vx * tH * s, Y = gy - Hm * s; line(ctx, [[X, Y], [X, gy]], C.mut, 1, [3, 4]); label(ctx, 'H = ' + nf(Hm) + ' m', X, Y - 14, C.mut); }
      label(ctx, 'L = ' + nf(L) + ' m', gx + L * s, gy + 16, C.bad); dot(ctx, gx + L * s, gy, 4, C.bad);
      const t = Math.min(st.t, tf), X = gx + vx * t * s, Y = gy - (st.h0 + vy * t - .5 * g * t * t) * s;
      dot(ctx, X, Y, 9, C.pri); const vyt = vy - g * t, k = 2.2; arrow(ctx, X, Y, X + vx * k, Y - vyt * k, C.ok);
    },
    ro(st) { const { g, vx, vy, tf, L, Hm } = this.q(st), t = Math.min(st.t || 0, tf); return [['Thời gian bay', nf(tf) + ' s'], ['Tầm xa L', nf(L) + ' m'], ['Độ cao cực đại', nf(Hm) + ' m'], ['Tốc độ chạm đất', nf(Math.sqrt(st.v0 ** 2 + 2 * g * st.h0)) + ' m/s'], ['Thời điểm t', nf(t) + ' s'], ['Vị trí (x; y)', '(' + nf(vx * t, 1) + '; ' + nf(st.h0 + vy * t - .5 * g * t * t, 1) + ') m']]; }
  },
  khi: {
    t: 'Khí lí tưởng: p, V, T', g: '12', d: 'Đẳng nhiệt (Boyle), đẳng áp (Charles), đẳng tích; phân tử chuyển động nhanh hơn khi nhiệt độ tăng.',
    c: [{ id: 'pr', l: 'Quá trình', type: 'sel', o: [['T', 'Đẳng nhiệt (T = 300 K)'], ['p', 'Đẳng áp (p = 1,0·10⁵ Pa)'], ['V', 'Đẳng tích (V = 24,9 L)']], v: 'T', redraw: 1 }, { id: 'n', l: 'Số mol n', min: .5, max: 2, s: .1, v: 1 }, { id: 'V', l: 'Thể tích V (L)', min: 5, max: 50, s: .5, v: 24.9, when: st => st.pr === 'T' }, { id: 'T', l: 'Nhiệt độ T (K)', min: 150, max: 600, s: 5, v: 300, when: st => st.pr !== 'T' }],
    f: ['Boyle: $p_1V_1=p_2V_2$; Charles: $\\dfrac{V_1}{T_1}=\\dfrac{V_2}{T_2}$; đẳng tích: $\\dfrac{p_1}{T_1}=\\dfrac{p_2}{T_2}$', '$pV=nRT$, $R=8{,}31$ J/(mol·K); $\\overline{W_d}=\\tfrac32kT$'],
    q(st) { const R = 8.31; let p, V, T; if (st.pr === 'T') { T = 300; V = st.V; p = st.n * R * T / (V / 1000); } else if (st.pr === 'p') { p = 1e5; T = st.T; V = st.n * R * T / p * 1000; } else { V = 24.9; T = st.T; p = st.n * R * T / (V / 1000); } return { p, V, T }; },
    frame(ctx, W, H, st, dt, C) {
      const { p, V, T } = this.q(st), vmax = st.pr === 'p' ? 2 * 8.31 * 600 / 1e5 * 1000 * 1.05 : 55;
      const N = Math.round(26 * st.n), P = this._p || (this._p = []);
      while (P.length < N) P.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28 }); P.length = N;
      const cx0 = 24, cw = Math.min(W * .34, 220), cb = H - 24, ctop = 20, hmax = cb - ctop - 20, hc = Math.max(24, hmax * V / vmax), py = cb - hc;
      line(ctx, [[cx0, ctop], [cx0, cb], [cx0 + cw, cb], [cx0 + cw, ctop]], C.ink, 3);
      ctx.fillStyle = C.line; ctx.fillRect(cx0 + 3, py - 12, cw - 6, 12); line(ctx, [[cx0 + cw / 2, py - 12], [cx0 + cw / 2, ctop - 6]], C.mut, 4);
      const sp = .35 * Math.sqrt(T / 300) * dt;
      for (const q of P) { q.x += Math.cos(q.a) * sp; q.y += Math.sin(q.a) * sp * (cw / hc); if (q.x < 0 || q.x > 1) { q.a = Math.PI - q.a; q.x = Math.min(1, Math.max(0, q.x)); } if (q.y < 0 || q.y > 1) { q.a = -q.a; q.y = Math.min(1, Math.max(0, q.y)); } dot(ctx, cx0 + 8 + q.x * (cw - 16), py + 6 + q.y * (hc - 12), 4, C.acc); }
      const gx0 = cx0 + cw + 56, gx1 = W - 16, gy0 = 20, gy1 = H - 34; if (gx1 - gx0 < 80) return;
      line(ctx, [[gx0, gy0], [gx0, gy1], [gx1, gy1]], C.ink, 2);
      let ax, ay, cur, xmax, ymax, f;
      if (st.pr === 'T') { xmax = 55; ymax = 2 * 8.31 * 300 / .005 / 1e5 * 1.02; ax = 'V (L)'; ay = 'p (10⁵ Pa)'; f = x => st.n * 8.31 * 300 / (x / 1000) / 1e5; cur = [V, p / 1e5]; }
      else if (st.pr === 'p') { xmax = 650; ymax = vmax; ax = 'T (K)'; ay = 'V (L)'; f = x => st.n * 8.31 * x / 1e5 * 1000; cur = [T, V]; }
      else { xmax = 650; ymax = 2 * 8.31 * 650 / .0249 / 1e5 * 1.05; ax = 'T (K)'; ay = 'p (10⁵ Pa)'; f = x => st.n * 8.31 * x / .0249 / 1e5; cur = [T, p / 1e5]; }
      const X = x => gx0 + x / xmax * (gx1 - gx0), Y = y => gy1 - y / ymax * (gy1 - gy0), pts = [];
      for (let i = 1; i <= 200; i++) { const x = (st.pr === 'T' ? 5 : 0) + (xmax - (st.pr === 'T' ? 5 : 0)) * i / 200, y = f(x); if (y <= ymax) pts.push([X(x), Y(y)]); }
      if (st.pr !== 'T') line(ctx, [[X(0), Y(0)], [X(150), Y(f(150))]], C.mut, 1.5, [4, 5]);
      line(ctx, pts.filter(q => st.pr === 'T' || q[0] >= X(150)), C.toan, 3); dot(ctx, X(cur[0]), Y(cur[1]), 7, C.pri);
      label(ctx, ax, gx1, gy1 + 18, C.mut, 'right'); label(ctx, ay, gx0 + 6, gy0 + 2, C.mut, 'left');
    },
    ro(st) { const { p, V, T } = this.q(st); return [['Áp suất p', nf(p / 1e5, 3) + '·10⁵ Pa'], ['Thể tích V', nf(V, 1) + ' L'], ['Nhiệt độ T', nf(T, 0) + ' K'], ['pV/T = nR', nf(p * V / 1000 / T) + ' J/K'], ['Wđ trung bình', nf(1.5 * 1.38e-23 * T * 1e21, 2) + '·10⁻²¹ J']]; }
  }
};
function simPage(v, id) {
  const sm = SIMS[id];
  if (!sm) { v.innerHTML = '<div class="card"><h2>Không có mô phỏng này</h2><a class="btn" href="#ly">Về Vật lý</a></div>'; return; }
  const st = { t: 0 }; sm.c.forEach(c => { st[c.id] = c.type === 'sel' ? c.v : c.v; });
  v.innerHTML = '<div class="top"><div><a class="btn sm gh" href="#ly">← Vật lý</a><h1 style="margin-top:10px">' + esc(sm.t) + '</h1><p class="sub">' + esc(sm.d) + '</p></div><span class="chip">Vật lý ' + sm.g + '</span></div>' +
    '<div class="sim"><div class="fig" id="fig"><canvas id="cv" role="img" aria-label="' + esc(sm.t) + '"></canvas></div><div class="card ctl" style="margin:0"><div id="ctl"></div><div class="ro" id="ro" aria-live="off"></div>' + (sm.btn ? '<button class="btn gh" id="sbtn" style="margin-top:12px;width:100%">' + sm.btn + '</button>' : '') + '</div></div>' +
    '<div class="card" style="margin-top:16px"><h2>Công thức liên quan</h2><ul class="fl">' + sm.f.map(x => '<li>' + rt(x) + '</li>').join('') + '</ul>' + (sm.n ? '<div class="note">' + rt(sm.n) + '</div>' : '') + '</div>';
  tex(v.lastElementChild);
  const ctl = $('#ctl'), cv = $('#cv'), ctx = cv.getContext('2d'), fig = $('#fig');
  const fv = (x, c) => c.s < 1 ? nf(x, c.s < .1 ? 2 : 1) : String(x);
  const drawCtl = () => {
    ctl.innerHTML = sm.c.filter(c => !c.when || c.when(st)).map(c => c.type === 'sel' ? '<label class="fld sl"><span class="f">' + c.l + '</span><select data-c="' + c.id + '">' + c.o.map(([val, lab]) => '<option value="' + val + '"' + (String(st[c.id]) === val ? ' selected' : '') + '>' + lab + '</option>').join('') + '</select></label>' :
      '<div class="sl"><label for="c_' + c.id + '"><span>' + c.l + '</span><span id="v_' + c.id + '">' + fv(st[c.id], c) + '</span></label><input type="range" id="c_' + c.id + '" data-c="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.s + '" value="' + st[c.id] + '"></div>').join('');
    $$('[data-c]', ctl).forEach(el => el.addEventListener('input', () => {
      const c = sm.c.find(x => x.id === el.dataset.c);
      st[c.id] = c.type === 'sel' ? el.value : parseFloat(el.value);
      const o = $('#v_' + c.id); if (o) o.textContent = fv(st[c.id], c);
      if (c.reset) st.t = 0; if (c.redraw) drawCtl();
    }));
  };
  drawCtl();
  const sb = $('#sbtn'); if (sb) sb.onclick = () => sm.reset(st);
  let W = 0, H = 0, C = pal(), raf = 0, last = performance.now(), roT = 0;
  const size = () => { const r = fig.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(260, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const ro = new ResizeObserver(size); ro.observe(fig); size();
  const mm = window.matchMedia('(prefers-color-scheme: dark)'); const onScheme = () => { C = pal(); sm._key = null; }; mm.addEventListener('change', onScheme);
  const mo = new MutationObserver(onScheme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); st.mx = e.clientX - r.left; st.my = e.clientY - r.top; });
  cv.addEventListener('pointerleave', () => { st.mx = st.my = null; });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = now => {
    const dt = reduce ? 0.016 : Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
    ctx.clearRect(0, 0, W, H);
    try { sm.frame(ctx, W, H, st, dt, C); } catch (e) { console.error(e); }
    if (now - roT > 180) { roT = now; $('#ro').innerHTML = sm.ro(st).map(([k, val]) => '<div>' + esc(k) + '<b>' + esc(val) + '</b></div>').join(''); }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); mm.removeEventListener('change', onScheme); };
}
window.LV.stem = { load, tex, SIMS };
// trang đang mở sẵn khi stem.js nạp sau app.js
if (/^#(ly|toan|phanyeu)/.test(location.hash)) route(true);
})();

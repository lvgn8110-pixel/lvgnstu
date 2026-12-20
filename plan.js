/* LvgnStu — Tasks (ma trận Eisenhower), Process (nhật ký điểm + Streak), Skul score (Thông tư 22) */
(() => {
'use strict';
const { reg, route, esc, $, $$, S, save, toast, modal, closeModal, confirmBox, fd, fds, today, addD, dd, pd, monday, uid, norm, WD, WS, BL, BR, band } = window.LV;
const num = s => { const t = String(s ?? '').trim().replace(',', '.'); if (!t) return null; const x = Number(t); return isFinite(x) ? x : NaN; };
const vn = (x, d = 1) => x == null || isNaN(x) ? '—' : (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const vn0 = x => x == null || isNaN(x) ? '—' : String(Math.round(x * 100) / 100).replace('.', ',');

// =====================================================================
// TASKS — ma trận Eisenhower
// =====================================================================
const QD = [
  { q: 1, t: 'Làm ngay', d: 'Quan trọng · Khẩn cấp', c: 'var(--bad)', h: 'Việc có hạn gấp và ảnh hưởng lớn: bài nộp mai, ôn thi tuần này.' },
  { q: 2, t: 'Lên lịch', d: 'Quan trọng · Không khẩn cấp', c: 'var(--acc)', h: 'Việc giúp đạt mục tiêu dài hạn: luyện đề, học từ, ôn phần yếu. Nên dành nhiều thời gian nhất ở đây.' },
  { q: 3, t: 'Làm nhanh / nhờ người khác', d: 'Không quan trọng · Khẩn cấp', c: 'var(--warn)', h: 'Việc gấp nhưng ít giá trị: trả lời tin nhắn, việc vặt — làm gọn hoặc nhờ người khác.' },
  { q: 4, t: 'Để sau / bỏ', d: 'Không quan trọng · Không khẩn cấp', c: 'var(--mut)', h: 'Việc gây xao nhãng: lướt mạng, xem video không cần thiết.' }
];
const tasks = () => Array.isArray(S.st.tasks) ? S.st.tasks : (S.st.tasks = []);
const qOf = (imp, urg) => imp ? (urg ? 1 : 2) : (urg ? 3 : 4);
const dueChip = t => { if (!t.d) return ''; const n = dd(today(), t.d); const c = t.done ? 'var(--mut)' : n < 0 ? 'var(--bad)' : n <= 1 ? 'var(--warn)' : 'var(--mut)'; return '<span class="tdue" style="color:' + c + '">' + (n < 0 && !t.done ? 'Quá hạn ' + (-n) + ' ngày' : n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : 'Hạn ' + fds(t.d)) + '</span>'; };
const tSort = (a, b) => (a.d || '9999') < (b.d || '9999') ? -1 : (a.d || '9999') > (b.d || '9999') ? 1 : (a.c || 0) - (b.c || 0);
function taskDialog(t, q0, after) {
  const isNew = !t; t = t || { t: '', q: q0 || 2, d: '', note: '' };
  let imp = t.q <= 2, urg = t.q === 1 || t.q === 3;
  modal('<h2>' + (isNew ? 'Việc mới' : 'Sửa việc') + '</h2><label class="fld"><span class="f">Việc cần làm</span><input id="tt" maxlength="200" value="' + esc(t.t) + '" placeholder="Ví dụ: Làm đề Bluebook Practice Test 4"></label>' +
    '<div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Hạn chót (không bắt buộc)</span><input id="td" type="date" value="' + esc(t.d) + '"></label><div class="fld"><span class="f">Mức độ</span><div class="dchips"><button type="button" class="dchip' + (imp ? ' on' : '') + '" id="timp" aria-pressed="' + imp + '">Quan trọng</button><button type="button" class="dchip' + (urg ? ' on' : '') + '" id="turg" aria-pressed="' + urg + '">Khẩn cấp</button></div><p class="xs mut" id="tq" style="margin:6px 0 0"></p></div></div>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Ghi chú</span><textarea id="tn" rows="3">' + esc(t.note) + '</textarea></label>' +
    '<div class="row" style="margin-top:16px">' + (isNew ? '' : '<button class="btn gh dn" id="tdel">Xoá</button>') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="tok">Lưu</button></div>', m => {
    const showQ = () => { const Q = QD[qOf(imp, urg) - 1]; $('#tq').innerHTML = '→ Ô <b style="color:' + Q.c + '">' + Q.t + '</b>'; };
    $('#timp').onclick = e => { imp = !imp; e.target.classList.toggle('on', imp); e.target.setAttribute('aria-pressed', imp); showQ(); };
    $('#turg').onclick = e => { urg = !urg; e.target.classList.toggle('on', urg); e.target.setAttribute('aria-pressed', urg); showQ(); };
    showQ();
    m.querySelector('[data-x]').onclick = closeModal;
    const ok = () => { const title = $('#tt').value.trim(); if (!title) { toast('Ghi việc cần làm'); return; } const o = { t: title, d: $('#td').value, note: $('#tn').value.trim(), q: qOf(imp, urg) }; if (isNew) tasks().push(Object.assign({ id: uid(), done: false, c: Date.now() }, o)); else Object.assign(t, o); save(); closeModal(); after(); };
    $('#tok').onclick = ok; $('#tt').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    const del = $('#tdel'); if (del) del.onclick = () => confirmBox('Xoá việc “' + t.t + '”?', () => { S.st.tasks = tasks().filter(x => x !== t); save(); after(); }, 'Xoá');
  });
}
reg('tasks', v => {
  const draw = () => {
    const L = tasks(), open = L.filter(t => !t.done), od = open.filter(t => t.d && t.d < today()).length;
    const item = t => '<li class="tki' + (t.done ? ' done' : '') + '" draggable="true" data-id="' + esc(t.id) + '"><input type="checkbox" data-done aria-label="Xong: ' + esc(t.t) + '"' + (t.done ? ' checked' : '') + '><button class="tkt" data-ed>' + esc(t.t) + (t.note ? '<small>' + esc(t.note.split('\n')[0]) + '</small>' : '') + '</button>' + dueChip(t) + '</li>';
    v.innerHTML = '<div class="top"><div><h1>Tasks</h1><p class="sub">Việc cần làm chia theo ma trận Eisenhower — ' + open.length + ' việc đang mở' + (od ? ', <b style="color:var(--bad)">' + od + ' quá hạn</b>' : '') + '. Kéo thả việc giữa các ô để đổi mức độ.</p></div><div class="row"><button class="btn" id="tnew">+ Việc mới</button>' + (L.some(t => t.done) ? '<button class="btn gh" id="tclr">Xoá việc đã xong</button>' : '') + '</div></div>' +
      '<div class="eis"><div class="eax ex1">Khẩn cấp</div><div class="eax ex2">Không khẩn cấp</div><div class="eay ey1">Quan trọng</div><div class="eay ey2">Không quan trọng</div>' +
      [1, 2, 3, 4].map(q => {
        const Q = QD[q - 1], it = L.filter(t => t.q === q), op = it.filter(t => !t.done).sort(tSort), dn = it.filter(t => t.done).sort((a, b) => (b.dt || 0) - (a.dt || 0));
        return '<section class="eq eq' + q + '" data-q="' + q + '" style="--k:' + Q.c + '"><div class="eqh"><div><b>' + Q.t + '</b><div class="xs mut">' + Q.d + '</div></div><span class="sp"></span><span class="pill">' + op.length + '</span></div>' +
          '<input class="eqa" data-add="' + q + '" maxlength="200" placeholder="+ Thêm việc, Enter để lưu" aria-label="Thêm việc vào ô ' + Q.t + '">' +
          (op.length ? '<ul class="tkl">' + op.map(item).join('') + '</ul>' : '<p class="xs mut eqe">' + Q.h + '</p>') +
          (dn.length ? '<details class="tkd"><summary class="xs">Đã xong (' + dn.length + ')</summary><ul class="tkl">' + dn.map(item).join('') + '</ul></details>' : '') + '</section>';
      }).join('') + '</div>';
    $('#tnew').onclick = () => taskDialog(null, 2, draw);
    const clr = $('#tclr'); if (clr) clr.onclick = () => confirmBox('Xoá ' + L.filter(t => t.done).length + ' việc đã xong?', () => { S.st.tasks = tasks().filter(t => !t.done); save(); draw(); }, 'Xoá');
    $$('[data-add]', v).forEach(inp => inp.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const x = inp.value.trim(); if (!x) return; tasks().push({ id: uid(), t: x, q: +inp.dataset.add, d: '', note: '', done: false, c: Date.now() }); save(); draw(); const n = $('[data-add="' + inp.dataset.add + '"]', v); if (n) n.focus(); }));
    $$('.tki', v).forEach(li => {
      const t = tasks().find(x => x.id === li.dataset.id); if (!t) return;
      li.querySelector('[data-done]').onchange = e => { t.done = e.target.checked; t.dt = t.done ? Date.now() : null; save(); draw(); };
      li.querySelector('[data-ed]').onclick = () => taskDialog(t, t.q, draw);
      li.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'move'; li.classList.add('drag'); });
      li.addEventListener('dragend', () => li.classList.remove('drag'));
    });
    $$('.eq', v).forEach(sec => {
      sec.addEventListener('dragover', e => { e.preventDefault(); sec.classList.add('over'); });
      sec.addEventListener('dragleave', e => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('over'); });
      sec.addEventListener('drop', e => { e.preventDefault(); sec.classList.remove('over'); const t = tasks().find(x => x.id === e.dataTransfer.getData('text/plain')); if (t && t.q !== +sec.dataset.q) { t.q = +sec.dataset.q; save(); toast('Đã chuyển sang “' + QD[t.q - 1].t + '”'); draw(); } });
    });
  };
  draw();
});

// =====================================================================
// PROCESS — nhật ký tiến độ & Streak
// =====================================================================
const PX = {
  ielts: { n: 'IELTS', col: 'var(--c-ielts)', parts: [['l', 'Listening'], ['r', 'Reading'], ['w', 'Writing'], ['s', 'Speaking']], max: 9, step: .5, goal: 8.5, pgoal: { l: 8.5, r: 8.5, w: 8, s: 8 }, unit: '/9', tot: p => { const v = ['l', 'r', 'w', 's'].map(k => p[k]); if (v.some(x => x == null)) return null; return Math.round(v.reduce((a, b) => a + b, 0) / 4 * 2) / 2; }, totN: 'Overall', fullN: 'Full 4 kỹ năng', fmt: x => vn(x, 1) },
  sat: { n: 'SAT', col: 'var(--c-sat)', parts: [['rw', 'Reading & Writing'], ['m', 'Math']], min: 200, max: 800, step: 10, goal: 1500, pgoal: { rw: 750, m: 750 }, unit: '/1600', tot: p => p.rw == null || p.m == null ? null : p.rw + p.m, totN: 'Tổng', fullN: 'Full test', fmt: x => x == null ? '—' : String(x) },
  hsa: { n: 'HSA', col: 'var(--c-hsa)', parts: [['p1', 'Toán học & xử lý số liệu'], ['p2', 'Văn học – Ngôn ngữ'], ['p3', 'Khoa học / Tiếng Anh']], max: 50, step: 1, goal: 130, pgoal: { p1: 45, p2: 42, p3: 43 }, unit: '/150', tot: p => ['p1', 'p2', 'p3'].some(k => p[k] == null) ? null : p.p1 + p.p2 + p.p3, totN: 'Tổng', fullN: 'Full đề', fmt: x => vn0(x) },
  thpt: { n: 'THPT A01', col: 'var(--c-thpt)', parts: [['toan', 'Toán'], ['ly', 'Vật lý'], ['anh', 'Tiếng Anh']], max: 10, step: .05, goal: 27, pgoal: { toan: 9, ly: 9, anh: 9 }, unit: '/30', tot: p => ['toan', 'ly', 'anh'].some(k => p[k] == null) ? null : Math.round((p.toan + p.ly + p.anh) * 100) / 100, totN: 'Tổng A01', fullN: 'Full 3 môn', fmt: x => vn0(x) },
  khac: { n: 'Khác', col: 'var(--c-khac)', parts: [['sc', 'Điểm']], max: 1e6, step: .01, goal: null, unit: '', tot: p => p.sc == null ? null : p.sc, totN: 'Điểm', fmt: x => vn0(x) }
};
// ---- tab tự tạo (trong mục Khác): S.st.pcus = [{ id, n, col, agg: 'sum'|'avg'|'none', parts: [{ k, n, min, max }], goal }]
const pcus = () => Array.isArray(S.st.pcus) ? S.st.pcus : (S.st.pcus = []);
const CCOL = ['#7a5fb6', '#46659f', '#2f7a79', '#21795a', '#94621a', '#c2571a', '#b3404f', '#8b5170', '#5e5590', '#8c6658'];
function cusX(c) {
  const ps = (c.parts || []).filter(x => x && x.k), keys = ps.map(x => x.k);
  const mx = Math.max(...ps.map(x => +x.max || 10), 1), mn = Math.min(...ps.map(x => +x.min || 0));
  const sum = ps.reduce((a, x) => a + (+x.max || 10), 0);
  const agg = keys.length < 2 ? 'none' : c.agg || 'sum';
  return {
    n: c.n || 'Tab mới', col: c.col || 'var(--c-khac)', cus: c, parts: ps.map(x => [x.k, x.n || 'Tiêu chí']), pmax: Object.fromEntries(ps.map(x => [x.k, +x.max || 10])), pmin: Object.fromEntries(ps.map(x => [x.k, +x.min || 0])),
    min: mn, max: mx, step: .01, goal: c.goal ?? null, pgoal: c.pgoal || {}, unit: agg === 'sum' ? '/' + vn0(sum) : agg === 'avg' ? '/' + vn0(mx) : '',
    tot: keys.length === 1 ? (p => p[keys[0]] == null ? null : p[keys[0]]) : agg === 'none' ? (() => null) : (p => { if (keys.some(k => p[k] == null)) return null; const t = keys.reduce((a, k) => a + p[k], 0); return Math.round((agg === 'avg' ? t / keys.length : t) * 100) / 100; }),
    totN: agg === 'avg' ? 'Trung bình' : 'Tổng', fullN: 'Đủ ' + keys.length + ' tiêu chí', fmt: x => vn0(x), agg
  };
}
const pxKeys = () => Object.keys(PX).concat(pcus().map(c => 'c_' + c.id));
const px = k => { if (PX[k]) return PX[k]; const c = pcus().find(x => 'c_' + x.id === k); return c ? cusX(c) : PX.khac; };
const PK = { that: 'Thi thật', thu: 'Thi thử', luyen: 'Luyện tập' };
const prog = () => Array.isArray(S.st.prog) ? S.st.prog : (S.st.prog = []);
// mục tiêu: 'tot' = điểm tổng (full), hoặc mã kỹ năng
const pgoal = (k, part = 'tot') => { const G = S.st.pgoal || {}, X = px(k); const g = part === 'tot' ? G[k] : G[k + ':' + part]; return g != null ? g : part === 'tot' ? X.goal : ((X.pgoal || {})[part] ?? null); };
const pmaxOf = (X, k) => (X.pmax && X.pmax[k] != null) ? X.pmax[k] : X.max;
const pminOf = (X, k) => (X.pmin && X.pmin[k] != null) ? X.pmin[k] : (X.min || 0);
let PSUB = {};
let PT = 'ielts';
// ---- streak
const stMin = () => Math.max(1, +(S.st.set.stn || 1));
const focused = d => ((S.st.plog[d] || {}).n || 0) >= stMin() || !!(S.st.ci || {})[d];
const mins = d => Object.values((S.st.plog[d] || {}).m || {}).reduce((a, b) => a + b, 0);
function streak() {
  const t = today(); let d = focused(t) ? t : addD(t, -1), cur = 0;
  while (focused(d)) { cur++; d = addD(d, -1); }
  const days = Object.keys(S.st.plog || {}).concat(Object.keys(S.st.ci || {})).filter(focused).sort();
  let best = 0, run = 0, prev = null;
  for (const x of [...new Set(days)]) { run = prev && dd(prev, x) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  const tot = new Set(days).size;
  return { cur, best: Math.max(best, cur), tot, today: focused(t) };
}
function heat(weeks) {
  const t = today(), start = addD(monday(t), -7 * (weeks - 1));
  let h = '<div class="heat" role="img" aria-label="Các ngày tập trung trong ' + weeks + ' tuần gần đây"><div class="hl">' + ['T2', '', 'T4', '', 'T6', '', 'CN'].map(x => '<span>' + x + '</span>').join('') + '</div>';
  for (let w = 0; w < weeks; w++) {
    h += '<div class="hw">';
    for (let i = 0; i < 7; i++) {
      const d = addD(start, w * 7 + i); if (d > t) { h += '<i class="fut"></i>'; continue; }
      const m = mins(d), ci = (S.st.ci || {})[d], ok = focused(d), lv = !ok ? 0 : m >= 120 ? 4 : m >= 60 ? 3 : m >= 25 ? 2 : 1;
      h += '<i class="l' + lv + (d === t ? ' td' : '') + '" title="' + fd(d) + ': ' + (m ? m + ' phút tập trung' : ci ? 'điểm danh tay' : 'chưa tập trung') + '"></i>';
    }
    h += '</div>';
  }
  return h + '</div><div class="xs mut row" style="gap:6px;margin-top:6px">Ít <i class="hk l1"></i><i class="hk l2"></i><i class="hk l3"></i><i class="hk l4"></i> Nhiều (phút Pomodoro/ngày)</div>';
}
function chart(list, X, goal, key = 'tot') {
  const val = e => key === 'tot' ? e.tot : (e.p || {})[key];
  const pts = list.filter(e => val(e) != null).sort((a, b) => a.d < b.d ? -1 : 1).map(e => Object.assign({}, e, { tot: val(e) }));
  if (pts.length < 2) return '<p class="xs mut">' + (key === 'tot' ? 'Cần ít nhất 2 lần làm đủ các phần để vẽ biểu đồ điểm tổng.' : 'Cần ít nhất 2 lần có điểm phần này để vẽ biểu đồ.') + '</p>';
  const W = 640, H = 220, pl = 44, pr = 14, pt = 14, pb = 28;
  const ys = pts.map(p => p.tot).concat(goal != null ? [goal] : []);
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * .15 || 1; lo -= pad; hi += pad;
  if (X.min != null) lo = Math.max(lo, key === 'tot' && X.agg !== 'avg' && X !== PX.ielts ? X.min * X.parts.length : X.min); lo = Math.max(0, lo);
  const t0 = pd(pts[0].d).getTime(), t1 = pd(pts[pts.length - 1].d).getTime() || t0 + 1;
  const x = d => pl + (W - pl - pr) * (t1 === t0 ? .5 : (pd(d).getTime() - t0) / (t1 - t0)), y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  const ticks = 4, tk = []; for (let i = 0; i <= ticks; i++) tk.push(lo + (hi - lo) * i / ticks);
  let s = '<svg class="pch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ điểm ' + esc(X.n) + ' theo thời gian">';
  tk.forEach(v => { s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="gl"/><text x="' + (pl - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="ax">' + esc(X.fmt(Math.round(v * 10) / 10)) + '</text>'; });
  if (goal != null && goal >= lo && goal <= hi) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(goal) + '" y2="' + y(goal) + '" class="goal"/><text x="' + (W - pr) + '" y="' + (y(goal) - 5) + '" text-anchor="end" class="ax gt">Mục tiêu ' + esc(X.fmt(goal)) + '</text>';
  s += '<polyline points="' + pts.map(p => x(p.d) + ',' + y(p.tot)).join(' ') + '" class="ln" style="stroke:' + X.col + '"/>';
  pts.forEach((p, i) => { s += '<circle cx="' + x(p.d) + '" cy="' + y(p.tot) + '" r="4.5" style="fill:' + X.col + '"><title>' + esc(fd(p.d) + ' · ' + (p.src || PK[p.kind] || '') + ': ' + X.fmt(p.tot)) + '</title></circle>'; if (i === pts.length - 1 || pts.length <= 8) s += '<text x="' + x(p.d) + '" y="' + (y(p.tot) - 9) + '" text-anchor="middle" class="ax vl">' + esc(X.fmt(p.tot)) + '</text>'; });
  s += '<text x="' + pl + '" y="' + (H - 8) + '" class="ax">' + fd(pts[0].d) + '</text><text x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">' + fd(pts[pts.length - 1].d) + '</text></svg>';
  return s;
}
function progDialog(k, e, after) {
  const X = px(k), isNew = !e, multi = X.parts.length > 1;
  e = e || { d: today(), kind: 'thu', src: '', p: {}, note: '', name: '', max: null };
  // chế độ: full (đủ các phần) hoặc part (chỉ luyện vài phần)
  let mode = e.mode || (isNew ? 'full' : (X.parts.every(([pk]) => e.p[pk] != null) ? 'full' : 'part'));
  const on = new Set(isNew ? X.parts.map(x => x[0]) : X.parts.filter(([pk]) => e.p[pk] != null).map(x => x[0]));
  if (!on.size) X.parts.forEach(x => on.add(x[0]));
  if (isNew && multi && PSUB[k] && PSUB[k] !== 'tot') { mode = 'part'; on.clear(); on.add(PSUB[k]); e.kind = 'luyen'; }
  const rng = pk => X.max < 1e5 ? ' (' + pminOf(X, pk) + '–' + pmaxOf(X, pk) + ')' : '';
  const rawRow = k === 'ielts' ? '<div class="grid g2" style="margin-top:8px" id="prraw"><label class="fld" data-raw="l"><span class="f">Listening: số câu đúng /40 (tự quy đổi)</span><input id="prl" inputmode="numeric" placeholder="ví dụ 36"></label><label class="fld" data-raw="r"><span class="f">Reading Academic: số câu đúng /40</span><input id="prr" inputmode="numeric" placeholder="ví dụ 35"></label></div>' : '';
  modal('<h2>' + (isNew ? 'Ghi điểm ' : 'Sửa điểm ') + esc(X.n) + '</h2><div class="grid g2"><label class="fld"><span class="f">Ngày</span><input id="pd" type="date" value="' + esc(e.d) + '"></label><label class="fld"><span class="f">Loại</span><select id="pk">' + Object.keys(PK).map(x => '<option value="' + x + '"' + (e.kind === x ? ' selected' : '') + '>' + PK[x] + '</option>').join('') + '</select></label></div>' +
    (k === 'khac' ? '<div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Tên kỳ thi / bài</span><input id="pn" value="' + esc(e.name) + '" placeholder="Ví dụ: Thi thử chuyên Anh"></label><label class="fld"><span class="f">Thang điểm tối đa</span><input id="pm" inputmode="decimal" value="' + esc(e.max ?? '') + '" placeholder="10"></label></div>' : '') +
    '<label class="fld" style="margin-top:12px"><span class="f">Đề / nguồn</span><input id="ps" value="' + esc(e.src) + '" placeholder="' + (k === 'ielts' ? 'Cam 19 Test 2' : k === 'sat' ? 'Bluebook Practice Test 4' : k === 'hsa' ? 'Đề tham khảo HSA 2025' : k === 'thpt' ? 'Đề tham khảo Bộ GD&ĐT' : '') + '"></label>' +
    (multi ? '<div class="fld" style="margin-top:12px"><span class="f">Lần này làm</span><div class="seg" role="group" aria-label="Làm full hay từng phần"><button type="button" data-md="full">' + esc(X.fullN || 'Full test') + '</button><button type="button" data-md="part">Luyện từng phần</button></div>' +
      '<div class="dchips" id="pparts" style="margin-top:8px">' + X.parts.map(([pk, pn]) => '<button type="button" class="dchip" data-on="' + pk + '">' + esc(pn) + '</button>').join('') + '</div><p class="xs mut" id="pmhint" style="margin:6px 0 0"></p></div>' : '') +
    '<div class="grid g2" style="margin-top:12px" id="pins">' + X.parts.map(([pk, pn]) => '<label class="fld" data-pin="' + pk + '"><span class="f">' + esc(pn) + rng(pk) + '</span><input data-pp="' + pk + '" inputmode="decimal" value="' + esc(e.p[pk] == null ? '' : String(e.p[pk]).replace('.', ',')) + '"></label>').join('') + '</div>' + rawRow +
    '<p class="sm" id="ptot" style="margin:10px 0 0"></p>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Ghi chú / rút kinh nghiệm</span><textarea id="pnote" rows="3" placeholder="Sai ở đâu, lần sau làm gì khác…">' + esc(e.note) + '</textarea></label>' +
    '<div class="row" style="margin-top:16px">' + (isNew ? '' : '<button class="btn gh dn" id="pdel">Xoá</button>') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="pok">Lưu</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const shown = pk => !multi || mode === 'full' || on.has(pk);
    const paint = () => {
      $$('[data-md]', m).forEach(b => { b.classList.toggle('on', b.dataset.md === mode); b.setAttribute('aria-pressed', b.dataset.md === mode); });
      const pp = $('#pparts', m); if (pp) pp.hidden = mode === 'full';
      $$('[data-on]', m).forEach(b => { b.classList.toggle('on', on.has(b.dataset.on)); b.setAttribute('aria-pressed', on.has(b.dataset.on)); });
      $$('[data-pin]', m).forEach(l => { l.hidden = !shown(l.dataset.pin); });
      $$('[data-raw]', m).forEach(l => { l.hidden = !shown(l.dataset.raw); });
      const h = $('#pmhint', m); if (h) h.textContent = mode === 'full' ? 'Nhập đủ điểm các phần — ' + X.totN + ' tự tính.' : 'Chọn phần bạn đã luyện; chỉ cần nhập điểm các phần đó.';
      upd();
    };
    const read = () => { const p = {}; let bad = '', miss = ''; $$('[data-pp]', m).forEach(i => { const pk = i.dataset.pp; if (!shown(pk)) return; const lab = i.closest('label').querySelector('.f').textContent; const x = num(i.value); if (x == null) { if (!miss) miss = lab; return; } const lo = pminOf(X, pk), hi = pmaxOf(X, pk); if (isNaN(x) || x < lo || x > hi) { bad = lab; return; } if (k === 'ielts' && Math.round(x * 2) !== x * 2) { bad = lab + ' (band theo bước 0,5)'; return; } if (k === 'sat' && x % 10) { bad = lab + ' (điểm SAT theo bước 10)'; return; } p[pk] = x; }); return { p, bad, miss }; };
    const upd = () => { const { p, bad } = read(), t = X.tot(p); $('#ptot').innerHTML = bad ? '<span style="color:var(--bad)">Chưa đúng: ' + esc(bad) + '</span>' : t != null ? X.totN + ': <b>' + esc(X.fmt(t)) + '</b>' + esc(X.unit) + (k === 'ielts' ? ' <span class="xs mut">(trung bình 4 kỹ năng, làm tròn tới 0,5 gần nhất; ,25 và ,75 làm tròn lên)</span>' : '') : multi && mode === 'part' ? '<span class="mut">Luyện từng phần — không tính ' + esc(X.totN) + '.</span>' : X.agg === 'none' ? '' : '<span class="mut">' + X.totN + ' tự tính khi đủ điểm các phần.</span>'; };
    $$('[data-md]', m).forEach(b => b.onclick = () => { mode = b.dataset.md; if (mode === 'part' && $('#pk').value !== 'luyen' && isNew) $('#pk').value = 'luyen'; paint(); });
    $$('[data-on]', m).forEach(b => b.onclick = () => { const pk = b.dataset.on; if (on.has(pk)) { if (on.size > 1) on.delete(pk); } else on.add(pk); paint(); });
    $$('[data-pp]', m).forEach(i => i.oninput = upd); paint();
    if (k === 'ielts') { const cv = (id, tb, key) => { $(id).oninput = e2 => { const n = parseInt(e2.target.value, 10); if (!(n >= 0 && n <= 40)) return; const b = band(tb, n); $('[data-pp="' + key + '"]', m).value = b == null ? '' : String(b).replace('.', ','); upd(); }; }; cv('#prl', BL, 'l'); cv('#prr', BR, 'r'); }
    $('#pok').onclick = () => {
      const { p, bad, miss } = read(); if (bad) { toast('Kiểm tra lại: ' + bad); return; }
      if (multi && mode === 'full' && miss && X.agg !== 'none') { toast('Full test cần đủ điểm — còn thiếu: ' + miss + '. Nếu chỉ luyện vài phần, chọn “Luyện từng phần”.'); return; }
      if (!Object.keys(p).length) { toast('Nhập ít nhất 1 điểm'); return; }
      const o = { d: $('#pd').value || today(), kind: $('#pk').value, src: $('#ps').value.trim(), p, note: $('#pnote').value.trim(), tot: X.tot(p), mode: multi ? mode : 'full' };
      if (k === 'khac') { o.name = $('#pn').value.trim(); const mx = num($('#pm').value); o.max = mx && !isNaN(mx) ? mx : null; }
      if (isNew) prog().push(Object.assign({ id: uid(), ex: k }, o)); else { Object.assign(e, o); }
      save(); closeModal(); after();
    };
    const del = $('#pdel'); if (del) del.onclick = () => confirmBox('Xoá lần ghi điểm ngày ' + fd(e.d) + '?', () => { S.st.prog = prog().filter(x => x !== e); save(); after(); }, 'Xoá');
  });
}
// tạo / sửa tab tự tạo
function cusDialog(c, after) {
  const isNew = !c;
  const d = c ? JSON.parse(JSON.stringify(c)) : { n: '', col: CCOL[pcus().length % CCOL.length], agg: 'sum', parts: [{ k: 'k' + uid().slice(0, 5), n: '', min: 0, max: 10 }], goal: null };
  modal('<h2>' + (isNew ? 'Tab điểm mới' : 'Sửa tab “' + esc(c.n) + '”') + '</h2><p class="sm mut" style="margin-top:-6px">Tạo tab giống IELTS / SAT cho kỳ thi khác: TOEIC, VSTEP, Aptis, thi thử chuyên, HSG… Tự đặt các tiêu chí và thang điểm.</p>' +
    '<div class="grid g2"><label class="fld"><span class="f">Tên tab</span><input id="cn" maxlength="30" value="' + esc(d.n) + '" placeholder="Ví dụ: TOEIC"></label><div class="fld"><span class="f">Màu</span><div class="row" style="gap:6px">' + CCOL.map(x => '<button type="button" class="csw' + (d.col === x ? ' on' : '') + '" data-col="' + x + '" style="background:' + x + '" aria-label="Màu ' + x + '"></button>').join('') + '</div></div></div>' +
    '<div class="fld" style="margin-top:12px"><span class="f">Tiêu chí / kỹ năng</span><div id="cps"></div><button type="button" class="btn sm gh" id="cpadd" style="margin-top:6px">+ Thêm tiêu chí</button></div>' +
    '<div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Điểm tổng (khi làm đủ tiêu chí)</span><select id="cagg"><option value="sum">Cộng các tiêu chí</option><option value="avg">Trung bình các tiêu chí</option><option value="none">Không tính tổng</option></select></label><label class="fld"><span class="f">Mục tiêu điểm tổng (không bắt buộc)</span><input id="cgoal" inputmode="decimal" value="' + esc(d.goal == null ? '' : String(d.goal).replace('.', ',')) + '"></label></div>' +
    '<div class="row" style="margin-top:16px">' + (isNew ? '' : '<button class="btn gh dn" id="cdel">Xoá tab</button>') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="cok">' + (isNew ? 'Tạo tab' : 'Lưu') + '</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    $('#cagg', m).value = d.agg || 'sum';
    const rows = () => {
      $('#cps', m).innerHTML = d.parts.map((x, i) => '<div class="cpr" data-i="' + i + '"><input data-f="n" placeholder="Tên tiêu chí (vd: Listening)" value="' + esc(x.n) + '" aria-label="Tên tiêu chí ' + (i + 1) + '"><input data-f="min" inputmode="decimal" value="' + esc(String(x.min ?? 0).replace('.', ',')) + '" aria-label="Điểm thấp nhất" title="Điểm thấp nhất"><span class="mut">–</span><input data-f="max" inputmode="decimal" value="' + esc(String(x.max ?? 10).replace('.', ',')) + '" aria-label="Điểm cao nhất" title="Điểm cao nhất"><button type="button" class="btn sm gh" data-up="' + i + '" aria-label="Lên"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="btn sm gh dn" data-rm="' + i + '" aria-label="Xoá tiêu chí"' + (d.parts.length > 1 ? '' : ' disabled') + '>⨯</button></div>').join('');
      $$('.cpr', m).forEach(r => { const i = +r.dataset.i; $$('input', r).forEach(inp => inp.oninput = () => { const f = inp.dataset.f; d.parts[i][f] = f === 'n' ? inp.value : num(inp.value); }); });
      $$('[data-rm]', m).forEach(b => b.onclick = () => { const i = +b.dataset.rm; const used = prog().some(e => e.ex === 'c_' + d.id && (e.p || {})[d.parts[i].k] != null); if (used && !b.dataset.sure) { b.dataset.sure = 1; toast('Tiêu chí này đã có điểm — bấm ⨯ lần nữa để xoá (điểm cũ của tiêu chí sẽ ẩn)'); return; } d.parts.splice(i, 1); rows(); });
      $$('[data-up]', m).forEach(b => b.onclick = () => { const i = +b.dataset.up; [d.parts[i - 1], d.parts[i]] = [d.parts[i], d.parts[i - 1]]; rows(); });
    };
    rows();
    $('#cpadd', m).onclick = () => { const last = d.parts[d.parts.length - 1] || {}; d.parts.push({ k: 'k' + uid().slice(0, 5), n: '', min: last.min ?? 0, max: last.max ?? 10 }); rows(); const L = $$('.cpr input[data-f="n"]', m); L[L.length - 1].focus(); };
    $$('[data-col]', m).forEach(b => b.onclick = () => { d.col = b.dataset.col; $$('[data-col]', m).forEach(x => x.classList.toggle('on', x === b)); });
    $('#cok', m).onclick = () => {
      const n = $('#cn', m).value.trim(); if (!n) { toast('Đặt tên cho tab'); $('#cn', m).focus(); return; }
      if (pxKeys().some(k => k !== 'c_' + d.id && norm(px(k).n) === norm(n))) { toast('Đã có tab tên này'); return; }
      for (const [i, x] of d.parts.entries()) { x.n = (x.n || '').trim() || 'Tiêu chí ' + (i + 1); if (x.min == null || isNaN(x.min)) x.min = 0; if (x.max == null || isNaN(x.max) || x.max <= x.min) { toast('Thang điểm của “' + x.n + '” chưa đúng'); return; } }
      const g = num($('#cgoal', m).value); if (g != null && isNaN(g)) { toast('Mục tiêu chưa đúng'); return; }
      Object.assign(d, { n, agg: $('#cagg', m).value, goal: g });
      if (isNew) { d.id = uid(); pcus().push(d); PT = 'c_' + d.id; } else Object.assign(c, d);
      save(); closeModal(); after();
    };
    const del = $('#cdel', m); if (del) del.onclick = () => { const cnt = prog().filter(e => e.ex === 'c_' + c.id).length; confirmBox('Xoá tab “' + c.n + '”' + (cnt ? ' và ' + cnt + ' lần ghi điểm trong tab' : '') + '? Không khôi phục được.', () => { S.st.pcus = pcus().filter(x => x !== c); S.st.prog = prog().filter(e => e.ex !== 'c_' + c.id); PT = 'khac'; save(); after(); }, 'Xoá'); };
  });
}
reg('process', v => {
  const draw = () => {
    if (!pxKeys().includes(PT)) PT = 'ielts';
    const st = streak(), X = px(PT), multi = X.parts.length > 1, isCus = !!X.cus;
    const L = prog().filter(e => e.ex === PT).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.id > a.id ? 1 : -1));
    let sub = PSUB[PT] || 'tot'; if (sub !== 'tot' && !X.parts.some(x => x[0] === sub)) sub = 'tot'; if (!multi || X.agg === 'none' && sub === 'tot') sub = multi ? X.parts[0][0] : 'tot'; PSUB[PT] = sub;
    const val = e => sub === 'tot' ? e.tot : (e.p || {})[sub];
    const has = L.filter(e => val(e) != null), goal = pgoal(PT, sub);
    const best = has.length ? Math.max(...has.map(val)) : null, last = has[0];
    const fmtS = x => x == null ? '—' : X.fmt(x);
    const lastPart = {}, bestPart = {}; X.parts.forEach(([k]) => { const e = L.find(x => x.p[k] != null); if (e) lastPart[k] = e.p[k]; const xs = L.map(x => x.p[k]).filter(x => x != null); if (xs.length) bestPart[k] = Math.max(...xs); });
    const subName = sub === 'tot' ? (X.fullN || X.totN) : (X.parts.find(x => x[0] === sub) || [, ''])[1];
    const H = sub === 'tot' ? L : L.filter(e => (e.p || {})[sub] != null);
    const tagOf = e => { if (!multi) return ''; const ks = X.parts.filter(([k]) => e.p[k] != null); return ks.length === X.parts.length ? '<span class="chip" style="background:color-mix(in srgb,' + X.col + ' 18%,transparent)">Full</span>' : '<span class="chip">' + esc(ks.map(x => x[1].split(' ')[0]).join(' + ')) + '</span>'; };
    const lv = (S.st.scores || []).filter(s => s.subj === 'toan' || s.subj === 'ly').slice(-8).reverse();
    v.innerHTML = '<div class="top"><div><h1>Process</h1><p class="sub">Nhật ký tiến độ của bạn: điểm từng lần thi thật, thi thử, luyện đề — và chuỗi ngày tập trung.</p></div></div>' +
      '<section class="card strk"><div class="row" style="align-items:flex-start"><div class="sk1"><div class="xs mut" style="font-weight:800;letter-spacing:.04em">STREAK</div><div class="sknum">' + st.cur + '<span> ngày liên tiếp</span></div><p class="sm" style="margin:4px 0 0">' + (st.today ? 'Hôm nay đã tập trung ✓' : st.cur ? 'Hôm nay chưa có phiên tập trung — làm ' + stMin() + ' Pomodoro để giữ chuỗi.' : 'Làm ' + stMin() + ' Pomodoro hôm nay để bắt đầu chuỗi.') + '</p><div class="row" style="margin-top:10px"><span class="pill">Dài nhất: ' + st.best + ' ngày</span><span class="pill">Tổng: ' + st.tot + ' ngày tập trung</span></div>' +
      '<div class="row" style="margin-top:12px">' + (st.today ? ((S.st.ci || {})[today()] ? '<button class="btn sm gh" id="ciun">Bỏ điểm danh hôm nay</button>' : '') : '<a class="btn sm" href="#pomodoro">Bắt đầu Pomodoro</a><button class="btn sm gh" id="ci">Điểm danh: hôm nay mình đã tập trung</button>') + '</div>' +
      '<label class="fld" style="margin-top:12px;max-width:320px"><span class="f">Một ngày tính là “tập trung” khi có ít nhất</span><select id="stn">' + [1, 2, 3, 4].map(n => '<option value="' + n + '"' + (stMin() === n ? ' selected' : '') + '>' + n + ' phiên Pomodoro hoàn thành</option>').join('') + '</select></label></div><div class="sk2">' + heat(18) + '</div></div></section>' +
      '<div class="tabs" role="tablist" style="margin-top:16px">' + pxKeys().map(k => '<button class="tab' + (PT === k ? ' on' : '') + '" data-pt="' + k + '" role="tab" aria-selected="' + (PT === k) + '"' + (PX[k] ? '' : ' style="--k:' + esc(px(k).col) + '"') + '>' + (PX[k] ? '' : '<i class="dot" style="background:' + esc(px(k).col) + ';margin-right:6px"></i>') + esc(px(k).n) + ' · ' + prog().filter(e => e.ex === k).length + '</button>').join('') + '<button class="tab" id="cnew" title="Tạo tab điểm mới cho kỳ thi khác">+ Tab mới</button></div>' +
      '<div class="grid g21"><section class="card"><div class="row"><h2 style="margin:0">' + esc(X.n) + '</h2><span class="sp"></span>' + (isCus ? '<button class="btn sm gh" id="cedit">Sửa tab</button>' : '') + '<button class="btn sm" id="padd">+ Ghi điểm' + (multi && sub !== 'tot' ? ' ' + esc(subName.split(' ')[0]) : '') + '</button></div>' +
      (PT !== 'khac' ? (multi ? '<div class="seg psub" role="tablist" aria-label="Xem theo phần" style="margin-top:12px">' + X.parts.map(([k, n]) => '<button data-sub="' + k + '" class="' + (sub === k ? 'on' : '') + '" aria-selected="' + (sub === k) + '">' + esc(n) + '</button>').join('') + (X.agg === 'none' ? '' : '<button data-sub="tot" class="' + (sub === 'tot' ? 'on' : '') + '" aria-selected="' + (sub === 'tot') + '">' + esc(X.fullN || 'Full') + '</button>') + '</div>' : '') +
        '<div class="pst"><div><span class="xs mut">Gần nhất</span><b>' + (last ? esc(fmtS(val(last))) : '—') + '</b>' + (last ? '<span class="xs mut">' + fds(last.d) + '</span>' : '') + '</div><div><span class="xs mut">Cao nhất</span><b>' + (best != null ? esc(fmtS(best)) : '—') + '</b></div><div><span class="xs mut">Mục tiêu</span><b><input id="pgoal" value="' + esc(goal == null ? '' : String(goal).replace('.', ',')) + '" inputmode="decimal" aria-label="Mục tiêu ' + esc(subName) + '" style="width:90px;min-height:34px;padding:4px 8px;font-weight:800"></b></div><div><span class="xs mut">Còn thiếu</span><b>' + (best != null && goal != null ? (best >= goal ? '<span style="color:var(--ok)">Đã đạt</span>' : esc(fmtS(Math.round((goal - best) * 100) / 100))) : '—') + '</b></div></div>' + chart(L, X, goal, sub) : '') +
      (PT !== 'khac' && multi ? '<table class="sm" style="margin-top:10px"><thead><tr><th>Phần</th><th>Gần nhất</th><th>Cao nhất</th><th>Mục tiêu</th></tr></thead><tbody>' + X.parts.map(([k, n]) => { const g = pgoal(PT, k); return '<tr><td>' + esc(n) + '</td><td>' + vn0(lastPart[k]) + '</td><td><b>' + vn0(bestPart[k]) + '</b></td><td>' + (g == null ? '—' : vn0(g) + (bestPart[k] != null && bestPart[k] >= g ? ' <span style="color:var(--ok)">✓</span>' : '')) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      (PT === 'khac' ? '<div class="card" style="margin-top:14px;background:var(--sf2);box-shadow:none"><h3>Tab điểm tự tạo</h3><p class="sm mut" style="margin:0 0 10px">Cần theo dõi kỳ thi khác (TOEIC, VSTEP, thi thử chuyên…) với nhiều tiêu chí như IELTS/SAT? Tạo một tab riêng, tự đặt tên, số tiêu chí, thang điểm và cách tính tổng.</p>' + (pcus().length ? '<div class="row" style="gap:6px;margin-bottom:10px">' + pcus().map(c => '<button class="cchip" data-go="c_' + esc(c.id) + '" style="--k:' + esc(c.col) + '"><i></i>' + esc(c.n) + ' · ' + (c.parts || []).length + ' tiêu chí</button>').join('') + '</div>' : '') + '<button class="btn sm" id="cnew2">+ Tạo tab mới</button></div>' : '') +
      '</section><section class="card"><div class="row"><h2 style="margin:0">Lịch sử</h2><span class="sp"></span>' + (multi && sub !== 'tot' ? '<span class="xs mut">Các lần có ' + esc(subName) + ' · ' + H.length + '/' + L.length + '</span>' : '') + '</div>' + (H.length ? '<ul class="plog" style="margin-top:8px">' + H.map(e => '<li><button class="pli" data-pe="' + esc(e.id) + '"><div class="row" style="gap:8px"><b>' + fd(e.d) + '</b><span class="chip">' + PK[e.kind] + '</span>' + tagOf(e) + '<span class="sp"></span><b style="font-size:18px">' + (sub !== 'tot' && e.p[sub] != null ? esc(X.fmt(e.p[sub])) : e.tot != null ? esc(X.fmt(e.tot)) + (PT === 'khac' && e.max ? '/' + vn0(e.max) : '') : '') + '</b></div><div class="xs mut">' + esc([PT === 'khac' ? e.name : '', e.src].filter(Boolean).join(' · ')) + (multi ? (e.src ? ' · ' : '') + X.parts.filter(([k]) => e.p[k] != null).map(([k, n]) => n.split(' ')[0] + ' ' + vn0(e.p[k])).join(' · ') : '') + '</div>' + (e.note ? '<div class="sm" style="margin-top:4px">' + esc(e.note) + '</div>' : '') + '</button></li>').join('') + '</ul>' : '<p class="mut">' + (L.length ? 'Chưa có lần nào có điểm ' + esc(subName) + '.' : 'Chưa ghi lần nào. Bấm “+ Ghi điểm” sau mỗi lần thi thử hoặc luyện đề — luyện riêng 1 kỹ năng cũng ghi được.') + '</p>') + '</section></div>' +
      (PT === 'thpt' && lv.length ? '<section class="card"><h2>Điểm luyện đề trong LvgnStu (thang 10)</h2><table class="sm"><tbody>' + lv.map(h => '<tr><td>' + fd(h.d) + '</td><td>' + esc(h.title) + (h.code ? ' · ' + esc(h.code) : '') + '</td><td style="text-align:right"><b>' + vn0(h.sc) + '</b></td></tr>').join('') + '</tbody></table></section>' : '');
    $$('[data-pt]', v).forEach(b => b.onclick = () => { PT = b.dataset.pt; draw(); });
    $$('[data-go]', v).forEach(b => b.onclick = () => { PT = b.dataset.go; draw(); });
    $$('[data-sub]', v).forEach(b => b.onclick = () => { PSUB[PT] = b.dataset.sub; draw(); });
    $('#cnew').onclick = () => cusDialog(null, draw); const c2 = $('#cnew2'); if (c2) c2.onclick = () => cusDialog(null, draw);
    const ce = $('#cedit'); if (ce) ce.onclick = () => cusDialog(X.cus, draw);
    $('#padd').onclick = () => progDialog(PT, null, draw);
    $$('[data-pe]', v).forEach(b => b.onclick = () => { const e = prog().find(x => x.id === b.dataset.pe); if (e) progDialog(PT, e, draw); });
    const g = $('#pgoal'); if (g) g.onchange = () => { const x = num(g.value), key = sub === 'tot' ? PT : PT + ':' + sub; S.st.pgoal = Object.assign({}, S.st.pgoal || {}); if (x == null) delete S.st.pgoal[key]; else if (isNaN(x)) { toast('Mục tiêu chưa đúng'); return; } else S.st.pgoal[key] = x; save(); draw(); };
    const ci = $('#ci'); if (ci) ci.onclick = () => { S.st.ci = Object.assign({}, S.st.ci || {}, { [today()]: 1 }); save(); toast('Đã điểm danh hôm nay'); draw(); };
    const cu = $('#ciun'); if (cu) cu.onclick = () => { S.st.ci = Object.assign({}, S.st.ci || {}); delete S.st.ci[today()]; save(); draw(); };
    $('#stn').onchange = e => { S.st.set.stn = +e.target.value; save(); draw(); };
  };
  draw();
});

// =====================================================================
// SKUL SCORE — điểm trên trường theo Thông tư 22/2021/TT-BGDĐT
// =====================================================================
const SUBS = [
  ['toan', 'Toán', 4], ['van', 'Ngữ văn', 4], ['anh', 'Tiếng Anh', 4], ['ly', 'Vật lí', 3], ['su', 'Lịch sử', 3],
  ['dia', 'Địa lí', 3], ['ktpl', 'GD Kinh tế và Pháp luật', 3], ['tin', 'Tin học', 3], ['qp', 'GD Quốc phòng và An ninh', 2]
];
const SK = { tab: '1' };
function skRoot() { if (!S.st.sk || typeof S.st.sk !== 'object') S.st.sk = { g: '11', y: {} }; if (!S.st.sk.y) S.st.sk.y = {}; return S.st.sk; }
function skYear(g) { const R = skRoot(); g = g || R.g || '11'; const y = R.y[g] || (R.y[g] = { tx: {}, tg: {}, s: { 1: {}, 2: {} } }); y.tx = y.tx || {}; y.tg = y.tg || {}; y.s = y.s || { 1: {}, 2: {} }; y.s[1] = y.s[1] || {}; y.s[2] = y.s[2] || {}; return y; }
const ntx = (y, k) => { const d = SUBS.find(s => s[0] === k)[2]; const n = +y.tx[k]; return n >= 1 && n <= 4 ? n : d; };
const rec = (y, h, k) => { const r = y.s[h][k] || (y.s[h][k] = { tx: [null, null, null, null], gk: null, ck: null }); r.tx = (r.tx || []).concat([null, null, null, null]).slice(0, 4); return r; };
const t10 = x => Math.round(x * 10);
// điểm đánh giá: số nguyên hoặc thập phân 1 chữ số sau khi làm tròn
const r1 = x => Math.floor(x * 10 + .5 + 1e-9) / 10;
// ĐTBmhk = (TĐĐGtx + 2·ĐĐGgk + 3·ĐĐGck) / (số ĐĐGtx + 5), làm tròn 1 chữ số thập phân — trả về phần mười (số nguyên)
function hk10(r, n, fill) {
  const tx = r.tx.slice(0, n).map(v => v == null ? fill : v), gk = r.gk == null ? fill : r.gk, ck = r.ck == null ? fill : r.ck;
  const have = tx.filter(v => v != null);
  if (gk == null || ck == null || !have.length) return null;
  const num10 = have.reduce((a, b) => a + t10(b), 0) + 2 * t10(gk) + 3 * t10(ck), den = have.length + 5;
  return Math.floor((2 * num10 + den) / (2 * den));
}
// ĐTBmcn = (ĐTBmhkI + 2·ĐTBmhkII) / 3, làm tròn 1 chữ số thập phân
const cn10 = (a, b) => a == null || b == null ? null : Math.floor((2 * (a + 2 * b) + 3) / 6);
const complete = (r, n) => r.gk != null && r.ck != null && r.tx.slice(0, n).every(v => v != null);
function avgs(y) {
  const o = {};
  for (const [k] of SUBS) {
    const n = ntx(y, k), a = rec(y, 1, k), b = rec(y, 2, k);
    const h1 = hk10(a, n), h2 = hk10(b, n);
    o[k] = { n, h1, h2, f1: complete(a, n), f2: complete(b, n), cn: cn10(h1, h2) };
  }
  return o;
}
function missing(y, k, scope) {
  const n = ntx(y, k), out = [];
  for (const h of scope === 'cn' ? [1, 2] : [+scope]) { const r = rec(y, h, k), L = []; r.tx.slice(0, n).forEach((v, i) => { if (v == null) L.push('TX' + (i + 1)); }); if (r.gk == null) L.push('GK'); if (r.ck == null) L.push('CK'); if (L.length) out.push({ h, L }); }
  return out;
}
function need(y, k, scope, tgt) {
  const n = ntx(y, k), T = Math.round(tgt * 10);
  const res = x => scope === 'cn' ? cn10(hk10(rec(y, 1, k), n, x), hk10(rec(y, 2, k), n, x)) : hk10(rec(y, +scope, k), n, x);
  const miss = missing(y, k, scope); if (!miss.length) { const r = res(null); return { done: true, ok: r != null && r >= T, r }; }
  if (res(10) < T) return { imp: true, miss };
  if (res(0) >= T) return { free: true, miss };
  for (let i = 0; i <= 100; i++) { const x = i / 10; if (res(x) >= T) return { x, miss }; }
  return { imp: true, miss };
}
const LVN = ['Chưa đạt', 'Đạt', 'Khá', 'Tốt'];
function level(vals) { // vals: phần mười
  const a = vals.map(x => x / 10);
  if (a.every(x => x >= 6.5) && a.filter(x => x >= 8).length >= 6) return 3;
  if (a.every(x => x >= 5) && a.filter(x => x >= 6.5).length >= 6) return 2;
  if (a.filter(x => x >= 5).length >= 6 && a.every(x => x >= 3.5)) return 1;
  return 0;
}
function levelAdj(vals) { // khoản 3 Điều 9: thấp xuống từ 2 mức trở lên chỉ do 1 môn → điều chỉnh lên mức liền kề
  const base = level(vals); let best = base;
  vals.forEach((_, i) => { const c = vals.slice(); c[i] = 100; best = Math.max(best, level(c)); });
  if (best >= 2 && best - base >= 2) return { lv: best - 1, base, adj: true };
  return { lv: base, base, adj: false };
}
const sc = x => x == null ? '—' : (x / 10).toFixed(1).replace('.', ',');
const cls = x => x == null ? '' : x >= 80 ? ' g8' : x >= 65 ? ' g65' : x >= 50 ? '' : ' g5';
reg('skul', v => {
  const R = skRoot();
  const draw = () => {
    const g = R.g || '11', y = skYear(g), A = avgs(y), tab = SK.tab;
    const col = tab === 'cn' ? 'cn' : 'h' + tab;
    const vals = SUBS.map(([k]) => A[k][col]), allIn = vals.every(x => x != null);
    const L = allIn ? levelAdj(vals) : null;
    const a01 = ['toan', 'ly', 'anh'].map(k => A[k][col]), a01ok = a01.every(x => x != null);
    let body = '';
    if (tab !== 'cn') {
      const h = +tab;
      body = '<div class="shw" style="max-height:none"><table class="sh skt"><thead><tr><th class="c1" style="cursor:default">Môn</th><th title="Số điểm đánh giá thường xuyên">Cột TX</th><th>TX1</th><th>TX2</th><th>TX3</th><th>TX4</th><th>Giữa kì</th><th>Cuối kì</th><th>TB học kì ' + (h === 1 ? 'I' : 'II') + '</th><th>Mục tiêu</th><th>Cần đạt</th></tr></thead><tbody>' +
        SUBS.map(([k, name]) => {
          const r = rec(y, h, k), n = A[k].n, av = A[k]['h' + h], full = A[k]['f' + h], tg = y.tg[k];
          const nd = tg != null && tg !== '' ? need(y, k, String(h), +tg) : null;
          return '<tr data-k="' + k + '"><td class="c1"><b>' + esc(name) + '</b></td><td><div class="stp"><button data-n="-1" aria-label="Bớt 1 cột TX ' + esc(name) + '">−</button><span>' + n + '</span><button data-n="1" aria-label="Thêm 1 cột TX ' + esc(name) + '">+</button></div></td>' +
            [0, 1, 2, 3].map(i => '<td>' + (i < n ? '<input class="si" data-f="tx' + i + '" inputmode="decimal" value="' + (r.tx[i] == null ? '' : String(r.tx[i]).replace('.', ',')) + '" aria-label="' + esc(name) + ' TX' + (i + 1) + '">' : '<span class="xs mut">—</span>') + '</td>').join('') +
            '<td><input class="si" data-f="gk" inputmode="decimal" value="' + (r.gk == null ? '' : String(r.gk).replace('.', ',')) + '" aria-label="' + esc(name) + ' giữa kì"></td><td><input class="si" data-f="ck" inputmode="decimal" value="' + (r.ck == null ? '' : String(r.ck).replace('.', ',')) + '" aria-label="' + esc(name) + ' cuối kì"></td>' +
            '<td class="avg' + cls(av) + '">' + (av == null ? '<span class="xs mut">chưa đủ</span>' : sc(av) + (full ? '' : '<small title="Chưa đủ cột TX — đang tính theo số cột đã có"> tạm</small>')) + '</td>' +
            '<td><input class="si tg" data-tg inputmode="decimal" value="' + (tg == null ? '' : String(tg).replace('.', ',')) + '" placeholder="—" aria-label="Mục tiêu ' + esc(name) + '"></td><td class="nd">' + ndTxt(nd) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      body = '<div class="shw" style="max-height:none"><table class="sh skt"><thead><tr><th class="c1" style="cursor:default">Môn</th><th>TB kì I</th><th>TB kì II</th><th>TB cả năm</th><th>Mục tiêu</th><th>Cần đạt (các bài còn lại)</th></tr></thead><tbody>' +
        SUBS.map(([k, name]) => { const a = A[k], tg = y.tg[k], nd = tg != null && tg !== '' ? need(y, k, 'cn', +tg) : null; return '<tr data-k="' + k + '"><td class="c1"><b>' + esc(name) + '</b></td><td class="avg' + cls(a.h1) + '">' + sc(a.h1) + '</td><td class="avg' + cls(a.h2) + '">' + sc(a.h2) + '</td><td class="avg' + cls(a.cn) + '" style="font-size:16px">' + sc(a.cn) + '</td><td><input class="si tg" data-tg inputmode="decimal" value="' + (tg == null ? '' : String(tg).replace('.', ',')) + '" placeholder="—" aria-label="Mục tiêu ' + esc(name) + '"></td><td class="nd">' + ndTxt(nd, true) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    // gợi ý mức Tốt
    let tip = '';
    if (allIn && L.lv < 3) {
      const a = vals.map(x => x / 10), low = SUBS.filter((s, i) => a[i] < 6.5).map(s => s[1]), n8 = a.filter(x => x >= 8).length;
      const near = SUBS.map((s, i) => [s[1], a[i]]).filter(x => x[1] < 8).sort((p, q) => q[1] - p[1]).slice(0, Math.max(0, 6 - n8));
      tip = '<p class="sm" style="margin:8px 0 0">Để lên mức <b>Tốt</b>: ' + (low.length ? 'nâng ' + low.map(esc).join(', ') + ' lên từ 6,5; ' : '') + (n8 < 6 ? 'cần thêm ' + (6 - n8) + ' môn đạt từ 8,0 — gần nhất: ' + near.map(x => esc(x[0]) + ' (' + vn(x[1]) + ')').join(', ') + '.' : 'đã đủ 6 môn từ 8,0.') + '</p>';
    }
    v.innerHTML = '<div class="top"><div><h1>Skul score</h1><p class="sub">Điểm trên trường theo Thông tư 22/2021/TT-BGDĐT. Bạn nhập điểm, máy tự tính trung bình đúng công thức và gợi ý điểm cần đạt cho các bài còn lại.</p></div><label class="fld" style="min-width:140px"><span class="f">Năm học</span><select id="skg">' + ['10', '11', '12'].map(x => '<option value="' + x + '"' + (x === g ? ' selected' : '') + '>Lớp ' + x + '</option>').join('') + '</select></label></div>' +
      '<div class="tabs" role="tablist">' + [['1', 'Học kì I'], ['2', 'Học kì II'], ['cn', 'Cả năm']].map(([k, n]) => '<button class="tab' + (tab === k ? ' on' : '') + '" data-tab="' + k + '" role="tab" aria-selected="' + (tab === k) + '">' + n + '</button>').join('') + '</div>' +
      '<div class="grid g3" style="margin-bottom:14px"><section class="card" style="margin:0"><div class="xs mut" style="font-weight:800">KẾT QUẢ HỌC TẬP ' + (tab === 'cn' ? 'CẢ NĂM' : 'HỌC KÌ ' + (tab === '1' ? 'I' : 'II')) + '</div><div class="sklv">' + (L ? LVN[L.lv] : '—') + '</div><p class="xs mut" style="margin:4px 0 0">' + (L ? (L.adj ? 'Được nâng từ mức ' + LVN[L.base] + ' lên mức liền kề vì chỉ 1 môn kéo xuống từ 2 mức (khoản 3 Điều 9). ' : '') + 'Giả định các môn đánh giá bằng nhận xét đều Đạt.' : 'Cần đủ TB của cả 9 môn.') + '</p>' + tip + '</section>' +
      '<section class="card" style="margin:0"><div class="xs mut" style="font-weight:800">TB 3 MÔN A01 (TOÁN · LÝ · ANH)</div><div class="sklv">' + (a01ok ? vn(a01.reduce((s, x) => s + x, 0) / 30, 2) : '—') + '</div><p class="xs mut" style="margin:4px 0 0">Tham khảo cho xét học bạ — mỗi trường có cách tính riêng.</p></section>' +
      '<section class="card" style="margin:0"><div class="xs mut" style="font-weight:800">TB CÁC MÔN (THAM KHẢO)</div><div class="sklv">' + (allIn ? vn(vals.reduce((s, x) => s + x, 0) / vals.length / 10, 2) : '—') + '</div><p class="xs mut" style="margin:4px 0 0">Thông tư 22 không dùng điểm này để xếp loại.</p></section></div>' +
      body +
      '<details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:800">Cách tính (Thông tư 22/2021/TT-BGDĐT)</summary><div class="sm" style="margin-top:8px"><p><b>TB môn học kì</b> = (Tổng điểm TX + 2 × Giữa kì + 3 × Cuối kì) ÷ (Số cột TX + 5), làm tròn đến 1 chữ số thập phân.</p><p><b>TB môn cả năm</b> = (TB kì I + 2 × TB kì II) ÷ 3, làm tròn đến 1 chữ số thập phân (dùng TB học kì đã làm tròn).</p><p><b>Số cột TX mỗi học kì</b>: môn 35 tiết/năm: 2 cột; trên 35 đến 70 tiết: 3 cột; trên 70 tiết: 4 cột. Môn có cụm chuyên đề học tập được thêm 1 cột TX cho chuyên đề. Bạn chỉnh số cột của từng môn ở cột “Cột TX” cho khớp sổ điểm của trường.</p><p><b>Mức Tốt</b>: mọi môn tính điểm có TB từ 6,5 và ít nhất 6 môn từ 8,0. <b>Khá</b>: mọi môn từ 5,0 và ít nhất 6 môn từ 6,5. <b>Đạt</b>: ít nhất 6 môn từ 5,0 và không môn nào dưới 3,5. Còn lại: Chưa đạt. (Mức Tốt/Khá còn yêu cầu các môn đánh giá bằng nhận xét đạt mức Đạt.)</p><p><b>Cần đạt</b>: điểm tối thiểu (như nhau) ở mọi bài chưa có điểm để TB sau khi làm tròn đạt mục tiêu. “TB tạm” là TB tính trên số cột TX đã có.</p></div></details>';
    $('#skg').onchange = e => { R.g = e.target.value; save(); draw(); };
    $$('[data-tab]', v).forEach(b => b.onclick = () => { SK.tab = b.dataset.tab; draw(); });
    $$('tr[data-k]', v).forEach(tr => {
      const k = tr.dataset.k;
      $$('[data-n]', tr).forEach(b => b.onclick = () => { const n = Math.max(1, Math.min(4, ntx(y, k) + +b.dataset.n)); y.tx[k] = n; save(); draw(); });
      $$('input[data-f]', tr).forEach(inp => inp.onchange = () => {
        const x = num(inp.value), f = inp.dataset.f, r = rec(y, +tab, k);
        if (x != null && (isNaN(x) || x < 0 || x > 10)) { toast('Điểm từ 0 đến 10'); inp.value = ''; return; }
        const val = x == null ? null : r1(x); if (x != null && val !== x) toast('Đã làm tròn ' + String(x).replace('.', ',') + ' → ' + String(val).replace('.', ','));
        if (f[0] === 't') r.tx[+f.slice(2)] = val; else r[f] = val; save(); draw();
        const nx = $('tr[data-k="' + k + '"] input[data-f="' + f + '"]', v); if (nx) { const all = $$('input.si', v), i = all.indexOf(nx); if (all[i + 1]) all[i + 1].focus(); }
      });
      const tg = $('input[data-tg]', tr); if (tg) tg.onchange = () => { const x = num(tg.value); if (x != null && (isNaN(x) || x < 0 || x > 10)) { toast('Mục tiêu từ 0 đến 10'); tg.value = ''; return; } if (x == null) delete y.tg[k]; else y.tg[k] = r1(x); save(); draw(); };
    });
  };
  draw();
});
function ndTxt(nd, cn) {
  if (!nd) return '<span class="xs mut">Nhập mục tiêu</span>';
  if (nd.done) return nd.ok ? '<span style="color:var(--ok);font-weight:800">Đã đạt ✓</span>' : '<span style="color:var(--bad);font-weight:700">Chưa đạt (' + sc(nd.r) + ')</span>';
  const where = nd.miss.map(m => m.L.join(', ') + (cn ? ' (kì ' + (m.h === 1 ? 'I' : 'II') + ')' : '')).join(' · ');
  if (nd.imp) return '<span style="color:var(--bad);font-weight:700">Không thể đạt</span><div class="xs mut">dù ' + esc(where) + ' đều 10</div>';
  if (nd.free) return '<span style="color:var(--ok);font-weight:800">Chắc chắn đạt</span><div class="xs mut">kể cả các bài còn lại 0 điểm</div>';
  return '<b style="font-size:16px">≥ ' + vn(nd.x) + '</b><div class="xs mut">ở ' + esc(where) + '</div>';
}
window.LVPLAN = { streak, tasks, QD, hk10, cn10, level, levelAdj };
})();

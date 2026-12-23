/* LvgnStu — đồng bộ 2 chiều với Google Calendar
   • Đẩy lên: lịch Nai's (lặp hằng tuần) và lịch thi học kì — KHÔNG đưa lộ trình lên
     → vào một lịch riêng tên "LvgnStu" trên Google Calendar (không đụng vào lịch chính của bạn).
   • Kéo về: sửa giờ / đổi ngày / đổi tên / xoá một lịch LvgnStu trên Google Calendar → Nai's cập nhật theo.
     Lịch có sẵn trên Google Calendar (lịch chính và lịch bạn chọn) hiện trong Nai's dạng khối xám,
     lộ trình tự né các giờ đó.
   Cần googleClientId trong config.js (xem README, mục Google Calendar). */
(() => {
'use strict';
const { S, save, route, toast, modal, closeModal, esc, $, $$, today, addD, monday, pd, DOW, t2m, hkL, weekPlan, plain, SJ, fds } = window.LV;
const CID = String((window.LVCFG || {}).googleClientId || '').trim();
const HAS = !!CID && !/DIEN_/.test(CID);
const SC = ['calendar.app.created', 'calendar.events.readonly', 'calendar.calendarlist.readonly'].map(x => 'https://www.googleapis.com/auth/' + x);
const API = 'https://www.googleapis.com/calendar/v3';
const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh'; } catch (e) { return 'Asia/Ho_Chi_Minh'; } })();
const G = { tok: null, exp: 0, busy: {}, st: 'idle', err: '', running: false, again: false, lastH: '', pulled: 0, cals: null };
const LSG = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
{ const o = LSG.get('lv_gctok'); if (o && o.exp > Date.now() + 60000) { G.tok = o.tok; G.exp = o.exp; } }
{ const o = LSG.get('lv_gcbusy'); if (o && o.busy) G.busy = o.busy; }
const cfg = () => { const c = S.st.gcal && typeof S.st.gcal === 'object' ? S.st.gcal : (S.st.gcal = {}); if (!c.map || typeof c.map !== 'object') c.map = {}; if (!Array.isArray(c.pull)) c.pull = ['primary']; return c; };
const on = () => HAS && !!(S.st.gcal && S.st.gcal.on);
const ready = () => !!G.tok && G.exp > Date.now() + 30000;
const enc = encodeURIComponent;
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const mins = d => d.getHours() * 60 + d.getMinutes();

// ---------- đăng nhập Google (Google Identity Services, mã truy cập 1 giờ)
let gisP = null;
function gis() {
  if (!gisP) gisP = new Promise((res, rej) => {
    if (window.google && google.accounts && google.accounts.oauth2) { res(); return; }
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisP = null; rej(new Error('gis')); }; document.head.append(s);
  });
  return gisP;
}
async function getToken(force) {
  try { await gis(); } catch (e) { throw { msg: 'Không tải được thư viện đăng nhập của Google — kiểm tra mạng' }; }
  return new Promise((res, rej) => {
    const c = google.accounts.oauth2.initTokenClient({
      client_id: CID, scope: SC.join(' '), login_hint: (S.fb && S.fb.email) || undefined,
      callback: r => {
        if (!r || r.error) { rej({ msg: (r && (r.error_description || r.error)) || 'Google từ chối', code: r && r.error }); return; }
        if (!google.accounts.oauth2.hasGrantedAllScopes(r, ...SC)) { rej({ msg: 'Bạn chưa tick đủ các quyền Google Calendar trong cửa sổ của Google — bấm kết nối lại và tick hết các ô.', code: 'scope' }); return; }
        G.tok = r.access_token; G.exp = Date.now() + (Math.max(300, +r.expires_in || 3600) - 60) * 1000; LSG.set('lv_gctok', { tok: G.tok, exp: G.exp }); res(G.tok);
      },
      error_callback: e => rej({ msg: e && e.type === 'popup_closed' ? 'Bạn đã đóng cửa sổ Google.' : e && e.type === 'popup_failed_to_open' ? 'Trình duyệt chặn cửa sổ của Google — cho phép popup rồi bấm lại.' : 'Chưa kết nối được Google (' + ((e && e.type) || 'lỗi') + ').', code: e && e.type })
    });
    c.requestAccessToken({ prompt: force ? 'consent' : '' });
  });
}
async function api(method, path, body, q) {
  if (!ready()) throw { code: 'auth', msg: 'Cần kết nối lại Google Calendar' };
  const u = API + path + (q ? '?' + new URLSearchParams(q) : '');
  const r = await fetch(u, { method, headers: Object.assign({ Authorization: 'Bearer ' + G.tok }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { G.tok = null; LSG.del('lv_gctok'); throw { code: 'auth', msg: 'Phiên kết nối Google đã hết hạn' }; }
  if (r.status === 204 || r.status === 410 && method === 'DELETE') return null;
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    const m = (j && j.error && j.error.message) || ('Lỗi ' + r.status);
    throw { code: r.status, msg: /has not been used|is disabled/i.test(m) ? 'Google Calendar API chưa được bật trong Google Cloud (xem hướng dẫn, bước bật API).' : m };
  }
  return j;
}
async function listAll(path, q) {
  const out = []; let tok = '';
  do { const r = await api('GET', path, null, Object.assign({}, q, tok ? { pageToken: tok } : {})); (r.items || []).forEach(x => out.push(x)); tok = r.nextPageToken || ''; } while (tok);
  return out;
}

// ---------- dữ liệu muốn có trên Google Calendar
const dt = (d, t) => ({ dateTime: d + 'T' + t + ':00', timeZone: TZ });
const firstDate = (c, dow) => addD(c.since, (dow + 6) % 7);
function desired() {
  const c = cfg(), out = {}; if (!c.since) c.since = monday(today());
  for (const dow of DOW) for (const r of (S.st.tt[dow] || [])) {
    const a = t2m(r.a), b = t2m(r.b); if (a == null || b == null || b <= a) continue;
    const d = firstDate(c, dow);
    out['tt:' + r.id] = { summary: r.c || '(chưa ghi nội dung)', description: String(r.t || ''), start: dt(d, r.a), end: dt(d, r.b), recurrence: ['RRULE:FREQ=WEEKLY'] };
  }
  for (const e of hkL()) { if (!e.d || !e.m || t2m(e.a) == null || t2m(e.b) == null) continue; out['hk:' + e.id] = { summary: 'Thi học kì · ' + e.m, description: e.ky || '', start: dt(e.d, e.a), end: dt(e.d, e.b), colorId: '11' }; }
  // Lộ trình KHÔNG đưa lên Google Calendar (chỉ Nai's + thi học kì)
  return out;
}
const hashOf = o => JSON.stringify([o.summary, o.description, o.start.dateTime, o.end.dateTime, o.recurrence || [], o.colorId || '']);
const localHash = () => { try { return on() ? JSON.stringify(Object.entries(desired()).map(([k, v]) => [k, hashOf(v)])) : ''; } catch (e) { return ''; } };
function body(id, o) { return Object.assign({}, o, { extendedProperties: { private: { lv: '1', lvid: id } }, reminders: id.startsWith('hk:') ? { useDefault: true } : { useDefault: false, overrides: [] } }); }
function strip(h) { const d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n'); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); }
function findTT(rid) { for (const dow of DOW) { const L = S.st.tt[dow] || []; const i = L.findIndex(r => r.id === rid); if (i >= 0) return { dow, L, i, r: L[i] }; } return null; }
// sửa trên Google → sửa trong LvgnStu
function applyRemote(id, ev) {
  const before = JSON.stringify([S.st.tt, S.st.hk]), ch = () => JSON.stringify([S.st.tt, S.st.hk]) !== before;
  if (!ev.start || !ev.start.dateTime || !ev.end || !ev.end.dateTime) return false;
  const s = new Date(ev.start.dateTime), e = new Date(ev.end.dateTime), a = hm(s), b = ymd(e) !== ymd(s) ? '23:59' : hm(e);
  if (id.startsWith('tt:')) {
    const f = findTT(id.slice(3)); if (!f) return false;
    Object.assign(f.r, { a, b, c: (ev.summary || '').trim() || f.r.c, t: strip(ev.description) });
    const nd = s.getDay(); if (nd !== f.dow) { f.L.splice(f.i, 1); (S.st.tt[nd] = S.st.tt[nd] || []).push(f.r); }
    return ch();
  }
  if (id.startsWith('hk:')) {
    const x = hkL().find(o => o.id === id.slice(3)); if (!x) return false;
    const m = (ev.summary || '').replace(/^Thi học kì\s*·\s*/i, '').trim();
    Object.assign(x, { d: ymd(s), a, b }); if (m) x.m = m; return ch();
  }
  return false;
}
// mục đã xoá trong LvgnStu nhưng vừa được sửa trên Google → tạo lại theo bản trên Google
function addLocal(id, ev) {
  if (!ev.start || !ev.start.dateTime || !ev.end || !ev.end.dateTime) return false;
  const s = new Date(ev.start.dateTime), e = new Date(ev.end.dateTime), a = hm(s), b = ymd(e) !== ymd(s) ? '23:59' : hm(e);
  if (id.startsWith('tt:')) { const d = s.getDay(); (S.st.tt[d] = S.st.tt[d] || []).push({ id: id.slice(3), a, b, c: (ev.summary || '').trim() || '(chưa ghi nội dung)', t: strip(ev.description) }); return true; }
  if (id.startsWith('hk:')) { const m = (ev.summary || '').replace(/^Thi học kì\s*·\s*/i, '').trim(); if (!m) return false; hkL().push({ id: id.slice(3), ky: strip(ev.description) || 'Thi học kì', d: ymd(s), m, a, b }); return true; }
  return false;
}
function deleteLocal(id) {
  if (id.startsWith('tt:')) { const f = findTT(id.slice(3)); if (f) { f.L.splice(f.i, 1); return true; } }
  if (id.startsWith('hk:')) { const n = hkL().length; S.st.hk = hkL().filter(o => o.id !== id.slice(3)); return S.st.hk.length !== n; }
  return false;
}

// ---------- lịch Google hiện trong Nai's
function addBusy(B, ev, src) {
  if (!ev || ev.status === 'cancelled' || !ev.start) return;
  if ((ev.attendees || []).some(x => x.self && x.responseStatus === 'declined')) return;
  const t = (ev.summary || '(Bận)').trim();
  if (ev.start.date) { for (let d = ev.start.date; d < (ev.end && ev.end.date || addD(ev.start.date, 1)); d = addD(d, 1)) (B[d] = B[d] || []).push({ id: ev.id, t, allDay: true, s: 0, e: 1440, src }); return; }
  let cur = new Date(ev.start.dateTime); const end = new Date(ev.end.dateTime);
  while (cur < end) {
    const nx = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1), seg = end < nx ? end : nx;
    (B[ymd(cur)] = B[ymd(cur)] || []).push({ id: ev.id, t, allDay: false, s: mins(cur), e: seg === nx ? 1440 : mins(seg), src });
    cur = nx;
  }
}
async function pull() {
  const c = cfg(), t = today(), a = pd(addD(monday(t), -7)), b = pd(addD(monday(t), 49)), B = {};
  const q = { singleEvents: 'true', orderBy: 'startTime', timeMin: a.toISOString(), timeMax: b.toISOString(), maxResults: '2500' };
  for (const cal of c.pull) { if (!cal || cal === c.cal) continue; try { (await listAll('/calendars/' + enc(cal) + '/events', q)).forEach(ev => addBusy(B, ev, cal)); } catch (e) { if (e.code === 'auth') throw e; } }
  // lịch bạn tự tạo thẳng trong lịch "LvgnStu" trên Google (không phải do LvgnStu đẩy lên)
  if (c.cal) (await listAll('/calendars/' + enc(c.cal) + '/events', q)).forEach(ev => { const p = ev.extendedProperties && ev.extendedProperties.private; if (!(p && p.lvid)) addBusy(B, ev, c.cal); });
  for (const d in B) B[d].sort((x, y) => x.s - y.s);
  G.busy = B; G.pulled = Date.now(); LSG.set('lv_gcbusy', { at: G.pulled, busy: B });
}

// ---------- đồng bộ
async function sync(why) {
  if (!on()) return;
  if (G.running) { G.again = true; return; }
  if (!ready()) { G.st = 'auth'; repaint(); return; }
  G.running = true; G.st = 'sync'; repaint();
  const c = cfg(); let fromG = 0;
  try {
    if (c.cal) { try { await api('GET', '/calendars/' + enc(c.cal)); } catch (e) { if (e.code === 404 || e.code === 403 || e.code === 410) { c.cal = ''; c.map = {}; } else throw e; } }
    if (!c.cal) { const cal = await api('POST', '/calendars', { summary: 'LvgnStu', description: 'Lịch học từ LvgnStu: Nai\'s, thi học kì, lộ trình.', timeZone: TZ }); c.cal = cal.id; c.map = {}; save(); }
    if (!c.since) c.since = monday(today());
    const path = '/calendars/' + enc(c.cal) + '/events', R = {}, rev = {};
    for (const id in c.map) if (c.map[id] && c.map[id].e) rev[c.map[id].e] = id;
    for (const ev of await listAll(path, { showDeleted: 'true', maxResults: '2500' })) {
      if (ev.recurringEventId) continue; const p = ev.extendedProperties && ev.extendedProperties.private, id = (p && p.lvid) || rev[ev.id]; if (id) R[id] = ev;
    }
    // 1) thay đổi trên Google → LvgnStu. Nếu cùng một mục bị sửa ở cả hai nơi, bản trên Google được giữ.
    let D = desired();
    const wiped = !Object.keys(R).length; // lịch trên Google trống trơn → coi như cần đẩy lại, không xoá gì trong LvgnStu
    for (const id in c.map) {
      const rec = c.map[id], ev = R[id]; if (id.startsWith('rm:')) continue;
      if (!ev && wiped) continue;
      if (!ev || ev.status === 'cancelled') { if (deleteLocal(id)) fromG++; delete c.map[id]; continue; }
      if (ev.updated === rec.u) continue;
      if (D[id] ? applyRemote(id, ev) : addLocal(id, ev)) fromG++;
      rec.u = ev.updated;
    }
    if (fromG) D = desired();
    // 2) LvgnStu → Google
    for (const id in D) {
      const ev = R[id], rec = c.map[id], h = hashOf(D[id]);
      if (ev && ev.status !== 'cancelled') {
        if (rec && rec.h === h && rec.e === ev.id && rec.u === ev.updated) continue;
        if (rec && rec.h === h && rec.e === ev.id && !id.startsWith('rm:')) { rec.u = ev.updated; continue; }
        const n = await api('PUT', path + '/' + enc(ev.id), body(id, D[id])); c.map[id] = { e: n.id, h, u: n.updated };
      } else {
        const n = await api('POST', path, body(id, D[id])); c.map[id] = { e: n.id, h, u: n.updated };
      }
    }
    // 3) mục đã xoá trong LvgnStu → xoá trên Google
    for (const id in R) { if (D[id]) continue; if (R[id].status !== 'cancelled') { try { await api('DELETE', path + '/' + enc(R[id].id)); } catch (e) { if (e.code !== 404 && e.code !== 410) throw e; } } delete c.map[id]; }
    for (const id in c.map) if (!D[id]) delete c.map[id];
    await pull();
    c.last = Date.now(); G.st = 'ok'; G.err = ''; G.lastH = localHash();
    save();
    if (fromG) toast('Đã cập nhật Nai\'s theo ' + fromG + ' thay đổi trên Google Calendar');
    else if (why === 'manual') toast('Đã đồng bộ với Google Calendar');
  } catch (e) {
    console.warn('gcal', e); G.st = e && e.code === 'auth' ? 'auth' : 'err'; G.err = (e && e.msg) || String(e);
    if (why === 'manual') toast(G.err);
  } finally {
    G.running = false; repaint();
    if (G.again) { G.again = false; setTimeout(() => sync('again'), 1500); }
  }
}
function repaint() {
  const h = (location.hash || '#home').slice(1);
  if (!/^(tkb|home|lotrinh|pomodoro)?$/.test(h)) return;
  if (document.querySelector('.mbg')) return; const a = document.activeElement; if (a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable)) return;
  route(true);
}
async function connect(force) {
  if (!HAS) { dialog(); return; }
  try { await getToken(force === 'consent'); } catch (e) { toast(e.msg || 'Chưa kết nối được'); G.st = 'auth'; G.err = e.msg || ''; repaint(); return false; }
  const c = cfg(); if (!c.on) { c.on = true; c.since = c.since || monday(today()); save(); }
  await sync('manual'); return true;
}
async function disconnect(delCal) {
  const c = cfg();
  if (delCal && c.cal && ready()) { try { await api('DELETE', '/calendars/' + enc(c.cal)); } catch (e) {} c.cal = ''; c.map = {}; }
  c.on = false; save(); G.busy = {}; LSG.del('lv_gcbusy');
  try { if (G.tok && window.google && google.accounts) google.accounts.oauth2.revoke(G.tok, () => {}); } catch (e) {}
  G.tok = null; LSG.del('lv_gctok'); G.st = 'idle'; repaint();
}

// ---------- giao diện
function badge() { const c = on(); const col = !c ? 'var(--mut)' : G.st === 'err' ? 'var(--bad)' : !ready() || G.st === 'auth' ? 'var(--warn)' : 'var(--ok)'; return '<span class="dot" style="background:' + col + '" aria-hidden="true"></span>'; }
function note() {
  if (!on()) return '';
  if (G.st === 'sync') return '<p class="note ok xs" role="status">Đang đồng bộ Google Calendar…</p>';
  if (!ready() || G.st === 'auth') return '<p class="note" role="status">Google Calendar cần kết nối lại để đồng bộ (mỗi lần kết nối dùng được khoảng 1 giờ). <button class="btn sm" data-gcgo style="min-height:30px;margin-left:6px">Kết nối lại</button></p>';
  if (G.st === 'err') return '<p class="note" role="alert">Chưa đồng bộ được Google Calendar: ' + esc(G.err) + ' <button class="btn sm gh" data-gcgo style="min-height:30px;margin-left:6px">Thử lại</button></p>';
  return '';
}
const ago = t => { if (!t) return 'chưa lần nào'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }); };
async function dialog(after) {
  const c = cfg();
  if (!HAS) {
    modal('<h2>Google Calendar</h2><p>Phần đồng bộ Google Calendar chưa được cài: cần thêm <b>googleClientId</b> vào file <code>config.js</code>.</p><p class="sm mut">Làm theo mục <b>“Bật Google Calendar”</b> trong hướng dẫn cài đặt (README.md) — mất khoảng 10 phút, chỉ làm 1 lần.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x>Đóng</button></div>', m => { m.querySelector('[data-x]').onclick = closeModal; });
    return;
  }
  const st = !on() ? 'Chưa kết nối' : G.st === 'sync' ? 'Đang đồng bộ…' : !ready() ? 'Cần kết nối lại' : G.st === 'err' ? 'Lỗi: ' + G.err : 'Đã kết nối';
  modal('<div class="row"><h2 style="margin:0;flex:1">Google Calendar</h2>' + badge() + '<b class="sm">' + esc(st) + '</b></div>' +
    '<ul class="sm gcul"><li><b>LvgnStu → Google:</b> lịch Nai\'s (lặp lại mỗi tuần) và lịch thi học kì (không gồm lộ trình) được đưa vào một lịch riêng tên <b>“LvgnStu”</b> trên Google Calendar — không đụng vào lịch chính của bạn.</li><li><b>Google → LvgnStu:</b> sửa giờ, kéo sang ngày khác, đổi tên hoặc xoá một lịch trong lịch “LvgnStu” trên Google Calendar thì Nai\'s đổi theo. Nếu cùng một mục bị sửa ở cả hai nơi, <b>bản trên Google được giữ</b>.</li><li>Lịch có sẵn trên Google Calendar (các lịch bạn tick bên dưới) hiện trong Nai\'s dạng khối xám; lộ trình tự né các giờ đó.</li></ul>' +
    (on() ? '<p class="xs mut">Lần đồng bộ gần nhất: ' + ago(c.last) + '. Tự đồng bộ khi bạn sửa lịch và mỗi 10 phút, trong lúc còn kết nối.</p>' +
      '<h3 style="margin-top:14px">Lịch Google hiện trong Nai\'s</h3><div id="gccals" class="sm mut">' + (ready() ? 'Đang tải danh sách lịch…' : 'Kết nối lại để chọn lịch.') + '</div>' : '') +
    '<div class="row" style="margin-top:16px">' + (on() ? '<button class="btn gh dn sm" id="gcoff">Ngắt kết nối</button>' : '') + '<span class="sp"></span><button class="btn gh" data-x>Đóng</button>' + (on() && ready() ? '<button class="btn" id="gcsync">Đồng bộ ngay</button>' : '<button class="btn" id="gcgo">' + (on() ? 'Kết nối lại' : 'Kết nối Google Calendar') + '</button>') + '</div>', async m => {
    const fin = () => { closeModal(); if (after) after(); };
    m.querySelector('[data-x]').onclick = fin;
    const go = $('#gcgo', m); if (go) go.onclick = async () => { go.disabled = true; go.textContent = 'Đang mở cửa sổ Google…'; const ok = await connect(); closeModal(); if (ok) dialog(after); else if (after) after(); };
    const sy = $('#gcsync', m); if (sy) sy.onclick = async () => { sy.disabled = true; sy.textContent = 'Đang đồng bộ…'; await sync('manual'); closeModal(); dialog(after); };
    const off = $('#gcoff', m); if (off) off.onclick = () => modal('<h2>Ngắt kết nối Google Calendar?</h2><p class="sm">LvgnStu sẽ ngừng đồng bộ. Lịch trong Nai\'s vẫn giữ nguyên.</p><label class="tk"><input type="checkbox" id="gcdel"> Xoá luôn lịch “LvgnStu” trên Google Calendar</label><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn gh" data-x>Huỷ</button><button class="btn dn" id="gcok">Ngắt kết nối</button></div>', m2 => { m2.querySelector('[data-x]').onclick = closeModal; $('#gcok', m2).onclick = async () => { const d = $('#gcdel', m2).checked; closeModal(); await disconnect(d); toast('Đã ngắt kết nối Google Calendar'); if (after) after(); }; });
    const box = $('#gccals', m);
    if (box && on() && ready()) {
      try {
        if (!G.cals) G.cals = (await listAll('/users/me/calendarList', { maxResults: '250' })).filter(x => x.id !== c.cal);
        box.classList.remove('mut');
        box.innerHTML = G.cals.map(x => '<label class="tk"><input type="checkbox" data-cal="' + esc(x.id) + '"' + (c.pull.includes(x.primary ? 'primary' : x.id) ? ' checked' : '') + '> <span class="dot" style="background:' + esc(x.backgroundColor || '#999') + '"></span> ' + esc(x.summaryOverride || x.summary || x.id) + (x.primary ? ' <span class="xs mut">(lịch chính)</span>' : '') + '</label>').join('') || 'Không có lịch nào.';
        $$('[data-cal]', box).forEach(i => i.onchange = () => { const x = G.cals.find(o => o.id === i.dataset.cal), id = x && x.primary ? 'primary' : i.dataset.cal; c.pull = c.pull.filter(k => k !== id); if (i.checked) c.pull.push(id); save(); sync('opt'); });
      } catch (e) { box.textContent = 'Chưa tải được danh sách lịch: ' + (e.msg || ''); }
    }
  });
}
function busy(date) { return on() ? (G.busy[date] || []) : []; }

// tự đồng bộ: khi lịch đổi (kiểm tra mỗi 20 giây) và mỗi 10 phút
setInterval(() => {
  if (!on() || !ready() || G.running) return;
  if (localHash() !== G.lastH || Date.now() - G.pulled > 10 * 60000) sync('auto');
}, 20000);
const boot = () => { if (S.mode === 'init') { setTimeout(boot, 800); return; } setTimeout(() => { if (on() && ready()) sync('boot'); else if (on()) { G.st = 'auth'; repaint(); } }, 600); };
boot();
window.LVGCAL = { busy, badge, note, dialog, connect, sync, get state() { return G.st; } };
})();

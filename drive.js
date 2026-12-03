/* LvgnStu — Tài liệu của tôi (kiểu Drive): thư mục, tải lên, xem trước, tải về */
(() => {
'use strict';
const { reg, route, esc, $, $$, S, save, toast, modal, closeModal, confirmBox, fd, uid } = window.LV;
const DIRECT = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', csv: 'text/csv', md: 'text/markdown', json: 'application/json', txt: 'text/plain' };
const WRAP = { docx: 'Word', xlsx: 'Excel', pptx: 'PowerPoint', epub: 'Sách EPUB', zip: 'Tệp nén' };
const AUDIO = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', aac: 'audio/aac' };
const OLD = { doc: 'docx', xls: 'xlsx', ppt: 'pptx' };
const MB = 1024 * 1024, LIM = 20 * MB, LIMW = Math.floor(LIM * 3 / 4) - 1024;
const extOf = n => ((String(n).match(/\.([a-z0-9]+)$/i) || [])[1] || '').toLowerCase();
const kindOf = e => /^(png|jpe?g|gif|webp|svg)$/.test(e) ? 'img' : /^(mp4|webm)$/.test(e) ? 'vid' : e === 'pdf' ? 'pdf' : AUDIO[e] ? 'aud' : /^(csv|md|json|txt)$/.test(e) ? 'txt' : e === 'docx' ? 'doc' : e === 'xlsx' ? 'xls' : e === 'pptx' ? 'ppt' : 'oth';
const KC = { pdf: ['PDF', 'var(--bad)'], doc: ['DOC', 'var(--c-sat)'], xls: ['XLS', 'var(--ok)'], ppt: ['PPT', 'var(--warn)'], aud: ['NGHE', 'var(--c-ielts)'], vid: ['VIDEO', 'var(--c-ly)'], txt: ['TXT', 'var(--mut)'], img: ['ẢNH', 'var(--c-toan)'], oth: ['FILE', 'var(--c-hsa)'] };
const size = b => b >= MB ? (b / MB).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const D = { files: null, cwd: '', q: '', filt: 'all', sort: 'new', up: [], usage: null, view: 'grid' };
try { D.view = localStorage.getItem('lv_dview') || 'grid'; } catch (e) {}
let AS, DL;
// Bản offline (mở file index.html trên máy): nội dung tệp lưu trong IndexedDB, thông tin tệp trong localStorage
const OFF = !(window.claude && window.claude.use);
let IDBP = null;
function idb() { if (!IDBP) IDBP = new Promise((res, rej) => { const r = indexedDB.open('lvgnstu', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); return IDBP; }
async function idbDo(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('blobs', mode), rq = fn(tx.objectStore('blobs')); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }
const LAS = {
  upload: async blob => { const id = 'L' + uid(); await idbDo('readwrite', st => st.put(blob, id)); return { id }; },
  delete: id => idbDo('readwrite', st => st.delete(id)),
  get: id => idbDo('readonly', st => st.get(id)),
  list: async () => { const fs = Object.values(D.files || {}); let est = {}; try { est = await navigator.storage.estimate(); } catch (e) {} return { usage: { bytes: fs.reduce((a, f) => a + (f.size || 0), 0), files: fs.length, maxBytes: est.quota || 0 } }; }
};
const LMK = 'lv_files';
const lfiles = () => { try { return JSON.parse(localStorage.getItem(LMK)) || {}; } catch (e) { return {}; } };
const lsave = m => { try { localStorage.setItem(LMK, JSON.stringify(m)); } catch (e) { toast('Bộ nhớ trình duyệt đã đầy'); } };
const LCOL = { limit: () => ({ get: async () => ({ docs: Object.values(lfiles()).map(d => ({ data: () => d })) }) }), doc: id => ({ set: async o => { const m = lfiles(); m[id] = o; lsave(m); }, delete: async () => { const m = lfiles(); delete m[id]; lsave(m); } }) };
async function caps() {
  if (S.fb && S.mode === 'db') { AS = S.fb.assets; DL = window.LV.dlShim; return; }
  if (OFF) { AS = LAS; DL = window.LV.dlShim; return; }
  if (AS === undefined) { try { AS = window.claude && window.claude.use ? await window.claude.use('assets') : null; } catch (e) { AS = null; } }
  if (DL === undefined) { try { DL = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { DL = null; } }
}
const fcol = () => S.mode === 'db' ? S.mref.collection('files') : LCOL;
const folders = () => S.st.folders || (S.st.folders = []);
async function loadFiles() {
  if (D.files) return;
  const q = await fcol().limit(1000).get(); D.files = {};
  q.docs.forEach(x => { const d = x.data(); if (d && d.id) D.files[d.id] = JSON.parse(JSON.stringify(d)); });
}
const writeF = f => fcol().doc(f.id).set(JSON.parse(JSON.stringify(f))).catch(e => toast('Chưa lưu được thông tin tệp' + (e && e.code ? ' (' + e.code + ')' : '')));
function pathOf(id) { const out = []; let f = folders().find(x => x.id === id); while (f) { out.unshift(f); f = folders().find(x => x.id === f.p); } return out; }
function countIn(fid) { let n = Object.values(D.files || {}).filter(f => f.f === fid).length; folders().filter(x => x.p === fid).forEach(x => { n += countIn(x.id); }); return n; }
function b64(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(file); }); }
function unb64(s) { const bin = atob(s.trim()); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

async function uploadAll(list, redraw) {
  await caps();
  if (!AS) { toast('Chỉ chủ của trang mới tải lên được — hãy mở LvgnStu trong Claude'); return; }
  const files = [...list]; if (!files.length) return;
  for (const file of files) {
    const it = { name: file.name, st: 'Đang chuẩn bị…' }; D.up.unshift(it); D.up = D.up.slice(0, 8); redraw();
    const e = extOf(file.name);
    try {
      if (OFF) {
        if (file.size > (AS.max || 300 * MB)) throw { msg: 'Tệp lớn hơn ' + Math.round((AS.max || 300 * MB) / MB) + ' MB' };
        it.st = 'Đang lưu vào máy…'; redraw();
        const r0 = await AS.upload(file);
        const f0 = { id: uid(), name: file.name, size: file.size, ext: e, kind: kindOf(e), asset: r0.id, wrap: 0, f: D.cwd, ts: Date.now(), star: 0 };
        D.files[f0.id] = f0; await writeF(f0); it.st = 'Xong'; D.usage = null; redraw(); continue;
      }
      if (OLD[e]) throw { msg: 'Định dạng .' + e + ' cũ không tải về lại được — lưu thành .' + OLD[e] + ' hoặc PDF rồi tải lên' };
      if (!DIRECT[e] && !WRAP[e] && !AUDIO[e]) throw { msg: 'Chưa hỗ trợ đuôi .' + (e || '?') + ' (nhận ảnh, PDF, video mp4/webm, Word, Excel, PowerPoint, âm thanh, txt/csv/md/json, zip, epub)' };
      let wrap = !DIRECT[e], r;
      if (!wrap && file.size > (e === 'svg' ? 2 * MB : LIM)) throw { msg: 'Tệp lớn hơn ' + (e === 'svg' ? '2' : '20') + ' MB' };
      if (wrap && file.size > LIMW) throw { msg: 'Tệp lớn hơn 15 MB (giới hạn với loại tệp này)' };
      it.st = 'Đang tải lên…'; redraw();
      if (!wrap) {
        try { r = await AS.upload(file, { type: DIRECT[e] }); }
        catch (er) { if (er && (er.code === 'invalid_request' || er.code === 'unsupported_type') && file.size <= LIMW) wrap = true; else throw er; }
      }
      if (wrap) { const s = await b64(file); r = await AS.upload(new Blob([s], { type: 'text/plain' }), { type: 'text/plain' }); }
      const f = { id: uid(), name: file.name, size: file.size, ext: e, kind: kindOf(e), asset: r.id, wrap: wrap ? 1 : 0, f: D.cwd, ts: Date.now(), star: 0 };
      D.files[f.id] = f; await writeF(f); it.st = 'Xong'; D.usage = null;
    } catch (er) {
      it.st = 'Lỗi: ' + (er && er.msg ? er.msg : er && er.code === 'too_large' ? 'tệp quá lớn' : er && er.code === 'quota_or_state' ? 'hết dung lượng lưu trữ' : er && er.code === 'rate_limited' ? 'tải lên quá nhanh, thử lại sau' : (er && er.code) || 'không tải lên được'); it.bad = 1;
    }
    redraw();
  }
}
async function fetchBlob(f) {
  if (OFF) { await caps(); const b = await AS.get(f.asset); if (!b) throw new Error('Không tìm thấy tệp'); return f.wrap ? new Blob([unb64(await b.text())], { type: AUDIO[f.ext] || 'application/octet-stream' }) : b; }
  const r = await fetch('/_blob/' + f.asset); if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!f.wrap) return r.blob();
  return new Blob([unb64(await r.text())], { type: AUDIO[f.ext] || 'application/octet-stream' });
}
async function download(f, btn) {
  await caps();
  if (f.kind === 'aud' && !OFF) { toast('File âm thanh chỉ nghe được ngay trên LvgnStu'); return; }
  if (!DL) { toast('Chế độ xem này chưa cho tải tệp về'); return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Đang chuẩn bị…'; }
  try { const data = await fetchBlob(f); await DL.save({ filename: f.name, data }); }
  catch (e) { if (!(e && e.code === 'declined')) toast(e && e.code === 'rejected_extension' ? 'Không tải về được loại tệp này' : 'Chưa tải về được, thử lại sau'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = 'Tải về'; } }
}
let PJ = null;
function pdfjs() { if (!PJ) PJ = import('./pdfjs/pdf.min.js').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.js', location.href).href; return m; }); return PJ; }
async function renderPdf(f, box) {
  box.innerHTML = '<p class="mut">Đang mở PDF…</p>';
  try {
    const [lib, blob] = await Promise.all([pdfjs(), fetchBlob(f)]);
    const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
    box.innerHTML = '<p class="xs mut" style="margin:0 0 8px">' + doc.numPages + ' trang</p>';
    const dpr = Math.min(2, window.devicePixelRatio || 1), maxP = Math.min(doc.numPages, 80);
    for (let i = 1; i <= maxP; i++) {
      if (!box.isConnected) return;
      const page = await doc.getPage(i), vp1 = page.getViewport({ scale: 1 }), sc = Math.min(1.6, (box.clientWidth - 8) / vp1.width), vp = page.getViewport({ scale: sc * dpr });
      const cv = document.createElement('canvas'); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); cv.style.width = Math.floor(vp.width / dpr) + 'px'; box.append(cv);
      await page.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }
    if (doc.numPages > maxP) box.insertAdjacentHTML('beforeend', '<p class="mut">Chỉ hiển thị ' + maxP + ' trang đầu — tải về để xem đủ.</p>');
  } catch (e) { console.warn(e); box.innerHTML = '<p class="mut">Chưa xem trước được PDF này — bấm “Tải về” để mở bằng máy.</p>'; }
}
function preview(f, redraw) {
  const k = KC[f.kind] || KC.oth, url = '/_blob/' + f.asset;
  let objUrl = null;
  const m = modal('<div class="row"><span class="chip" style="color:#fff;background:' + k[1] + '">' + k[0] + '</span><h2 style="margin:0;flex:1;min-width:0;overflow-wrap:anywhere">' + esc(f.name) + '</h2><button class="btn sm gh" data-x>Đóng</button></div><p class="xs mut" style="margin:6px 0 12px">' + size(f.size) + ' · tải lên ' + new Date(f.ts).toLocaleString('vi-VN') + (pathOf(f.f).length ? ' · ' + esc(pathOf(f.f).map(x => x.name).join(' / ')) : '') + '</p><div id="pv" class="pdfv"></div>' +
    '<div class="row" style="margin-top:14px">' + (f.kind !== 'aud' ? '<button class="btn" id="pdl">Tải về</button>' : '') + '<button class="btn gh" id="pst">' + (f.star ? '★ Bỏ gắn sao' : '☆ Gắn sao') + '</button><button class="btn gh" id="prn">Đổi tên</button><button class="btn gh" id="pmv">Chuyển thư mục</button><span class="sp"></span><button class="btn gh dn" id="pdel">Xoá</button></div>', mm => {
    mm.classList.add('wide');
    mm.querySelector('[data-x]').onclick = closeModal;
  });
  const pv = $('#pv', m);
  if (OFF && /^(img|vid|pdf|txt)$/.test(f.kind)) {
    pv.innerHTML = '<p class="mut">Đang mở…</p>';
    fetchBlob(f).then(async b => {
      if (!pv.isConnected) return;
      if (f.kind === 'txt') { const pre = document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;max-height:65vh;overflow:auto;background:var(--sf2);padding:12px;border-radius:10px;font-size:14px'; pre.textContent = await b.text(); pv.replaceChildren(pre); return; }
      objUrl = URL.createObjectURL(f.kind === 'pdf' ? new Blob([b], { type: 'application/pdf' }) : b);
      pv.innerHTML = f.kind === 'img' ? '<img src="' + objUrl + '" alt="' + esc(f.name) + '" style="max-width:100%;max-height:70vh;display:block;margin:0 auto;border-radius:10px">' : f.kind === 'vid' ? '<video controls src="' + objUrl + '" style="width:100%;max-height:70vh;border-radius:10px"></video>' : '<iframe src="' + objUrl + '" title="' + esc(f.name) + '" style="width:100%;height:72vh;border:0;border-radius:10px;background:#fff"></iframe>';
    }).catch(() => { pv.innerHTML = '<p class="mut">Chưa mở được tệp này — bấm “Tải về”.</p>'; });
  }
  else if (f.kind === 'img') pv.innerHTML = '<img src="' + url + '" alt="' + esc(f.name) + '" style="max-width:100%;max-height:70vh;display:block;margin:0 auto;border-radius:10px">';
  else if (f.kind === 'vid') pv.innerHTML = '<video controls src="' + url + '" style="width:100%;max-height:70vh;border-radius:10px"></video>';
  else if (f.kind === 'pdf') renderPdf(f, pv);
  else if (f.kind === 'aud') { pv.innerHTML = '<p class="mut">Đang tải âm thanh…</p>'; fetchBlob(f).then(b => { if (!pv.isConnected) return; objUrl = URL.createObjectURL(b); pv.innerHTML = '<audio controls src="' + objUrl + '" style="width:100%"></audio><p class="xs mut">Nghe được ngay tại đây (không tải về máy được).</p>'; }).catch(() => { pv.innerHTML = '<p class="mut">Chưa phát được tệp này.</p>'; }); }
  else if (f.kind === 'txt' && !f.wrap) { pv.innerHTML = '<p class="mut">Đang mở…</p>'; fetch(url).then(r => r.text()).then(t => { const pre = document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;max-height:65vh;overflow:auto;background:var(--sf2);padding:12px;border-radius:10px;font-size:14px'; pre.textContent = t.slice(0, 300000); pv.replaceChildren(pre); }).catch(() => { pv.innerHTML = '<p class="mut">Chưa mở được tệp.</p>'; }); }
  else pv.innerHTML = '<div class="empty">' + esc(WRAP[f.ext] || 'Tệp') + ' chưa xem trước được trong trang — bấm “Tải về” để mở bằng ' + esc(WRAP[f.ext] || 'ứng dụng trên máy') + '.</div>';
  const stop = new MutationObserver(() => { if (!m.isConnected) { if (objUrl) URL.revokeObjectURL(objUrl); stop.disconnect(); } }); stop.observe(document.getElementById('layer'), { childList: true });
  const dl = $('#pdl', m); if (dl) dl.onclick = () => download(f, dl);
  $('#pst', m).onclick = () => { f.star = f.star ? 0 : 1; writeF(f); closeModal(); redraw(); };
  $('#prn', m).onclick = () => renameFile(f, redraw);
  $('#pmv', m).onclick = () => moveFile(f, redraw);
  $('#pdel', m).onclick = () => confirmBox('Xoá vĩnh viễn “' + f.name + '”?', () => delFiles([f]).then(redraw), 'Xoá');
}
async function delFiles(list) {
  await caps();
  for (const f of list) {
    try { if (AS) await AS.delete(f.asset); } catch (e) { if (!(e && e.code === 'invalid_request')) { toast('Chưa xoá được “' + f.name + '”'); continue; } }
    try { await fcol().doc(f.id).delete(); } catch (e) {}
    delete D.files[f.id];
  }
  D.usage = null;
}
function renameFile(f, redraw) {
  const e = extOf(f.name), base = e ? f.name.slice(0, -(e.length + 1)) : f.name;
  modal('<h2>Đổi tên tệp</h2><div class="row" style="flex-wrap:nowrap"><input id="rn" value="' + esc(base) + '"><span class="mut">.' + esc(e) + '</span></div><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="rok">Lưu</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const ok = () => { const v = $('#rn').value.trim().replace(/[\\/:*?"<>|]/g, ''); if (!v) return; f.name = v + (e ? '.' + e : ''); writeF(f); closeModal(); redraw(); };
    $('#rok').onclick = ok; $('#rn').addEventListener('keydown', ev => { if (ev.key === 'Enter') ok(); });
  });
}
function folderOptions(skip) {
  const out = [['', 'Tài liệu của tôi']];
  const walk = (p, depth) => folders().filter(x => x.p === p && x.id !== skip).sort((a, b) => a.name.localeCompare(b.name, 'vi')).forEach(x => { out.push([x.id, '  '.repeat(depth) + '└ ' + x.name]); walk(x.id, depth + 1); });
  walk('', 1); return out;
}
function moveFile(f, redraw) {
  modal('<h2>Chuyển “' + esc(f.name) + '”</h2><select id="mvf">' + folderOptions().map(([id, n]) => '<option value="' + esc(id) + '"' + (id === f.f ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="mok">Chuyển</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    $('#mok').onclick = () => { f.f = $('#mvf').value; writeF(f); closeModal(); toast('Đã chuyển'); redraw(); };
  });
}
function folderDialog(fo, redraw) {
  modal('<h2>' + (fo ? 'Đổi tên thư mục' : 'Thư mục mới') + '</h2><input id="fn" value="' + esc(fo ? fo.name : '') + '" placeholder="Ví dụ: IELTS – Cambridge 19"><div class="row" style="justify-content:flex-end;margin-top:14px">' + (fo ? '<button class="btn gh dn" id="fdel" style="margin-right:auto">Xoá thư mục</button>' : '') + '<button class="btn gh" data-x>Huỷ</button><button class="btn" id="fok">Lưu</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const ok = () => { const n = $('#fn').value.trim(); if (!n) return; if (fo) fo.name = n; else folders().push({ id: uid(), name: n, p: D.cwd }); save(); closeModal(); redraw(); };
    $('#fok').onclick = ok; $('#fn').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    const fd2 = $('#fdel'); if (fd2) fd2.onclick = () => {
      const ids = [fo.id]; const walk = p => folders().filter(x => x.p === p).forEach(x => { ids.push(x.id); walk(x.id); }); walk(fo.id);
      const inside = Object.values(D.files).filter(f => ids.includes(f.f));
      confirmBox(inside.length ? 'Xoá thư mục “' + fo.name + '” cùng ' + inside.length + ' tệp bên trong? Không khôi phục được.' : 'Xoá thư mục trống “' + fo.name + '”?', async () => {
        await delFiles(inside); S.st.folders = folders().filter(x => !ids.includes(x.id)); if (ids.includes(D.cwd)) D.cwd = fo.p; save(); redraw();
      }, 'Xoá');
    };
  });
}
const thumb = f => f.kind === 'img' && !OFF ? '<img loading="lazy" src="/_blob/' + esc(f.asset) + '" alt="">' : '<span class="badge" style="background:' + (KC[f.kind] || KC.oth)[1] + '">' + (KC[f.kind] || KC.oth)[0] + '</span>';
const FOLD = '<svg width="26" height="26" viewBox="0 0 24 24" fill="var(--acc)" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2h8.4A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg>';

reg('tailieu', v => {
  let dragN = 0;
  const draw = () => {
    if (!D.files) { v.innerHTML = '<p class="mut">Đang mở tài liệu…</p>'; return; }
    const fsAll = Object.values(D.files), q = D.q.trim().toLowerCase();
    let fs = q ? fsAll.filter(f => f.name.toLowerCase().includes(q)) : D.filt !== 'all' ? fsAll : fsAll.filter(f => (f.f || '') === D.cwd);
    if (D.filt === 'star') fs = fs.filter(f => f.star); else if (D.filt !== 'all') fs = fs.filter(f => D.filt === 'office' ? /doc|xls|ppt/.test(f.kind) : f.kind === D.filt);
    if (D.filt === 'all' && !q) fs = fs.filter(f => (f.f || '') === D.cwd);
    const S2 = { new: (a, b) => b.ts - a.ts, old: (a, b) => a.ts - b.ts, name: (a, b) => a.name.localeCompare(b.name, 'vi'), size: (a, b) => b.size - a.size };
    fs.sort(S2[D.sort]);
    const fos = q || D.filt !== 'all' ? [] : folders().filter(x => x.p === D.cwd).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    const path = pathOf(D.cwd), u = D.usage;
    v.innerHTML = '<div class="top"><div><h1>Tài liệu của tôi</h1><p class="sub">' + (OFF && S.fb ? 'Tệp được lưu lên Firebase của bạn và dùng chung giữa các máy. Kéo thả tệp vào trang này để thêm, tối đa 15 MB/tệp.' : OFF ? 'Bản offline: tệp được lưu ngay trong trình duyệt trên máy này (không đồng bộ sang máy khác). Kéo thả tệp vào trang này để thêm, tối đa 300 MB/tệp.' : 'Ảnh, PDF, video, Word – Excel – PowerPoint, file nghe… Kéo thả tệp vào trang này để tải lên. Tối đa 20 MB/tệp (Word, Excel, PowerPoint, âm thanh: 15 MB).') + '</p></div><div class="row"><label class="btn" for="fup" tabindex="0">Tải lên</label><input type="file" id="fup" multiple hidden><button class="btn gh" id="fnew">Thư mục mới</button></div></div>' +
      '<div class="card" style="padding:12px 14px"><div class="row"><nav class="row" aria-label="Đường dẫn" style="gap:4px;font-weight:700"><button class="btn sm gh" data-cd="">Tài liệu của tôi</button>' + path.map(p => '<span class="mut">/</span><button class="btn sm gh" data-cd="' + esc(p.id) + '">' + esc(p.name) + '</button>').join('') + '</nav><span class="sp"></span><input id="fq" placeholder="Tìm theo tên tệp" value="' + esc(D.q) + '" style="max-width:220px"><select id="ff" style="width:auto">' + [['all', 'Tất cả'], ['star', '★ Gắn sao'], ['pdf', 'PDF'], ['office', 'Word/Excel/PowerPoint'], ['img', 'Ảnh'], ['aud', 'Âm thanh'], ['vid', 'Video']].map(o => '<option value="' + o[0] + '"' + (D.filt === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><select id="fs" style="width:auto">' + [['new', 'Mới nhất'], ['old', 'Cũ nhất'], ['name', 'Tên A–Z'], ['size', 'Dung lượng']].map(o => '<option value="' + o[0] + '"' + (D.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><button class="btn sm gh" id="fv">' + (D.view === 'grid' ? 'Dạng danh sách' : 'Dạng lưới') + '</button></div></div>' +
      (D.up.length ? '<div class="card" style="padding:10px 14px"><div class="row"><b>Tải lên</b><span class="sp"></span><button class="btn sm gh" id="fupx">Ẩn</button></div>' + D.up.map(x => '<div class="row sm" style="justify-content:space-between;padding:4px 0;border-top:1px solid var(--line)"><span style="overflow-wrap:anywhere">' + esc(x.name) + '</span><span style="color:' + (x.bad ? 'var(--bad)' : x.st === 'Xong' ? 'var(--ok)' : 'var(--mut)') + ';font-weight:700">' + esc(x.st) + '</span></div>').join('') + '</div>' : '') +
      '<div id="dz" class="dz">' +
      (fos.length ? '<h3 style="margin:16px 0 8px">Thư mục</h3><div class="fgrid">' + fos.map(fo => '<div class="fo" data-fo="' + esc(fo.id) + '" tabindex="0" role="button">' + FOLD + '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(fo.name) + '</span><span class="xs mut">' + countIn(fo.id) + '</span><button class="btn sm gh" data-fe="' + esc(fo.id) + '" aria-label="Sửa thư mục">⋯</button></div>').join('') + '</div>' : '') +
      (fs.length ? '<h3 style="margin:16px 0 8px">' + (q ? 'Kết quả tìm' : 'Tệp') + ' (' + fs.length + ')</h3>' + (D.view === 'grid' ?
        '<div class="fgrid">' + fs.map(f => '<div class="fi" data-f="' + esc(f.id) + '" tabindex="0" role="button" aria-label="' + esc(f.name) + '"><div class="th">' + thumb(f) + '</div>' + (f.star ? '<span class="stt">★</span>' : '') + '<div class="nm" title="' + esc(f.name) + '">' + esc(f.name) + '</div><div class="mt">' + size(f.size) + ' · ' + new Date(f.ts).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) + '</div></div>').join('') + '</div>' :
        '<div class="card" style="padding:0"><table class="stack"><thead><tr><th>Tên</th><th>Loại</th><th>Dung lượng</th><th>Ngày tải lên</th></tr></thead><tbody>' + fs.map(f => '<tr class="frow" data-f="' + esc(f.id) + '" style="cursor:pointer"><td style="overflow-wrap:anywhere">' + (f.star ? '★ ' : '') + '<b>' + esc(f.name) + '</b>' + (q ? '<div class="xs mut">' + esc(['Tài liệu của tôi'].concat(pathOf(f.f).map(x => x.name)).join(' / ')) + '</div>' : '') + '</td><td><span class="chip" style="color:#fff;background:' + (KC[f.kind] || KC.oth)[1] + '">' + (KC[f.kind] || KC.oth)[0] + '</span></td><td style="white-space:nowrap">' + size(f.size) + '</td><td style="white-space:nowrap">' + new Date(f.ts).toLocaleDateString('vi-VN') + '</td></tr>').join('') + '</tbody></table></div>')
        : (fos.length ? '' : '<div class="empty" style="margin-top:16px">' + (q || D.filt !== 'all' ? 'Không có tệp nào khớp.' : 'Thư mục trống. Bấm “Tải lên” hoặc kéo thả tệp vào đây.') + '</div>')) + '</div>' +
      (u ? '<div style="margin-top:20px;max-width:420px"><div class="row xs mut" style="justify-content:space-between"><span>Đã dùng ' + size(u.bytes) + (u.maxBytes ? ' / ' + size(u.maxBytes) : '') + '</span><span>' + u.files + (u.maxFiles ? ' / ' + u.maxFiles : '') + ' tệp</span></div>' + (u.maxBytes ? '<div class="meter"><i style="width:' + Math.min(100, u.bytes / u.maxBytes * 100).toFixed(1) + '%"></i></div>' : '') + '</div>' : '');
    $('#fup').onchange = e => { const fl = [...e.target.files]; e.target.value = ''; uploadAll(fl, draw).then(draw); };
    $('label[for=fup]').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fup').click(); } });
    $('#fnew').onclick = () => folderDialog(null, draw);
    $$('[data-cd]', v).forEach(b => b.onclick = () => { D.cwd = b.dataset.cd; D.q = ''; D.filt = 'all'; draw(); });
    $$('[data-fo]', v).forEach(el => { const go = () => { D.cwd = el.dataset.fo; draw(); }; el.onclick = e => { if (!e.target.closest('[data-fe]')) go(); }; el.onkeydown = e => { if (e.key === 'Enter') go(); }; });
    $$('[data-fe]', v).forEach(b => b.onclick = () => folderDialog(folders().find(x => x.id === b.dataset.fe), draw));
    $$('[data-f]', v).forEach(el => { const op = () => preview(D.files[el.dataset.f], draw); el.onclick = op; el.onkeydown = e => { if (e.key === 'Enter') op(); }; });
    $('#fq').oninput = e => { D.q = e.target.value; clearTimeout(D.qt); D.qt = setTimeout(() => { draw(); const i = $('#fq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    $('#ff').onchange = e => { D.filt = e.target.value; draw(); };
    $('#fs').onchange = e => { D.sort = e.target.value; draw(); };
    $('#fv').onclick = () => { D.view = D.view === 'grid' ? 'list' : 'grid'; try { localStorage.setItem('lv_dview', D.view); } catch (e) {} draw(); };
    const ux = $('#fupx'); if (ux) ux.onclick = () => { D.up = []; draw(); };
    if (!D.usage && AS) AS.list().then(r => { D.usage = r.usage; if (location.hash === '#tailieu') draw(); }).catch(() => {});
  };
  const onDrag = e => { if (![...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files')) return; e.preventDefault(); const dz = $('#dz'); if (dz) dz.classList.add('on'); };
  const onLeave = () => { const dz = $('#dz'); if (dz) dz.classList.remove('on'); };
  const onDrop = e => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); onLeave(); uploadAll([...e.dataTransfer.files], draw).then(draw); };
  const onLv = e => { if (e.target === v || !v.contains(e.relatedTarget)) onLeave(); };
  v.addEventListener('dragover', onDrag); v.addEventListener('dragleave', onLv); v.addEventListener('drop', onDrop);
  const clean = () => { v.removeEventListener('dragover', onDrag); v.removeEventListener('dragleave', onLv); v.removeEventListener('drop', onDrop); };
  if (S.mode === 'init') { v.innerHTML = '<p class="mut">Đang mở sổ…</p>'; return clean; }
  if (S.mode !== 'db' && !OFF) { v.innerHTML = '<div class="top"><div><h1>Tài liệu của tôi</h1></div></div><div class="empty">Trang tài liệu cần mở LvgnStu trong Claude (đã đăng nhập) để lưu tệp lên kho riêng của bạn.</div>'; return clean; }
  draw();
  Promise.all([caps(), loadFiles()]).then(draw).catch(e => { v.innerHTML = '<div class="card"><h2>Chưa mở được tài liệu</h2><p class="mut">' + esc(e && (e.code || e.message)) + '</p></div>'; });
  return clean;
});
window.LVDRIVE = { files: () => Object.values(D.files || {}) };
if (location.hash === '#tailieu') route(true);
})();

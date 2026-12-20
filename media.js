/* LvgnStu — ảnh dùng trong Note và Vocabulary.
   Ảnh được nén lại (WebP/JPEG) rồi lưu vào kho: Firestore (khi đã đăng nhập) hoặc IndexedDB (bản chạy trên máy).
   Trong dữ liệu chỉ lưu mã ảnh (data-img="…"), không lưu cả ảnh, để note và từ vựng vẫn nhẹ. */
(() => {
'use strict';
const { S, uid } = window.LV;
const MEM = new Map(), PEND = new Map();
let IDBP = null;
function idb() {
  if (!IDBP) IDBP = new Promise((res, rej) => { const r = indexedDB.open('lvgnimg', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return IDBP;
}
async function idbDo(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('img', mode), rq = fn(tx.objectStore('img')); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }
const cloud = () => S.mode === 'db' && S.fb && S.fb.assets;
// nén: cạnh dài tối đa `max` px
async function shrink(file, max, q) {
  let src;
  try { src = await createImageBitmap(file); }
  catch (e) { src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
  const tb = t => new Promise(r => c.toBlob(r, t, q));
  let b = await tb('image/webp'); if (!b || b.type !== 'image/webp') b = await tb('image/jpeg');
  return { blob: b, w: c.width, h: c.height };
}
// lưu ảnh → trả về mã ảnh
async function put(file, max = 1400, q = 0.82) {
  if (!file || !/^image\//.test(file.type || '')) throw { msg: 'Chỉ chèn được tệp ảnh' };
  const { blob, w, h } = await shrink(file, max, q);
  let id;
  if (cloud()) { const r = await S.fb.assets.upload(blob); id = r.id; }
  else { id = 'I' + uid(); await idbDo('readwrite', st => st.put(blob, id)); }
  MEM.set(id, URL.createObjectURL(blob));
  return { id, w, h };
}
async function blobOf(id) {
  if (/^I/.test(id)) return idbDo('readonly', st => st.get(id));
  if (cloud()) return S.fb.assets.get(id);
  return null;
}
// mã ảnh → link xem được (blob:…), có bộ nhớ đệm
function url(id) {
  if (!id) return Promise.resolve('');
  if (MEM.has(id)) return Promise.resolve(MEM.get(id));
  if (!PEND.has(id)) PEND.set(id, blobOf(id).then(b => { if (!b) return ''; const u = URL.createObjectURL(b); MEM.set(id, u); return u; }).catch(() => '').finally(() => PEND.delete(id)));
  return PEND.get(id);
}
async function del(id) {
  if (!id) return;
  try { if (/^I/.test(id)) await idbDo('readwrite', st => st.delete(id)); else if (cloud()) await S.fb.assets.delete(id); } catch (e) {}
  const u = MEM.get(id); if (u) { URL.revokeObjectURL(u); MEM.delete(id); }
}
// điền src cho mọi <img data-img> trong khung
function hydrate(root) {
  (root || document).querySelectorAll('img[data-img]').forEach(im => {
    const id = im.getAttribute('data-img'); if (im.dataset.ok === id) return;
    if (MEM.has(id)) { im.src = MEM.get(id); im.dataset.ok = id; return; }
    url(id).then(u => { if (u) { im.src = u; im.dataset.ok = id; } else im.alt = 'Không tải được ảnh'; });
  });
}
// mở hộp chọn ảnh
function pick(multi) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = !!multi; i.style.display = 'none';
    i.onchange = () => { res([...(i.files || [])]); i.remove(); };
    document.body.append(i); i.click();
    setTimeout(() => { window.addEventListener('focus', function f() { window.removeEventListener('focus', f); setTimeout(() => { if (!i.files || !i.files.length) { res([]); i.remove(); } }, 600); }); }, 0);
  });
}
window.LVIMG = { put, url, del, hydrate, pick };
})();

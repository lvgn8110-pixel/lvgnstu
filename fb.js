/* LvgnStu — kết nối Firebase (đăng nhập Google + Firestore) để dùng chung dữ liệu giữa điện thoại và máy tính.
   Chỉ chạy khi config.js đã điền cấu hình Firebase. Không dùng Cloud Storage (gói miễn phí không có):
   tệp trong mục Tài liệu được chia khối lưu thẳng vào Firestore. */
(() => {
'use strict';
const CFG = window.LVCFG || {};
const FBC = CFG.firebase || {};
const on = () => !!(FBC.apiKey && FBC.projectId && !/DIEN_/.test(FBC.apiKey + FBC.projectId));
const V = CFG.firebaseVersion || '13.3.0';
const U = n => 'https://www.gstatic.com/firebasejs/' + V + '/firebase-' + n + '.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Dữ liệu lưu dạng chuỗi JSON trong trường "j" — Firestore không nhận mảng lồng mảng, còn LvgnStu có dùng.
const enc = o => ({ j: JSON.stringify(o), u: Date.now() });
const dec = s => { const d = s.data(); return d && typeof d.j === 'string' ? JSON.parse(d.j) : d; };
function docA(F, fs, path) {
  const r = F.doc(fs, path);
  return {
    get: async () => { const s = await F.getDoc(r); return { exists: s.exists(), data: () => dec(s) }; },
    set: o => F.setDoc(r, enc(o)),
    delete: () => F.deleteDoc(r),
    onSnapshot: (cb, err) => F.onSnapshot(r, s => cb({ exists: s.exists(), data: () => dec(s), metadata: s.metadata }), err),
    collection: n => collA(F, fs, path + '/' + n)
  };
}
function collA(F, fs, path) {
  const c = F.collection(fs, path);
  const wrap = s => ({ size: s.size, docs: s.docs.map(d => ({ id: d.id, data: () => dec(d) })), metadata: s.metadata });
  return {
    doc: id => docA(F, fs, path + '/' + id),
    limit: n => { const q = F.query(c, F.limit(n)); return { get: async () => wrap(await F.getDocs(q)), onSnapshot: (cb, err) => F.onSnapshot(q, s => cb(wrap(s)), err) }; }
  };
}
// Tệp: chia khối 600 KB (base64 ≈ 800 KB, dưới giới hạn 1 MB mỗi document)
const CH = 600 * 1024, MAXF = 15 * 1024 * 1024;
function b64(buf) { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
function unb64(s) { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function assetsA(F, fs, base, filesOf) {
  const ref = id => F.doc(fs, base + '/blobs/' + id);
  const parts = id => { const m = /-(\d+)$/.exec(id); return m ? +m[1] : 0; };
  return {
    max: MAXF,
    upload: async blob => {
      if (blob.size > MAXF) throw { msg: 'Tệp lớn hơn 15 MB (giới hạn khi lưu lên Firebase miễn phí)' };
      const n = Math.max(1, Math.ceil(blob.size / CH)), id = 'F' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '-' + n;
      for (let i = 0; i < n; i++) { const buf = await blob.slice(i * CH, (i + 1) * CH).arrayBuffer(); await F.setDoc(ref(id + '_' + i), { b: b64(buf), i, n, t: blob.type || '' }); }
      return { id };
    },
    get: async id => {
      const n = parts(id); const ss = await Promise.all(Array.from({ length: n }, (_, i) => F.getDoc(ref(id + '_' + i))));
      if (ss.some(s => !s.exists())) return null;
      return new Blob(ss.map(s => unb64(s.data().b)), { type: (ss[0].data() || {}).t || '' });
    },
    delete: async id => { const n = parts(id); await Promise.all(Array.from({ length: n }, (_, i) => F.deleteDoc(ref(id + '_' + i)))); },
    list: async () => { const fs2 = filesOf(); return { usage: { bytes: fs2.reduce((a, f) => a + (f.size || 0), 0), files: fs2.length, maxBytes: 1024 * 1024 * 1024 } }; }
  };
}
// Màn hình đăng nhập Google (hiện trước màn hình mật khẩu, chỉ lần đầu trên mỗi máy)
function signInScreen(A, auth, msg) {
  return new Promise(res => {
    let d = document.getElementById('fbin');
    if (!d) { d = document.createElement('div'); d.id = 'fbin'; d.className = 'lock'; d.style.zIndex = 81; document.body.append(d); }
    d.innerHTML = '<div class="modal gate"><div class="glogo" aria-hidden="true">G</div><h2>Đăng nhập để đồng bộ</h2><p class="mut" style="margin-top:-4px">Dùng tài khoản Google của bạn để LvgnStu lưu và dùng chung dữ liệu giữa điện thoại và máy tính.</p><p class="sm" id="fbmsg" role="alert" style="color:var(--bad);font-weight:700;min-height:20px">' + esc(msg || '') + '</p><button class="btn" id="fbgo" style="width:100%">Đăng nhập bằng Google</button></div>';
    d.querySelector('#fbgo').onclick = async () => {
      const b = d.querySelector('#fbgo'), m = d.querySelector('#fbmsg'); b.disabled = true; b.textContent = 'Đang mở cửa sổ đăng nhập…'; m.textContent = '';
      try { const r = await A.signInWithPopup(auth, new A.GoogleAuthProvider()); res(r.user); }
      catch (e) { b.disabled = false; b.textContent = 'Đăng nhập bằng Google'; m.textContent = e && e.code === 'auth/popup-blocked' ? 'Trình duyệt chặn cửa sổ đăng nhập — cho phép popup rồi bấm lại.' : e && e.code === 'auth/unauthorized-domain' ? 'Tên miền trang này chưa được thêm vào Firebase (Authentication → Settings → Authorized domains).' : e && e.code === 'auth/popup-closed-by-user' ? 'Bạn đã đóng cửa sổ đăng nhập.' : 'Chưa đăng nhập được (' + ((e && e.code) || 'lỗi') + ').'; }
    };
  });
}
let ctx = null;
async function start() {
  if (ctx) return ctx;
  const [App, A, F] = await Promise.all([import(U('app')), import(U('auth')), import(U('firestore'))]);
  const app = App.initializeApp(FBC);
  const auth = A.getAuth(app);
  try { await A.setPersistence(auth, A.browserLocalPersistence); } catch (e) {}
  let fs;
  try { fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch (e) { fs = F.getFirestore(app); }
  let user = await new Promise(r => { const off = A.onAuthStateChanged(auth, u => { off(); r(u); }); });
  const allow = /DIEN_/.test(CFG.allowEmail || '') ? '' : String(CFG.allowEmail || '').trim().toLowerCase();
  for (;;) {
    if (!user) user = await signInScreen(A, auth);
    if (allow && String(user.email || '').toLowerCase() !== allow) { await A.signOut(auth); user = await signInScreen(A, auth, 'Tài khoản ' + user.email + ' không được phép dùng LvgnStu này.'); continue; }
    break;
  }
  const el = document.getElementById('fbin'); if (el) el.remove();
  const base = 'data/users/' + user.uid + '/main';
  ctx = {
    db: { doc: p => docA(F, fs, p) },
    user: { id: async () => user.uid },
    email: user.email,
    assets: null,
    signOut: async () => { await A.signOut(auth); location.reload(); },
    // xác minh lại bằng Google (dùng khi quên mật khẩu màn hình khoá)
    reauth: async () => { const r = await A.signInWithPopup(auth, new A.GoogleAuthProvider()); const u = r.user; return !!u && u.uid === user.uid && (!allow || String(u.email || '').toLowerCase() === allow); }
  };
  ctx.assets = assetsA(F, fs, base, () => (window.LVDRIVE && window.LVDRIVE.files()) || []);
  return ctx;
}
window.LVFB = { on, start, get ctx() { return ctx; } };
})();

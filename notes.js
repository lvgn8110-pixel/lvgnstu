/* LvgnStu — Note: sổ ghi chép kiểu Google Docs (thư mục, tiêu đề, font, định dạng, xuất Word) */
(() => {
'use strict';
const { reg, regPre, route, esc, $, $$, S, save, toast, modal, closeModal, confirmBox, fd, fdt, uid, clone, norm } = window.LV;
const FONTS = ['Nunito', 'Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Courier New'];
const SIZES = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48];
// bảng màu kiểu Google Docs: hàng xám + hàng màu tươi + 3 hàng nhạt dần / đậm dần
const COLORS = ['#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
  '#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd',
  '#cc4125', '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0',
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79',
  '#5b0f00', '#660000', '#783f04', '#7f6000', '#274e13', '#0c343d', '#1c4587', '#073763', '#20124d', '#4c1130'];
const HILITE = ['', '#fff2a8', '#ffe599', '#fce5cd', '#f9cb9c', '#f4cccc', '#ea9999', '#ffd6e7', '#ead1dc', '#d9d2e9', '#e6dcff', '#cfe2f3', '#c9daf8', '#cfe3ff', '#d0e0e3', '#c9f2d4', '#d9ead3', '#b6d7a8', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ffe0c2', '#e5e5e5'];
const RECENT = { foreColor: [], hiliteColor: [] };
try { Object.assign(RECENT, JSON.parse(localStorage.getItem('lv_ncol')) || {}); } catch (e) {}
const NS = { list: null, mode: null, f: 'all', q: '', sort: 'u' };
const nref = () => S.mode === 'db' && S.mref ? S.mref.collection('notes') : null;
const nfold = () => Array.isArray(S.st.nfold) ? S.st.nfold : (S.st.nfold = []);
const LSK = 'lv_notes';
async function loadNotes() {
  if (NS.list && NS.mode === S.mode) return NS.list;
  NS.mode = S.mode;
  if (nref()) { const q = await nref().limit(500).get(); NS.list = q.docs.map(d => d.data()).filter(x => x && x.id).map(x => clone(x)); }
  else { try { NS.list = JSON.parse(localStorage.getItem(LSK)) || []; } catch (e) { NS.list = []; } }
  return NS.list;
}
const pend = {};
function persist(n) {
  n.u = Date.now();
  if (nref()) { const snap = clone(n); pend[n.id] = (pend[n.id] || Promise.resolve()).then(() => nref().doc(n.id).set(snap)).catch(e => toast('Chưa lưu được note' + (e && e.code === 'quota_exceeded' ? ' — kho đã đầy' : ''))); return pend[n.id]; }
  try { localStorage.setItem(LSK, JSON.stringify(NS.list)); } catch (e) { toast('Bộ nhớ trình duyệt đã đầy'); }
  return Promise.resolve();
}
function removeNote(n) { NS.list = NS.list.filter(x => x.id !== n.id); if (nref()) nref().doc(n.id).delete().catch(() => toast('Chưa xoá được trên kho')); else try { localStorage.setItem(LSK, JSON.stringify(NS.list)); } catch (e) {} }
// ---------- làm sạch HTML (dán vào / mở note)
const OKT = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'INS', 'SPAN', 'FONT', 'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'A', 'HR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'SUB', 'SUP', 'MARK']);
const DROP = /^(SCRIPT|STYLE|IFRAME|FRAME|OBJECT|EMBED|META|LINK|TITLE|SVG|MATH|PICTURE|SOURCE|VIDEO|AUDIO|CANVAS|FORM|INPUT|BUTTON|TEXTAREA|SELECT|NOSCRIPT|TEMPLATE|BASE|HEAD)$/;
const OKS = ['font-family', 'font-size', 'color', 'background-color', 'text-align', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'margin-left', 'padding-left', 'vertical-align'];
function clean(html) {
  const doc = new DOMParser().parseFromString('<!doctype html><body>' + String(html || '') + '</body>', 'text/html');
  const walk = el => {
    for (const c of [...el.childNodes]) {
      if (c.nodeType === 8) { c.remove(); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.tagName;
      if (DROP.test(t)) { c.remove(); continue; }
      if (t === 'IMG') {
        // chỉ giữ ảnh đã lưu trong kho LvgnStu (data-img), bỏ ảnh dán từ web
        const id = c.getAttribute('data-img') || '', w = c.style.width, al = c.getAttribute('data-al');
        if (!/^[\w-]{3,80}$/.test(id)) { c.remove(); continue; }
        [...c.attributes].forEach(a => c.removeAttribute(a.name));
        c.setAttribute('data-img', id); if (/^\d{1,3}%$/.test(w)) c.style.width = w; if (/^(l|c|r)$/.test(al || '')) c.setAttribute('data-al', al);
        continue;
      }
      if (!OKT.has(t)) { walk(c); c.replaceWith(...c.childNodes); continue; }
      const keep = {};
      if (t === 'A') { const h = c.getAttribute('href') || ''; if (/^https?:\/\//i.test(h)) keep.href = h; }
      if (t === 'FONT') ['face', 'color', 'size'].forEach(a => { const x = c.getAttribute(a); if (x && /^[\w #,.'"-]+$/.test(x)) keep[a] = x; });
      if (t === 'LI' && c.hasAttribute('data-checked')) keep['data-checked'] = c.getAttribute('data-checked') === 'true' ? 'true' : 'false';
      if (t === 'UL' && c.classList.contains('chk')) keep.class = 'chk';
      if (t === 'TD' || t === 'TH') ['colspan', 'rowspan'].forEach(a => { const x = +c.getAttribute(a); if (x > 1 && x < 50) keep[a] = String(x); });
      const css = OKS.map(k => { const x = c.style.getPropertyValue(k); return x && !/url\(|expression|javascript/i.test(x) ? k + ':' + x : ''; }).filter(Boolean).join(';');
      [...c.attributes].forEach(a => c.removeAttribute(a.name));
      for (const k in keep) c.setAttribute(k, keep[k]);
      if (css) c.setAttribute('style', css);
      if (t === 'A' && keep.href) { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
      walk(c);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
const outHTML = ed => { const d = ed.cloneNode(true); d.querySelectorAll('img').forEach(i => { i.removeAttribute('src'); i.removeAttribute('data-ok'); i.classList.remove('isel'); if (!i.getAttribute('class')) i.removeAttribute('class'); }); return d.innerHTML; };
const textOf = html => { const d = document.createElement('div'); d.innerHTML = clean(html); d.querySelectorAll('br').forEach(b => b.replaceWith('\n')); d.querySelectorAll('p,div,li,h1,h2,h3,h4,tr,blockquote,pre').forEach(b => b.append('\n')); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); };
const words = s => (s.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).length;
const fname = t => (String(t || 'Note').replace(/[\\/:*?"<>|#%&{}$!'@`=+^~\[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Note');
let DL;
async function downloads() { if (DL === undefined) { try { DL = window.claude && window.claude.use ? await window.claude.use('downloads') : window.LV.dlShim; } catch (e) { DL = null; } } return DL; }
async function exportDocx(n, html) {
  const dl = await downloads(); if (!dl) { toast('Tải file chỉ dùng được khi mở LvgnStu trong Claude'); return; }
  const X = window.LVDOCX, font = n.font === 'Nunito' || !n.font ? 'Arial' : n.font;
  const D = X.newDoc({ font, size: n.fs || 12, title: n.t || 'Note' });
  if (n.t) D.p(X.run(n.t), { style: 'Title' });
  const box = document.createElement('div'); box.innerHTML = clean(html);
  if (box.querySelector('img') && window.LVIMG) { toast('Đang đưa ảnh vào file Word…'); await X.prepImages(box, window.LVIMG.url); }
  X.html2docx(box, D);
  try { await dl.save({ filename: fname(n.t) + '.docx', data: new Blob([D.build()]) }); toast('Đã tải file Word'); }
  catch (e) { if (e && e.code === 'declined') return; toast(e && e.code === 'host_unavailable' ? 'Ứng dụng này chưa lưu file được — mở LvgnStu trên trình duyệt máy tính' : 'Chưa tải được file'); }
}
// ---------- danh sách note
function fDialog(f, after) {
  modal('<h2>' + (f ? 'Thư mục “' + esc(f.n) + '”' : 'Thư mục mới') + '</h2><label class="fld"><span class="f">Tên thư mục</span><input id="nfn" maxlength="40" value="' + esc(f ? f.n : '') + '" placeholder="Ví dụ: Toán, Ghi chép IELTS, Ý tưởng"></label>' + (f ? '<p class="sm mut">Xoá thư mục không xoá note — note bên trong chuyển về “Chưa xếp thư mục”.</p>' : '') + '<div class="row" style="margin-top:14px">' + (f ? '<button class="btn gh dn" id="nfdel">Xoá thư mục</button>' : '') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="nfok">' + (f ? 'Lưu' : 'Tạo') + '</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const ok = () => { const nm = $('#nfn').value.trim(); if (!nm) { toast('Đặt tên thư mục'); return; } if (nfold().some(x => x !== f && norm(x.n) === norm(nm))) { toast('Đã có thư mục này'); return; } if (f) f.n = nm; else { f = { id: uid(), n: nm }; nfold().push(f); } save(); closeModal(); after(f.id); };
    $('#nfok').onclick = ok; $('#nfn').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    const d = $('#nfdel'); if (d) d.onclick = () => confirmBox('Xoá thư mục “' + f.n + '”? Note bên trong vẫn được giữ.', () => { (NS.list || []).forEach(n => { if (n.f === f.id) { n.f = ''; persist(n); } }); S.st.nfold = nfold().filter(x => x !== f); if (NS.f === f.id) NS.f = 'all'; save(); after(null); }, 'Xoá');
  });
}
function newNote(f) {
  const n = { id: uid(), t: '', f: f || '', font: 'Nunito', fs: 12, html: '<p><br></p>', c: Date.now(), u: Date.now(), star: false };
  NS.list.unshift(n); persist(n); return n;
}
reg('note', v => {
  v.innerHTML = '<p class="mut">Đang mở Note…</p>';
  let alive = true;
  loadNotes().then(() => { if (alive) draw(); }).catch(() => { v.innerHTML = '<div class="card"><h2>Chưa mở được Note</h2><p class="mut">Kiểm tra kết nối rồi tải lại trang.</p></div>'; });
  const draw = () => {
    const L = NS.list, fo = nfold(), fn = id => (fo.find(x => x.id === id) || {}).n || '';
    if (NS.f !== 'all' && NS.f !== '_' && NS.f !== 'star' && !fo.some(x => x.id === NS.f)) NS.f = 'all';
    const q = norm(NS.q);
    let R = L.filter(n => (NS.f === 'all' || (NS.f === 'star' ? n.star : NS.f === '_' ? !fn(n.f) : n.f === NS.f)) && (!q || norm(n.t + ' ' + textOf(n.html)).includes(q)));
    R.sort(NS.sort === 't' ? (a, b) => (a.t || '').localeCompare(b.t || '', 'vi') : NS.sort === 'c' ? (a, b) => b.c - a.c : (a, b) => b.u - a.u);
    const none = L.filter(n => !fn(n.f)).length, cur = NS.f !== 'all' && NS.f !== '_' && NS.f !== 'star' ? NS.f : '';
    v.innerHTML = '<div class="top"><div><h1>Note</h1><p class="sub">Vở ghi chép của bạn — ' + L.length + ' note. Mỗi note có tiêu đề, thư mục, font chữ và định dạng như Google Docs; tải về được file Word.</p></div><div class="row"><button class="btn" id="nnew">+ Note mới</button></div></div>' +
      '<div class="mchips" aria-label="Thư mục"><button class="mc' + (NS.f === 'all' ? ' on' : '') + '" data-nf="all">Tất cả · ' + L.length + '</button><button class="mc' + (NS.f === 'star' ? ' on' : '') + '" data-nf="star">★ Gắn sao · ' + L.filter(n => n.star).length + '</button>' + fo.map(f => '<button class="mc' + (NS.f === f.id ? ' on' : '') + '" data-nf="' + esc(f.id) + '">📁 ' + esc(f.n) + ' · ' + L.filter(n => n.f === f.id).length + (NS.f === f.id ? ' ▾' : '') + '</button>').join('') + (fo.length && none ? '<button class="mc' + (NS.f === '_' ? ' on' : '') + '" data-nf="_">Chưa xếp thư mục · ' + none + '</button>' : '') + '<button class="mc" id="nfadd" style="color:var(--acc);border-style:dashed">+ Thư mục</button></div>' +
      '<div class="row" style="margin-bottom:12px"><input id="nq" placeholder="Tìm trong tiêu đề và nội dung" value="' + esc(NS.q) + '" style="max-width:320px;min-height:40px;padding:6px 12px"><span class="sp"></span><select id="nsort" style="width:auto;min-height:40px;padding:6px 10px" aria-label="Sắp xếp">' + [['u', 'Sửa gần nhất'], ['c', 'Tạo gần nhất'], ['t', 'Theo tên']].map(o => '<option value="' + o[0] + '"' + (NS.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
      (R.length ? '<div class="ngrid">' + R.map(n => { const tx = textOf(n.html); return '<a class="ncard" href="#note-' + esc(n.id) + '"><div class="nprev" style="font-family:' + esc(n.font || 'Nunito') + ',sans-serif">' + esc(tx.slice(0, 260)) + '</div><div class="nmeta"><b>' + esc(n.t || 'Chưa đặt tiêu đề') + '</b><div class="xs mut">' + (fn(n.f) ? '📁 ' + esc(fn(n.f)) + ' · ' : '') + 'Sửa ' + fdt(n.u) + '</div></div><button class="nstar' + (n.star ? ' on' : '') + '" data-star="' + esc(n.id) + '" aria-label="' + (n.star ? 'Bỏ gắn sao' : 'Gắn sao') + '" aria-pressed="' + !!n.star + '">★</button></a>'; }).join('') + '</div>' : '<div class="empty">' + (L.length ? 'Không có note nào ở đây.' : 'Chưa có note nào. Bấm “+ Note mới” để bắt đầu.') + '</div>');
    $('#nnew').onclick = () => { const n = newNote(cur); location.hash = 'note-' + n.id; };
    $$('[data-nf]', v).forEach(b => b.onclick = () => { const id = b.dataset.nf; if (id !== 'all' && id !== '_' && id !== 'star' && NS.f === id) { fDialog(nfold().find(f => f.id === id), () => draw()); return; } NS.f = id; draw(); });
    $('#nfadd').onclick = () => fDialog(null, id => { if (id) NS.f = id; draw(); });
    $('#nq').oninput = e => { NS.q = e.target.value; clearTimeout(NS.qt); NS.qt = setTimeout(() => { draw(); const i = $('#nq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    $('#nsort').onchange = e => { NS.sort = e.target.value; draw(); };
    $$('[data-star]', v).forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); const n = NS.list.find(x => x.id === b.dataset.star); if (n) { n.star = !n.star; const u = n.u; persist(n); n.u = u; draw(); } });
  };
  return () => { alive = false; };
});
// ---------- trình soạn thảo
function pop(btn, html, mount) {
  $$('.npop').forEach(x => x.remove());
  const p = document.createElement('div'); p.className = 'npop'; p.innerHTML = html; document.body.append(p);
  const r = btn.getBoundingClientRect(); p.style.top = (r.bottom + window.scrollY + 6) + 'px'; p.style.left = Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - p.offsetWidth - 10) + 'px';
  const off = e => { if (!p.contains(e.target) && e.target !== btn) { p.remove(); document.removeEventListener('mousedown', off, true); } };
  setTimeout(() => document.addEventListener('mousedown', off, true), 0);
  mount(p, () => { p.remove(); document.removeEventListener('mousedown', off, true); });
}
regPre('note-', (v, id) => {
  v.innerHTML = '<p class="mut">Đang mở note…</p>';
  let alive = true, cleanup = () => {};
  loadNotes().then(() => { if (!alive) return; const n = NS.list.find(x => x.id === id); if (!n) { v.innerHTML = '<div class="card"><h2>Không tìm thấy note này</h2><a class="btn" href="#note">Về danh sách</a></div>'; return; } cleanup = editor(v, n); });
  return () => { alive = false; cleanup(); };
});
function editor(v, n) {
  const fo = nfold();
  v.innerHTML = '<div class="nedtop"><a class="btn sm gh" href="#note">← Tất cả note</a><input id="nt" class="ntitle" maxlength="200" placeholder="Tiêu đề note" value="' + esc(n.t) + '" aria-label="Tiêu đề"><button class="nstar big' + (n.star ? ' on' : '') + '" id="nst" aria-label="Gắn sao" aria-pressed="' + !!n.star + '">★</button></div>' +
    '<div class="row nedmeta"><label class="xs mut" style="display:flex;gap:6px;align-items:center">📁<select id="nfo" aria-label="Thư mục" style="width:auto;min-height:32px;padding:3px 8px;font-size:14px"><option value="">Chưa xếp thư mục</option>' + fo.map(f => '<option value="' + esc(f.id) + '"' + (n.f === f.id ? ' selected' : '') + '>' + esc(f.n) + '</option>').join('') + '<option value="__new">+ Thư mục mới…</option></select></label><span class="xs mut" id="nsave">Đã lưu</span><span class="xs mut" id="nwc"></span><span class="sp"></span><button class="btn sm gh" id="ncopy">Copy chữ</button><button class="btn sm ac" id="nword">Tải Word (.docx)</button><button class="btn sm gh" id="nmore" aria-label="Thêm">⋯</button></div>' +
    '<div class="ntool" role="toolbar" aria-label="Định dạng">' +
      '<button data-c="undo" title="Hoàn tác (Ctrl+Z)">↶</button><button data-c="redo" title="Làm lại (Ctrl+Y)">↷</button><i></i>' +
      '<select id="nblk" title="Kiểu đoạn" aria-label="Kiểu đoạn"><option value="p">Văn bản thường</option><option value="h1">Tiêu đề 1</option><option value="h2">Tiêu đề 2</option><option value="h3">Tiêu đề 3</option><option value="blockquote">Trích dẫn</option><option value="pre">Code</option></select>' +
      '<select id="nfont" title="Font chữ (không chọn chữ: đổi font cả note)" aria-label="Font chữ">' + FONTS.map(f => '<option value="' + f + '" style="font-family:' + f + '">' + f + '</option>').join('') + '</select>' +
      '<select id="nsize" title="Cỡ chữ (không chọn chữ: đổi cỡ cả note)" aria-label="Cỡ chữ">' + SIZES.map(z => '<option value="' + z + '">' + z + '</option>').join('') + '</select><i></i>' +
      '<button data-c="bold" title="Đậm (Ctrl+B)"><b>B</b></button><button data-c="italic" title="Nghiêng (Ctrl+I)"><i style="font-family:Georgia,serif">I</i></button><button data-c="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button><button data-c="strikeThrough" title="Gạch ngang"><s>S</s></button>' +
      '<button id="ncol" title="Màu chữ"><span style="border-bottom:3px solid var(--bad);font-weight:800">A</span></button><button id="nhl" title="Tô nền chữ"><span style="background:#fff2a8;color:#271e2c;padding:0 3px;border-radius:3px;font-weight:800">A</span></button><i></i>' +
      '<button data-c="justifyLeft" title="Căn trái">⟸</button><button data-c="justifyCenter" title="Căn giữa">≡</button><button data-c="justifyRight" title="Căn phải">⟹</button><button data-c="justifyFull" title="Căn đều">☰</button><i></i>' +
      '<button data-c="insertUnorderedList" title="Danh sách chấm">• ≡</button><button data-c="insertOrderedList" title="Danh sách số">1.≡</button><button id="nchk" title="Danh sách việc (tick)">☑</button><button data-c="outdent" title="Giảm thụt lề">⇤</button><button data-c="indent" title="Tăng thụt lề">⇥</button><i></i>' +
      '<button id="nlink" title="Chèn liên kết (Ctrl+K)">🔗</button><button id="nimg" title="Chèn ảnh (hoặc dán / kéo thả ảnh vào note)">🖼</button><button id="ntab" title="Chèn bảng">▦</button><button data-c="insertHorizontalRule" title="Đường kẻ ngang">―</button><button data-c="subscript" title="Chỉ số dưới">x₂</button><button data-c="superscript" title="Chỉ số trên">x²</button><button data-c="removeFormat" title="Xoá định dạng">⌫ᴬ</button>' +
    '</div>' +
    '<div class="npaper"><div id="ned" class="ned" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Nội dung note"></div></div>' +
    '<p class="xs mut" style="text-align:center;margin-top:10px">Gõ “- ” hoặc “1. ” ở đầu dòng để tạo danh sách, “# ” để tạo tiêu đề, “[] ” để tạo việc cần tick. Bấm vào liên kết để mở / sửa. Dán (Ctrl + V) hoặc kéo thả ảnh vào để chèn ảnh. Tự lưu khi bạn gõ.</p>';
  const ed = $('#ned');
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}
  ed.innerHTML = clean(n.html) || '<p><br></p>';
  window.LVIMG.hydrate(ed);
  const applyBase = () => { ed.style.fontFamily = "'" + (n.font || 'Nunito') + "', system-ui, sans-serif"; ed.style.fontSize = (n.fs || 12) + 'pt'; };
  applyBase();
  // lưu
  let st = null; const mark = s => { const el = $('#nsave'); if (el) el.textContent = s; };
  const wc = () => { const el = $('#nwc'); if (el) { const t = ed.innerText || ''; el.textContent = words(t) + ' từ · ' + t.replace(/\s/g, '').length + ' ký tự'; } };
  const doSave = () => { clearTimeout(st); st = null; n.html = outHTML(ed); if (n.html.length > 900000) toast('Note rất dài — nên tách thành nhiều note để lưu chắc chắn'); mark('Đang lưu…'); persist(n).then(() => mark('Đã lưu lúc ' + new Date(n.u).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }))); };
  const later = () => { mark('Chưa lưu…'); clearTimeout(st); st = setTimeout(doSave, 700); };
  wc();
  // lệnh
  const focusEd = () => { if (document.activeElement !== ed) ed.focus(); };
  let saved = null;
  const keepSel = () => { const s = window.getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange(); };
  const restoreSel = () => { if (!saved) return; ed.focus(); const s = window.getSelection(); s.removeAllRanges(); s.addRange(saved); };
  const exec = (c, val) => { restoreSel(); focusEd(); try { document.execCommand('styleWithCSS', false, c === 'hiliteColor' || c === 'foreColor' || c === 'fontName' || c === 'fontSize'); } catch (e) {} document.execCommand(c, false, val); keepSel(); later(); refresh(); };
  const hasSel = () => { const s = window.getSelection(); return s.rangeCount && !s.isCollapsed && ed.contains(s.anchorNode); };
  const blockOf = node => { while (node && node !== ed) { if (node.nodeType === 1 && /^(P|DIV|H1|H2|H3|H4|LI|BLOCKQUOTE|PRE)$/.test(node.tagName)) return node; node = node.parentNode; } return null; };
  const refresh = () => {
    const s = window.getSelection(); if (!s.rangeCount || !ed.contains(s.anchorNode)) return;
    $$('[data-c]', v).forEach(b => { let on = false; try { on = ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList', 'justifyCenter', 'justifyRight', 'justifyFull', 'subscript', 'superscript'].includes(b.dataset.c) && document.queryCommandState(b.dataset.c); } catch (e) {} b.classList.toggle('on', on); });
    const el = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement, cs = getComputedStyle(el);
    const fam = (cs.fontFamily.split(',')[0] || '').replace(/['"]/g, '').trim(), f = FONTS.find(x => x.toLowerCase() === fam.toLowerCase()); $('#nfont').value = f || n.font || 'Nunito';
    const pt = Math.round(parseFloat(cs.fontSize) * .75); $('#nsize').value = SIZES.includes(pt) ? pt : (SIZES.find(z => z >= pt) || 12);
    const b = blockOf(s.anchorNode); $('#nblk').value = b && /^(H1|H2|H3|BLOCKQUOTE|PRE)$/.test(b.tagName) ? b.tagName.toLowerCase() : 'p';
  };
  // các nút
  $$('.ntool button, .ntool select', v).forEach(b => b.addEventListener('mousedown', e => { if (b.tagName === 'BUTTON') e.preventDefault(); keepSel(); }));
  $$('[data-c]', v).forEach(b => b.onclick = () => exec(b.dataset.c));
  $('#nblk').onchange = e => { exec('formatBlock', '<' + e.target.value + '>'); };
  const sizeFix = pt => { ed.querySelectorAll('font[size="7"]').forEach(f => { const sp = document.createElement('span'); sp.style.fontSize = pt + 'pt'; sp.append(...f.childNodes); f.replaceWith(sp); }); ed.querySelectorAll('span').forEach(sp => { if (sp.style.fontSize === 'xxx-large' || sp.style.fontSize === '-webkit-xxx-large') sp.style.fontSize = pt + 'pt'; }); };
  $('#nfont').onchange = e => { const f = e.target.value; if (saved && !saved.collapsed) exec('fontName', f); else { n.font = f; applyBase(); later(); toast('Đã đổi font cả note sang ' + f); } };
  $('#nsize').onchange = e => { const pt = +e.target.value; if (saved && !saved.collapsed) { exec('fontSize', '7'); sizeFix(pt); later(); } else { n.fs = pt; applyBase(); later(); toast('Đã đổi cỡ chữ cả note thành ' + pt); } };
  const swatch = (list, cmd, label) => btn => {
    const rec = (RECENT[cmd] || []).slice(0, 10);
    const sw = (c, i) => '<button data-sw="' + c + '" style="background:' + (c || 'transparent') + '" title="' + (c || 'Không màu') + '" aria-label="' + (c || 'Không màu') + '">' + (c ? '' : '⨯') + '</button>';
    pop(btn, '<div class="xs mut" style="margin-bottom:6px;font-weight:700">' + label + '</div>' +
      (cmd === 'foreColor' ? '<button class="pi" data-sw="" style="padding:4px 8px;margin-bottom:6px;min-width:0">↺ Màu mặc định</button>' : '') +
      '<div class="sw' + (list.length > 30 ? ' big' : '') + '">' + list.map(sw).join('') + '</div>' +
      (rec.length ? '<div class="xs mut" style="margin:8px 0 4px;font-weight:700">Dùng gần đây</div><div class="sw big">' + rec.map(sw).join('') + '</div>' : '') +
      '<label class="row xs" style="margin-top:10px;gap:8px;font-weight:700"><input type="color" id="swc" value="' + (rec[0] || (cmd === 'foreColor' ? '#7a5fb6' : '#fff2a8')) + '" style="width:40px;height:32px;min-height:0;padding:2px;border-radius:8px"> Chọn màu khác…<button class="btn sm" id="swok" style="min-height:30px;margin-left:auto">Dùng</button></label>',
      (p, close) => {
        const use = c => { close(); if (c) { RECENT[cmd] = [c].concat((RECENT[cmd] || []).filter(x => x !== c)).slice(0, 10); try { localStorage.setItem('lv_ncol', JSON.stringify(RECENT)); } catch (e) {} } exec(cmd, c || (cmd === 'hiliteColor' ? 'transparent' : '#1d1a20')); };
        $$('[data-sw]', p).forEach(b => b.onclick = () => use(b.dataset.sw));
        $('#swok', p).onclick = () => use($('#swc', p).value);
      });
  };
  $('#ncol').onclick = e => swatch(COLORS, 'foreColor', 'Màu chữ')(e.currentTarget);
  $('#nhl').onclick = e => swatch(HILITE, 'hiliteColor', 'Tô nền (highlight)')(e.currentTarget);
  const makeChk = () => {
    restoreSel(); focusEd(); const s = window.getSelection(); let b = blockOf(s.anchorNode);
    if (!b) { document.execCommand('formatBlock', false, '<p>'); b = blockOf(window.getSelection().anchorNode); if (!b) return; }
    const ul0 = b.tagName === 'LI' ? b.parentElement : null;
    if (ul0 && ul0.classList.contains('chk')) { document.execCommand(ul0.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); later(); return; }
    if (ul0 && ul0.tagName === 'UL') { ul0.classList.add('chk'); [...ul0.children].forEach(li => { if (li.tagName === 'LI' && !li.hasAttribute('data-checked')) li.setAttribute('data-checked', 'false'); }); later(); return; }
    const ul = document.createElement('ul'); ul.className = 'chk'; const li = document.createElement('li'); li.setAttribute('data-checked', 'false');
    li.append(...b.childNodes); if (!li.textContent && !li.querySelector('br')) li.append(document.createElement('br')); ul.append(li);
    if (/^(P|DIV|H1|H2|H3|H4|BLOCKQUOTE|PRE)$/.test(b.tagName)) b.replaceWith(ul); else { b.textContent = ''; b.append(ul); }
    const r = document.createRange(); r.selectNodeContents(li); r.collapse(false); s.removeAllRanges(); s.addRange(r); saved = r.cloneRange();
    later();
  };
  $('#nchk').onclick = makeChk;
  const linkDlg = () => {
    keepSel(); const s = window.getSelection(), txt = s.rangeCount ? s.toString() : '';
    modal('<h2>Chèn liên kết</h2><label class="fld"><span class="f">Link (https://…)</span><input id="lku" type="url" placeholder="https://"></label>' + (txt ? '' : '<label class="fld" style="margin-top:12px"><span class="f">Chữ hiển thị</span><input id="lkt"></label>') + '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="lkok">Chèn</button></div>', m => {
      m.querySelector('[data-x]').onclick = closeModal;
      const ok = () => { let u = $('#lku').value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; if (!/^https?:\/\/[^\s]+\.[^\s]+/.test(u)) { toast('Link chưa đúng'); return; } const t = $('#lkt') ? $('#lkt').value.trim() || u : ''; closeModal(); if (t) exec('insertHTML', '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t) + '</a>&nbsp;'); else exec('createLink', u); ed.querySelectorAll('a[href]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; }); };
      $('#lkok').onclick = ok; $('#lku').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    });
  };
  $('#nlink').onclick = linkDlg;
  // mở link: dùng thẻ <a> tạm để không bị trình duyệt chặn như window.open
  const openLink = u => { if (!/^https?:\/\//i.test(u || '')) { toast('Link không hợp lệ'); return; } const t = document.createElement('a'); t.href = u; t.target = '_blank'; t.rel = 'noopener noreferrer'; document.body.append(t); t.click(); t.remove(); };
  const linkPop = a => {
    const u = a.getAttribute('href') || '';
    pop(a, '<div class="lkpop"><a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" class="lk" id="lpo">' + esc(u.length > 46 ? u.slice(0, 44) + '…' : u) + '</a><span class="sp"></span><button class="btn sm" id="lpgo">Mở ↗</button><button class="btn sm gh" id="lped">Sửa</button><button class="btn sm gh" id="lpcp" title="Copy link">⧉</button><button class="btn sm gh dn" id="lprm" title="Bỏ liên kết">⨯</button></div>', (p, close) => {
      $('#lpo', p).onclick = e => { e.preventDefault(); close(); openLink(u); };
      $('#lpgo', p).onclick = () => { close(); openLink(u); };
      $('#lpcp', p).onclick = async () => { close(); try { await navigator.clipboard.writeText(u); toast('Đã copy link'); } catch (e) { toast('Không copy được'); } };
      $('#lprm', p).onclick = () => { close(); a.replaceWith(...a.childNodes); later(); };
      $('#lped', p).onclick = () => {
        close();
        modal('<h2>Sửa liên kết</h2><label class="fld"><span class="f">Link</span><input id="lku" type="url" value="' + esc(u) + '"></label><label class="fld" style="margin-top:12px"><span class="f">Chữ hiển thị</span><input id="lkt" value="' + esc(a.textContent) + '"></label><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="lkok">Lưu</button></div>', m => {
          m.querySelector('[data-x]').onclick = closeModal;
          const ok = () => { let nu = $('#lku').value.trim(); if (nu && !/^https?:\/\//i.test(nu)) nu = 'https://' + nu; if (!/^https?:\/\/[^\s]+\.[^\s]+/.test(nu)) { toast('Link chưa đúng'); return; } a.setAttribute('href', nu); a.target = '_blank'; a.rel = 'noopener'; const t = $('#lkt').value.trim(); if (t && t !== a.textContent) a.textContent = t; closeModal(); later(); };
          $('#lkok').onclick = ok; $('#lku').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
        });
      };
    });
  };
  // ảnh
  const imgPop = im => {
    $$('img.isel', ed).forEach(x => x.classList.remove('isel')); im.classList.add('isel');
    const r = document.createRange(); r.selectNode(im); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); saved = r.cloneRange();
    const cur = im.style.width || '100%', al = im.getAttribute('data-al') || 'l';
    pop(im, '<div class="xs mut" style="font-weight:700;margin-bottom:6px">Cỡ ảnh</div><div class="row" style="gap:6px">' + ['25%', '50%', '75%', '100%'].map(w => '<button class="btn sm ' + (cur === w ? '' : 'gh') + '" data-w="' + w + '">' + w + '</button>').join('') + '</div><div class="xs mut" style="font-weight:700;margin:10px 0 6px">Vị trí</div><div class="row" style="gap:6px">' + [['l', 'Trái'], ['c', 'Giữa'], ['r', 'Phải']].map(x => '<button class="btn sm ' + (al === x[0] ? '' : 'gh') + '" data-al="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><div class="row" style="gap:6px;margin-top:10px"><button class="btn sm gh" id="ivw">Xem ảnh lớn</button><span class="sp"></span><button class="btn sm gh dn" id="idl">Xoá ảnh</button></div>', (p, close) => {
      $$('[data-w]', p).forEach(b => b.onclick = () => { im.style.width = b.dataset.w; close(); im.classList.remove('isel'); later(); });
      $$('[data-al]', p).forEach(b => b.onclick = () => { im.setAttribute('data-al', b.dataset.al); close(); im.classList.remove('isel'); later(); });
      $('#ivw', p).onclick = () => { close(); im.classList.remove('isel'); modal('<img src="' + esc(im.src) + '" alt="" style="width:100%;border-radius:10px"><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-x>Đóng</button></div>', m => { m.querySelector('[data-x]').onclick = closeModal; m.closest('.modal').classList.add('wide'); }); };
      $('#idl', p).onclick = () => { close(); const id = im.getAttribute('data-img'); im.remove(); later(); window.LVIMG.del(id); };
    });
  };
  ed.addEventListener('mousedown', e => { if (!e.target.closest('img[data-img]')) $$('img.isel', ed).forEach(x => x.classList.remove('isel')); });
  const addImages = async (files, at) => {
    files = files.filter(f => /^image\//.test(f.type)); if (!files.length) return;
    if (at) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(at); saved = at.cloneRange(); }
    mark('Đang tải ảnh…');
    for (const f of files) {
      try {
        const r = await window.LVIMG.put(f);
        restoreSel(); focusEd();
        document.execCommand('insertHTML', false, '<img data-img="' + r.id + '" style="width:' + (r.w < 400 ? Math.max(25, Math.round(r.w / 6.56)) + '%' : '100%') + '">');
        keepSel(); window.LVIMG.hydrate(ed);
      } catch (e) { toast((e && e.msg) || 'Chưa chèn được ảnh'); }
    }
    later();
  };
  $('#nimg').onclick = async () => { keepSel(); const fs = await window.LVIMG.pick(true); addImages(fs); };
  ed.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.items].some(i => i.kind === 'file')) e.preventDefault(); });
  ed.addEventListener('drop', e => {
    const fs = [...((e.dataTransfer && e.dataTransfer.files) || [])].filter(f => /^image\//.test(f.type)); if (!fs.length) return;
    e.preventDefault();
    let rg = null; if (document.caretRangeFromPoint) rg = document.caretRangeFromPoint(e.clientX, e.clientY); else if (document.caretPositionFromPoint) { const cp = document.caretPositionFromPoint(e.clientX, e.clientY); if (cp) { rg = document.createRange(); rg.setStart(cp.offsetNode, cp.offset); } }
    addImages(fs, rg);
  });
  $('#ntab').onclick = e => pop(e.currentTarget, '<div class="xs mut" style="margin-bottom:6px;font-weight:700">Chèn bảng</div><div class="tgrid">' + Array.from({ length: 36 }, (_, i) => '<button data-r="' + (Math.floor(i / 6) + 1) + '" data-cc="' + (i % 6 + 1) + '"></button>').join('') + '</div><div class="xs mut" id="tgl" style="margin-top:6px">1 × 1</div>', (p, close) => {
    $$('[data-r]', p).forEach(b => { b.onmouseenter = () => { const r = +b.dataset.r, c = +b.dataset.cc; $$('[data-r]', p).forEach(x => x.classList.toggle('on', +x.dataset.r <= r && +x.dataset.cc <= c)); $('#tgl').textContent = r + ' × ' + c; }; b.onclick = () => {
      close(); const r = +b.dataset.r, c = +b.dataset.cc; restoreSel(); focusEd();
      const tb = document.createElement('table'); tb.innerHTML = '<tbody>' + Array.from({ length: r }, () => '<tr>' + Array.from({ length: c }, () => '<td><br></td>').join('') + '</tr>').join('') + '</tbody>';
      const after = document.createElement('p'); after.innerHTML = '<br>';
      let blk = blockOf(window.getSelection().anchorNode); while (blk && blk.parentNode !== ed) blk = blk.parentNode;
      if (blk && blk.parentNode === ed) { if (!blk.textContent.trim() && !blk.querySelector('table,ul,ol')) blk.replaceWith(tb); else blk.after(tb); } else ed.append(tb);
      tb.after(after);
      const rg = document.createRange(); rg.selectNodeContents(tb.querySelector('td')); rg.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(rg); saved = rg.cloneRange(); later();
    }; });
  });
  // ô nhập
  $('#nt').oninput = e => { n.t = e.target.value; later(); };
  $('#nt').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ed.focus(); } });
  $('#nst').onclick = e => { n.star = !n.star; e.currentTarget.classList.toggle('on', n.star); e.currentTarget.setAttribute('aria-pressed', n.star); later(); };
  $('#nfo').onchange = e => {
    if (e.target.value === '__new') { e.target.value = n.f || ''; fDialog(null, id => { if (id) { n.f = id; doSave(); } const sel = $('#nfo'); if (sel) { sel.innerHTML = '<option value="">Chưa xếp thư mục</option>' + nfold().map(f => '<option value="' + esc(f.id) + '"' + (n.f === f.id ? ' selected' : '') + '>' + esc(f.n) + '</option>').join('') + '<option value="__new">+ Thư mục mới…</option>'; } }); return; }
    n.f = e.target.value; doSave();
  };
  $('#nword').onclick = () => { doSave(); exportDocx(n, n.html); };
  $('#ncopy').onclick = async () => { try { await navigator.clipboard.writeText((n.t ? n.t + '\n\n' : '') + textOf(ed.innerHTML)); toast('Đã copy nội dung'); } catch (e) { toast('Trình duyệt chặn copy — bôi đen rồi Ctrl + C'); } };
  $('#nmore').onclick = e => pop(e.currentTarget, '<button class="pi" data-a="dup">Nhân bản note</button><button class="pi dn" data-a="del">Xoá note</button>', (p, close) => {
    p.querySelector('[data-a="dup"]').onclick = () => { close(); doSave(); const c = Object.assign(clone(n), { id: uid(), t: (n.t || 'Note') + ' (bản sao)', c: Date.now(), star: false }); NS.list.unshift(c); persist(c); location.hash = 'note-' + c.id; };
    p.querySelector('[data-a="del"]').onclick = () => { close(); confirmBox('Xoá note “' + (n.t || 'Chưa đặt tiêu đề') + '”? Không khôi phục được.', () => { clearTimeout(st); st = null; removeNote(n); location.hash = 'note'; }, 'Xoá'); };
  });
  // soạn thảo
  ed.addEventListener('input', e => {
    later(); wc();
    if (e.inputType === 'insertParagraph') { const b = blockOf(window.getSelection().anchorNode); if (b && b.tagName === 'LI' && b.parentElement.classList.contains('chk') && !b.textContent.trim()) b.setAttribute('data-checked', 'false'); }
    if (e.inputType === 'insertText' && e.data === ' ') {
      const s = window.getSelection(), b = blockOf(s.anchorNode); if (!b || b.tagName === 'LI' || b.tagName === 'PRE') return;
      const t = b.textContent.replace(/ /g, ' ');
      const rule = { '- ': 'insertUnorderedList', '* ': 'insertUnorderedList', '1. ': 'insertOrderedList', '# ': '<h1>', '## ': '<h2>', '### ': '<h3>', '> ': '<blockquote>', '[] ': 'chk' }[t];
      if (!rule) return;
      b.textContent = ''; b.append(document.createElement('br'));
      const r = document.createRange(); r.setStart(b, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r);
      if (rule === 'chk') { saved = r.cloneRange(); makeChk(); } else if (rule[0] === '<') document.execCommand('formatBlock', false, rule); else document.execCommand(rule);
      later();
    }
  });
  ed.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); linkDlg(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); doSave(); return; }
    if (e.key === 'Tab') { e.preventDefault(); const b = blockOf(window.getSelection().anchorNode); if (b && b.tagName === 'LI') document.execCommand(e.shiftKey ? 'outdent' : 'indent'); else if (!e.shiftKey) document.execCommand('insertText', false, '    '); later(); }
  });
  ed.addEventListener('paste', e => {
    const cd = e.clipboardData; if (!cd) return; e.preventDefault();
    const h = cd.getData('text/html'), t = cd.getData('text/plain');
    const imgs = [...(cd.files || [])].filter(f => /^image\//.test(f.type));
    if (imgs.length && !t) { keepSel(); addImages(imgs); return; }
    if (h) document.execCommand('insertHTML', false, clean(h)); else if (t) document.execCommand('insertText', false, t);
    later();
  });
  ed.addEventListener('click', e => {
    const im = e.target.closest('img[data-img]'); if (im) { imgPop(im); return; }
    const a = e.target.closest('a[href]');
    if (a) { e.preventDefault(); if (e.ctrlKey || e.metaKey) { openLink(a.getAttribute('href')); return; } linkPop(a); return; }
    const li = e.target.closest('ul.chk > li'); if (li && e.target === li) { const r = li.getBoundingClientRect(); if (e.clientX - r.left < 26) { li.setAttribute('data-checked', li.getAttribute('data-checked') === 'true' ? 'false' : 'true'); later(); } }
  });
  const sc = () => { keepSel(); refresh(); };
  document.addEventListener('selectionchange', sc);
  ed.focus();
  if (!n.t) $('#nt').focus();
  return () => { document.removeEventListener('selectionchange', sc); $$('.npop').forEach(x => x.remove()); if (st) doSave(); };
}
// sao lưu / khôi phục toàn bộ note
async function replaceAll(list) {
  const old = await loadNotes(); const keep = new Set(list.map(n => n.id));
  NS.list = list.map(n => clone(n));
  if (nref()) { for (const n of old) if (!keep.has(n.id)) await nref().doc(n.id).delete().catch(() => {}); for (const n of NS.list) await nref().doc(n.id).set(clone(n)); }
  else { try { localStorage.setItem(LSK, JSON.stringify(NS.list)); } catch (e) { toast('Bộ nhớ trình duyệt đã đầy — chưa khôi phục hết note'); } }
}
window.LVNOTES = { clean, textOf, loadNotes, replaceAll };
})();

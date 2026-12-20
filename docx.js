/* LvgnStu — tạo file Word (.docx) ngay trên trình duyệt: zip, văn bản, danh sách, bảng, liên kết, công thức (MathML → OMML) */
(() => {
'use strict';
// ---------- zip (lưu trữ, không nén)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), chunks = [], cen = []; let off = 0;
  const d = new Date(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files) {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    chunks.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, tm, true); c.setUint16(14, dt, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + data.length;
  }
  const cs = cen.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  const all = chunks.concat(cen, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let p = 0;
  for (const x of all) { out.set(x, p); p += x.length; }
  return out;
}
// ---------- tiện ích XML
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '');
let probe = null;
function hex(c) {
  if (!c) return null; c = String(c).trim(); if (/^(transparent|inherit|initial|currentcolor)$/i.test(c)) return null;
  let m = c.match(/^#([0-9a-f]{3})$/i); if (m) return m[1].split('').map(x => x + x).join('').toUpperCase();
  m = c.match(/^#([0-9a-f]{6})$/i); if (m) return m[1].toUpperCase();
  m = c.match(/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+))?\s*\)$/i);
  if (m) { if (m[4] != null && +m[4] === 0) return null; return [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  try { if (!probe) { probe = document.createElement('span'); probe.style.display = 'none'; document.body.append(probe); } probe.style.color = ''; probe.style.color = c; const r = getComputedStyle(probe).color; return r && r !== c ? hex(r) : null; } catch (e) { return null; }
}
const KW = { 'xx-small': 7, 'x-small': 7.5, small: 10, medium: 12, large: 13.5, 'x-large': 18, 'xx-large': 24, 'xxx-large': 36 };
function ptOf(v) { if (!v) return null; v = String(v).trim(); if (KW[v]) return KW[v]; const m = v.match(/^([\d.]+)(pt|px|em|rem)?$/); if (!m) return null; const n = +m[1]; return m[2] === 'px' ? n * .75 : m[2] === 'em' || m[2] === 'rem' ? n * 12 : n; }
const FS = ['', 10, 13, 16, 18, 24, 32, 48]; // <font size=1..7> (px) theo trình duyệt
// ---------- run & đoạn
function rPr(f) {
  let x = '';
  if (f.font) x += '<w:rFonts w:ascii="' + xe(f.font) + '" w:hAnsi="' + xe(f.font) + '" w:cs="' + xe(f.font) + '"/>';
  if (f.b) x += '<w:b/>'; if (f.i) x += '<w:i/>'; if (f.s) x += '<w:strike/>';
  if (f.color) x += '<w:color w:val="' + f.color + '"/>';
  if (f.sz) x += '<w:sz w:val="' + Math.round(f.sz * 2) + '"/><w:szCs w:val="' + Math.round(f.sz * 2) + '"/>';
  if (f.u) x += '<w:u w:val="single"/>';
  if (f.bg) x += '<w:shd w:val="clear" w:color="auto" w:fill="' + f.bg + '"/>';
  if (f.sup) x += '<w:vertAlign w:val="superscript"/>'; else if (f.sub) x += '<w:vertAlign w:val="subscript"/>';
  return x ? '<w:rPr>' + x + '</w:rPr>' : '';
}
function run(text, f) {
  f = f || {}; const pr = rPr(f); let out = '';
  String(text).split('\n').forEach((line, i) => {
    if (i) out += '<w:r>' + pr + '<w:br/></w:r>';
    line.split('\t').forEach((seg, j) => { if (j) out += '<w:r>' + pr + '<w:tab/></w:r>'; if (seg) out += '<w:r>' + pr + '<w:t xml:space="preserve">' + xe(seg) + '</w:t></w:r>'; });
  });
  return out;
}
function para(inner, o) {
  o = o || {}; let p = '';
  if (o.style) p += '<w:pStyle w:val="' + o.style + '"/>';
  if (o.keepNext) p += '<w:keepNext/>';
  if (o.pageBreak) p += '<w:pageBreakBefore/>';
  if (o.num) p += '<w:numPr><w:ilvl w:val="' + (o.num.lvl || 0) + '"/><w:numId w:val="' + o.num.id + '"/></w:numPr>';
  if (o.bdrBottom) p += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="999999"/></w:pBdr>';
  if (o.bdrLeft) p += '<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="' + (o.bdrLeft === true ? 'BBBBBB' : o.bdrLeft) + '"/></w:pBdr>';
  if (o.tabs) p += '<w:tabs>' + o.tabs.map(t => '<w:tab w:val="left" w:pos="' + t + '"/>').join('') + '</w:tabs>';
  if (o.before != null || o.after != null || o.line) p += '<w:spacing' + (o.before != null ? ' w:before="' + o.before + '"' : '') + (o.after != null ? ' w:after="' + o.after + '"' : '') + (o.line ? ' w:line="' + o.line + '" w:lineRule="auto"' : '') + '/>';
  if (o.ind || o.hang) p += '<w:ind w:left="' + (o.ind || 0) + '"' + (o.hang ? ' w:hanging="' + o.hang + '"' : '') + '/>';
  if (o.align) p += '<w:jc w:val="' + o.align + '"/>';
  return '<w:p>' + (p ? '<w:pPr>' + p + '</w:pPr>' : '') + (inner || '') + '</w:p>';
}
function table(rows, o) {
  o = o || {}; const n = Math.max(...rows.map(r => r.length)), W = o.width || 9638, cw = o.widths || Array(n).fill(Math.floor(W / n));
  const b = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="' + (o.color || '999999') + '"/>').join('') + '</w:tblBorders>';
  return '<w:tbl><w:tblPr><w:tblW w:w="' + W + '" w:type="dxa"/>' + b + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + cw.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>' +
    rows.map((r, ri) => '<w:tr>' + r.map((c, ci) => '<w:tc><w:tcPr><w:tcW w:w="' + cw[ci] + '" w:type="dxa"/>' + (o.head && ri === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="EDE6F0"/>' : '') + '</w:tcPr>' + (c && c.indexOf('<w:p') >= 0 ? c : para(c || '', { after: 0, align: o.center ? 'center' : null })) + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>' + para('', { after: 0 });
}
// ---------- công thức: MathML (KaTeX) → OMML
const MN = 'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"';
const mr = (t, plain) => { t = String(t).replace(/[⁡-⁤​]/g, ''); if (!t) return ''; return '<m:r>' + (plain === 'nor' ? '<m:rPr><m:nor/></m:rPr>' : plain ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : '') + '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">' + xe(t) + '</m:t></m:r>'; };
const NARY = /^[∑∏∐∫∬∭∮⋃⋂]$/;
function om(n) {
  if (!n) return '';
  if (n.nodeType === 3) { const t = n.nodeValue.trim(); return t ? mr(t, true) : ''; }
  if (n.nodeType !== 1) return '';
  const tag = n.localName, K = [...n.children], all = () => K.map(om).join(''), e = x => '<m:e>' + x + '</m:e>';
  switch (tag) {
    case 'math': case 'mstyle': case 'mpadded': case 'menclose': case 'mrow': return mrow(K);
    case 'semantics': return om(K[0]);
    case 'annotation': case 'annotation-xml': case 'mphantom': return '';
    case 'mi': { const t = n.textContent; return mr(t, n.getAttribute('mathvariant') === 'normal' || [...t].length > 1); }
    case 'mn': return mr(n.textContent, true);
    case 'mo': return mr(n.textContent, true);
    case 'mtext': case 'ms': return mr(n.textContent.replace(/ /g, ' '), 'nor');
    case 'mspace': { const w = parseFloat(n.getAttribute('width') || '0'); return w >= .2 ? mr(' ', true) : ''; }
    case 'mfrac': return '<m:f>' + (/^0/.test(n.getAttribute('linethickness') || '') ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : '') + '<m:num>' + om(K[0]) + '</m:num><m:den>' + om(K[1]) + '</m:den></m:f>';
    case 'msqrt': return '<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>' + e(all()) + '</m:rad>';
    case 'mroot': return '<m:rad><m:deg>' + om(K[1]) + '</m:deg>' + e(om(K[0])) + '</m:rad>';
    case 'msup': if (NARY.test(K[0] && K[0].textContent.trim())) return nary(K[0], null, K[1]); return '<m:sSup>' + e(om(K[0])) + '<m:sup>' + om(K[1]) + '</m:sup></m:sSup>';
    case 'msub': if (NARY.test(K[0] && K[0].textContent.trim())) return nary(K[0], K[1], null); return '<m:sSub>' + e(om(K[0])) + '<m:sub>' + om(K[1]) + '</m:sub></m:sSub>';
    case 'msubsup': if (NARY.test(K[0] && K[0].textContent.trim())) return nary(K[0], K[1], K[2]); return '<m:sSubSup>' + e(om(K[0])) + '<m:sub>' + om(K[1]) + '</m:sub><m:sup>' + om(K[2]) + '</m:sup></m:sSubSup>';
    case 'munderover': if (NARY.test(K[0] && K[0].textContent.trim())) return nary(K[0], K[1], K[2], 1); return '<m:limUpp>' + e('<m:limLow>' + e(om(K[0])) + '<m:lim>' + om(K[1]) + '</m:lim></m:limLow>') + '<m:lim>' + om(K[2]) + '</m:lim></m:limUpp>';
    case 'munder': if (NARY.test(K[0] && K[0].textContent.trim())) return nary(K[0], K[1], null, 1); return '<m:limLow>' + e(om(K[0])) + '<m:lim>' + om(K[1]) + '</m:lim></m:limLow>';
    case 'mover': {
      const acc = K[1] ? K[1].textContent.trim() : '';
      const SPC = { '\u02CA': '\u0301', '\u00B4': '\u0301', '\u02CB': '\u0300', '`': '\u0300', '\u02DC': '\u0303', '~': '\u0303', '\u02C6': '\u0302', '^': '\u0302', '\u02D9': '\u0307', '\u00A8': '\u0308', '\u02C7': '\u030C', '\u02DA': '\u030A', '\u02C9': '\u0304' };
      if (K[0] && K[0].localName === 'mtext' && SPC[acc]) return mr((K[0].textContent + SPC[acc]).normalize('NFC'), 'nor');
      if (/^[\u00AF\u203E\u0305\u02C9_\u2015\u2014\u2013-]$/.test(acc)) return '<m:bar><m:barPr><m:pos m:val="top"/></m:barPr>' + e(om(K[0])) + '</m:bar>';
      const AC = { '\u2192': '\u20D7', '\u20D7': '\u20D7', '^': '\u0302', '\u02C6': '\u0302', '\u0302': '\u0302', '~': '\u0303', '\u02DC': '\u0303', '\u0303': '\u0303', '\u02D9': '\u0307', '\u0307': '\u0307', '\u00A8': '\u0308', '\u02C7': '\u030C', '\u2190': '\u20D6', '\u2194': '\u20E1' };
      if (AC[acc] || n.getAttribute('accent') === 'true') return '<m:acc><m:accPr><m:chr m:val="' + xe(AC[acc] || acc) + '"/></m:accPr>' + e(om(K[0])) + '</m:acc>';
      return '<m:limUpp>' + e(om(K[0])) + '<m:lim>' + om(K[1]) + '</m:lim></m:limUpp>';
    }
    case 'mtable': return '<m:m>' + K.map(tr => '<m:mr>' + [...tr.children].map(td => e(om(td))).join('') + '</m:mr>').join('') + '</m:m>';
    case 'mtr': case 'mtd': return all();
    default: return all();
  }
}
function nary(op, lo, hi, lim) {
  return '<m:nary><m:naryPr><m:chr m:val="' + xe(op.textContent.trim()) + '"/>' + (lim ? '<m:limLoc m:val="undOvr"/>' : '<m:limLoc m:val="subSup"/>') + (lo ? '' : '<m:subHide m:val="1"/>') + (hi ? '' : '<m:supHide m:val="1"/>') + '</m:naryPr><m:sub>' + (lo ? om(lo) : '') + '</m:sub><m:sup>' + (hi ? om(hi) : '') + '</m:sup><m:e/></m:nary>';
}
const isFence = n => n && n.localName === 'mo' && n.getAttribute('fence') === 'true';
function mrow(K) {
  if (K.length >= 2 && isFence(K[0])) {
    let end = -1; for (let i = K.length - 1; i > 0; i--) if (isFence(K[i])) { end = i; break; }
    if (end === K.length - 1 || end === -1) {
      const beg = K[0].textContent.trim(), fin = end > 0 ? K[end].textContent.trim() : '', inner = K.slice(1, end > 0 ? end : K.length);
      let body;
      if (inner.length === 1 && inner[0].localName === 'mtable' && (beg === '{' || beg === '[') && !fin) body = '<m:eqArr>' + [...inner[0].children].map(tr => '<m:e>' + [...tr.children].map(td => om(td)).join(mr(' ', true)) + '</m:e>').join('') + '</m:eqArr>';
      else body = mrow(inner);
      return '<m:d><m:dPr><m:begChr m:val="' + xe(beg) + '"/><m:endChr m:val="' + xe(fin) + '"/></m:dPr><m:e>' + body + '</m:e></m:d>';
    }
  }
  return K.map(om).join('');
}
function mathml2omml(mml) {
  try {
    const doc = new DOMParser().parseFromString(mml, 'text/html'), m = doc.querySelector('math');
    if (!m) return null;
    return '<m:oMath>' + om(m) + '</m:oMath>';
  } catch (e) { return null; }
}
function tex2omml(tex) {
  try { if (!window.katex) return null; const s = window.katex.renderToString(tex, { output: 'mathml', throwOnError: false, strict: 'ignore' }); return mathml2omml(s); } catch (e) { return null; }
}
// Văn bản có $công thức$ và **đậm** → các run
function texRuns(s, f) {
  f = f || {}; let out = ''; const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g; let i = 0, m; s = String(s ?? '');
  const txt = t => t.split(/\*\*(.+?)\*\*/g).map((x, j) => x ? run(x, j % 2 ? Object.assign({}, f, { b: true }) : f) : '').join('');
  while ((m = re.exec(s))) { out += txt(s.slice(i, m.index)); const tx = m[1] || m[2], o = tex2omml(tx); out += o || run(tx, Object.assign({}, f, { i: true })); i = re.lastIndex; }
  return out + txt(s.slice(i));
}
// ---------- tài liệu
function newDoc(o) {
  o = o || {}; const font = o.font || 'Times New Roman', size = o.size || 12, body = [], nums = [], rels = [], media = [];
  const D = {
    font, size, body,
    add(x) { body.push(x); return D; },
    p(inner, po) { body.push(para(inner, po)); return D; },
    list(kind) { const id = nums.length + 1; nums.push(kind === 'decimal' ? 2 : 1); return id; },
    link(url) { const id = 'rIdL' + (rels.length + 1); rels.push([id, url]); return id; },
    // ảnh: bytes = Uint8Array (png/jpeg) → trả về id quan hệ để dùng trong <a:blip r:embed>
    image(bytes, ext) { const n = media.length + 1, id = 'rIdI' + n; media.push({ id, n, ext: ext === 'png' ? 'png' : 'jpeg', bytes }); return { id, n }; },
    build() {
      const files = [];
      files.push({ name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + (media.some(m => m.ext === 'png') ? '<Default Extension="png" ContentType="image/png"/>' : '') + (media.some(m => m.ext === 'jpeg') ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '') + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>' });
      files.push({ name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>' });
      const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
      files.push({ name: 'docProps/core.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xe(o.title || 'LvgnStu') + '</dc:title><dc:creator>LvgnStu</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified></cp:coreProperties>' });
      files.push({ name: 'docProps/app.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>LvgnStu</Application></Properties>' });
      files.push({ name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdN" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' + rels.map(([id, u]) => '<Relationship Id="' + id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + xe(u) + '" TargetMode="External"/>').join('') + media.map(m => '<Relationship Id="' + m.id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image' + m.n + '.' + m.ext + '"/>').join('') + '</Relationships>' });
      media.forEach(m => files.push({ name: 'word/media/image' + m.n + '.' + m.ext, data: m.bytes }));
      files.push({ name: 'word/settings.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' + MN + '><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><m:mathPr><m:mathFont m:val="Cambria Math"/><m:dispDef/><m:wrapIndent m:val="1440"/><m:intLim m:val="subSup"/><m:naryLim m:val="undOvr"/></m:mathPr></w:settings>' });
      const hs = (id, name, sz, extra) => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/>' + (extra || '') + '</w:pPr><w:rPr><w:b/><w:sz w:val="' + sz * 2 + '"/><w:szCs w:val="' + sz * 2 + '"/></w:rPr></w:style>';
      files.push({ name: 'word/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + xe(font) + '" w:hAnsi="' + xe(font) + '" w:eastAsia="' + xe(font) + '" w:cs="' + xe(font) + '"/><w:sz w:val="' + size * 2 + '"/><w:szCs w:val="' + size * 2 + '"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
        hs('Title', 'Title', 22, '<w:spacing w:before="0" w:after="200"/>') + hs('Heading1', 'heading 1', 18) + hs('Heading2', 'heading 2', 15) + hs('Heading3', 'heading 3', 13) +
        '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="567"/></w:pPr><w:rPr><w:i/><w:color w:val="555555"/></w:rPr></w:style>' +
        '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="40"/></w:pPr></w:style>' +
        '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="1155CC"/><w:u w:val="single"/></w:rPr></w:style></w:styles>' });
      const lvl = (kind, i) => { const b = ['•', '◦', '▪'][i % 3], f = ['%1.', '%2.', '%3.'][i % 3]; return '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="' + (kind === 2 ? (i % 3 === 1 ? 'lowerLetter' : i % 3 === 2 ? 'lowerRoman' : 'decimal') : 'bullet') + '"/><w:lvlText w:val="' + (kind === 2 ? f.replace(/%\d/, '%' + (i + 1)) : b) + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + (720 + 360 * i) + '" w:hanging="360"/></w:pPr>' + (kind === 1 ? '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/></w:rPr>' : '') + '</w:lvl>'; };
      files.push({ name: 'word/numbering.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' + [1, 2].map(k => '<w:abstractNum w:abstractNumId="' + k + '"><w:multiLevelType w:val="hybridMultilevel"/>' + [0, 1, 2, 3, 4, 5].map(i => lvl(k, i)).join('') + '</w:abstractNum>').join('') + nums.map((k, i) => '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + k + '"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>').join('') + (nums.length ? '' : '<w:num w:numId="99"><w:abstractNumId w:val="1"/></w:num>') + '</w:numbering>' });
      files.push({ name: 'word/document.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" ' + MN + '><w:body>' + body.join('') + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>' });
      return zip(files);
    }
  };
  return D;
}
// ảnh nằm trong dòng chữ; cx, cy tính bằng EMU (1 cm = 360000)
function drawing(ref, cx, cy) {
  cx = Math.max(1, Math.round(cx)); cy = Math.max(1, Math.round(cy));
  return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + ref.n + '" name="Ảnh ' + ref.n + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + ref.n + '" name="image' + ref.n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + ref.id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
}
// Chuẩn bị ảnh trước khi xuất: <img data-img> → node.__docx = { bytes, ext, w, h } (đổi WebP sang JPEG vì Word không đọc WebP)
async function prepImages(root, getUrl) {
  for (const im of [...root.querySelectorAll('img')]) {
    try {
      const id = im.getAttribute('data-img'), u = id && getUrl ? await getUrl(id) : im.getAttribute('src'); if (!u) continue;
      const bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
      const w = bmp.naturalWidth, h = bmp.naturalHeight; if (!w || !h) continue;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); if (!b) continue;
      im.__docx = { bytes: new Uint8Array(await b.arrayBuffer()), ext: 'jpeg', w, h };
    } catch (e) {}
  }
}
// ảnh trong Note hiển thị thành dòng riêng → tách đoạn chứa ảnh để mỗi ảnh là một đoạn riêng trong Word
function hoistImgs(root) {
  for (const im of [...root.querySelectorAll('img')]) {
    if (im.closest('td,th,li')) continue;
    const B = im.parentElement && im.parentElement.closest('p,div,h1,h2,h3,h4,blockquote,pre'); if (!B || B === root || !root.contains(B)) continue;
    const r1 = document.createRange(); r1.setStart(B, 0); r1.setEndBefore(im); const before = r1.extractContents();
    const r2 = document.createRange(); r2.setStartAfter(im); r2.setEnd(B, B.childNodes.length); const after = r2.extractContents();
    const keep = f => { const d = document.createElement('div'); d.append(f.cloneNode(true)); return d.textContent.trim() || d.querySelector('img,br,table'); };
    if (keep(before)) { const pb = B.cloneNode(false); pb.append(before); B.before(pb); }
    if (keep(after)) { const pa = B.cloneNode(false); pa.append(after); B.after(pa); }
    B.replaceWith(im);
  }
}
// ---------- HTML (trình soạn Note) → docx
function html2docx(root, D) {
  hoistImgs(root);
  const PAGEW = 9638 * 635; // bề rộng vùng chữ (A4, lề 2 cm) theo EMU
  const imgRun = node => { const x = node.__docx; if (!x) return ''; const pct = Math.max(5, Math.min(100, parseFloat(node.style && node.style.width) || 100)) / 100; let cx = PAGEW * pct; const natural = x.w * 9525; if (!(node.style && node.style.width) && natural < cx) cx = natural; return drawing(D.image(x.bytes, x.ext), cx, cx * x.h / x.w); };
  const imgAlign = node => { const a = node.getAttribute('data-al'); return a === 'c' ? 'center' : a === 'r' ? 'right' : null; };
  const BLOCK = /^(P|DIV|H1|H2|H3|H4|H5|H6|LI|UL|OL|BLOCKQUOTE|PRE|HR|TABLE|TR|TD|TH|THEAD|TBODY|SECTION|ARTICLE|HEADER|FOOTER|FIGURE)$/;
  const out = [];
  const fmtOf = (el, f) => {
    f = Object.assign({}, f); const t = el.tagName, st = el.style || {};
    if (t === 'B' || t === 'STRONG' || /^H[1-6]$/.test(t)) f.b = true;
    if (t === 'I' || t === 'EM') f.i = true; if (t === 'U' || t === 'INS') f.u = true; if (t === 'S' || t === 'STRIKE' || t === 'DEL') f.s = true;
    if (t === 'SUB') f.sub = true; if (t === 'SUP') f.sup = true; if (t === 'MARK') f.bg = 'FFF2A8';
    if (t === 'CODE' || t === 'PRE') f.font = 'Courier New';
    if (t === 'A') { f.color = '1155CC'; f.u = true; }
    if (t === 'FONT') { if (el.getAttribute('face')) f.font = el.getAttribute('face').split(',')[0].replace(/['"]/g, '').trim(); if (el.getAttribute('color')) f.color = hex(el.getAttribute('color')) || f.color; const z = +el.getAttribute('size'); if (z) f.sz = FS[Math.min(7, Math.max(1, z))] * .75; }
    if (st.fontWeight && (st.fontWeight === 'bold' || +st.fontWeight >= 600)) f.b = true; else if (st.fontWeight === 'normal' || +st.fontWeight && +st.fontWeight < 600) f.b = false;
    if (st.fontStyle === 'italic') f.i = true;
    const td = (st.textDecoration || '') + ' ' + (st.textDecorationLine || ''); if (/underline/.test(td)) f.u = true; if (/line-through/.test(td)) f.s = true;
    if (st.color) f.color = hex(st.color) || f.color;
    if (st.backgroundColor) { const b = hex(st.backgroundColor); if (b) f.bg = b; }
    if (st.fontFamily) f.font = st.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
    if (st.fontSize) { const z = ptOf(st.fontSize); if (z) f.sz = z; }
    if (st.verticalAlign === 'super') f.sup = true; if (st.verticalAlign === 'sub') f.sub = true;
    return f;
  };
  const alignOf = el => { const a = (el.style && el.style.textAlign) || el.getAttribute('align') || ''; return a === 'center' ? 'center' : a === 'right' ? 'right' : a === 'justify' ? 'both' : null; };
  const indOf = el => { const m = parseFloat((el.style && (el.style.marginLeft || el.style.paddingLeft)) || 0); return m > 0 ? Math.round(m * 15) : 0; };
  function inl(node, f, pre) {
    if (node.nodeType === 3) { let t = node.nodeValue; if (!pre) t = t.replace(/[\s ]+/g, m => m.indexOf(' ') >= 0 ? ' '.repeat(m.length) : ' '); return t ? run(t, f) : ''; }
    if (node.nodeType !== 1) return '';
    const t = node.tagName; if (t === 'BR') return '<w:r><w:br/></w:r>'; if (t === 'IMG') return imgRun(node); if (t === 'SCRIPT' || t === 'STYLE') return '';
    if (t === 'INPUT' && node.type === 'checkbox') return run(node.checked ? '☑ ' : '☐ ', f);
    const g = fmtOf(node, f), inner = [...node.childNodes].map(c => inl(c, g, pre || t === 'PRE')).join('');
    if (t === 'A') { const h = node.getAttribute('href') || ''; if (/^https?:\/\//i.test(h)) return '<w:hyperlink r:id="' + D.link(h) + '">' + inner + '</w:hyperlink>'; }
    return inner;
  }
  const mk = (inner, po, ctx) => para(inner, Object.assign({}, ctx && ctx.quote ? { style: 'Quote', bdrLeft: true } : {}, po || {}));
  function blk(el, f, ctx) {
    const kids = [...el.childNodes]; let buf = [];
    const flush = (po) => { const inner = buf.join(''); buf = []; if (!inner.replace(/<[^>]+>/g, '').trim() && !/<w:br\/>|<w:drawing>/.test(inner)) return; out.push(mk(inner, po, ctx)); };
    const base = () => { const po = {}; const a = alignOf(el); if (a) po.align = a; const ind = indOf(el); if (ind) po.ind = ind; return po; };
    for (const c of kids) {
      if (c.nodeType === 1 && !BLOCK.test(c.tagName) && c.querySelector('p,div,h1,h2,h3,h4,ul,ol,li,blockquote,pre,hr,table')) { flush(base()); blk(c, fmtOf(c, f), ctx); continue; }
      if (c.nodeType === 1 && c.tagName === 'IMG') { flush(base()); const r = imgRun(c); if (r) { const po = {}; const a = imgAlign(c); if (a) po.align = a; out.push(mk(r, po, ctx)); } continue; }
      if (c.nodeType === 1 && BLOCK.test(c.tagName)) {
        flush(base());
        const t = c.tagName, g = fmtOf(c, f);
        if (t === 'UL' || t === 'OL') { const chk = c.classList.contains('chk'); const id = chk ? 0 : D.list(t === 'OL' ? 'decimal' : 'bullet'); [...c.children].forEach(li => { if (li.tagName === 'LI') listItem(li, g, id, (ctx.lvl || 0), chk); else if (li.tagName === 'UL' || li.tagName === 'OL') { const c2 = li.classList.contains('chk'), id2 = c2 ? 0 : D.list(li.tagName === 'OL' ? 'decimal' : 'bullet'); [...li.children].forEach(x => listItem(x, g, id2, (ctx.lvl || 0) + 1, c2)); } }); }
        else if (t === 'HR') out.push(para('', { bdrBottom: true }));
        else if (t === 'TABLE') tableEl(c, g);
        else if (/^H[1-6]$/.test(t)) { const lv = Math.min(3, +t[1]); const po = { style: 'Heading' + lv }; const a = alignOf(c); if (a) po.align = a; out.push(para([...c.childNodes].map(n => inl(n, Object.assign({}, f, g, { b: undefined }))).join(''), po)); }
        else if (t === 'BLOCKQUOTE') blk(c, g, Object.assign({}, ctx, { quote: true }));
        else if (t === 'PRE') out.push(mk([...c.childNodes].map(n => inl(n, Object.assign({}, g, { font: 'Courier New' }), true)).join(''), base(), ctx));
        else { const has = [...c.childNodes].some(n => n.nodeType === 1 && BLOCK.test(n.tagName)); if (has) blk(c, g, ctx); else { const po = {}; const a = alignOf(c); if (a) po.align = a; const ind = indOf(c); if (ind) po.ind = ind; const inner = [...c.childNodes].map(n => inl(n, g)).join(''); out.push(mk(inner, po, ctx)); } }
      } else buf.push(inl(c, f));
    }
    flush(base());
  }
  function listItem(li, f, id, lvl, chk) {
    const inner = [], nested = [];
    [...li.childNodes].forEach(n => { if (n.nodeType === 1 && (n.tagName === 'UL' || n.tagName === 'OL')) nested.push(n); else if (n.nodeType === 1 && BLOCK.test(n.tagName)) inner.push([...n.childNodes].map(x => inl(x, f)).join('')); else inner.push(inl(n, f)); });
    const pre = chk ? run(li.getAttribute('data-checked') === 'true' ? '☑ ' : '☐ ', f) : '';
    out.push(para(pre + inner.join(''), chk ? { ind: 360 * (lvl + 1) } : { style: 'ListParagraph', num: { id, lvl } }));
    nested.forEach(n => { const c2 = n.classList.contains('chk'); const id2 = c2 ? 0 : D.list(n.tagName === 'OL' ? 'decimal' : 'bullet'); [...n.children].forEach(x => listItem(x, f, id2, lvl + 1, c2)); });
  }
  function tableEl(t, f) {
    const rows = [...t.querySelectorAll('tr')].map(tr => [...tr.children].map(td => { const save = out.length; blk(td, fmtOf(td, f), {}); const ps = out.splice(save).join(''); return ps || para(''); }));
    if (!rows.length) return; out.push(table(rows, {}));
  }
  blk(root, {}, {});
  out.forEach(x => D.add(x));
  return D;
}
window.LVDOCX = { zip, newDoc, run, para, table, texRuns, tex2omml, mathml2omml, html2docx, prepImages, xe };
})();

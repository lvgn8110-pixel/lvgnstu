// LvgnStu — tự kiểm tra lịch thi hằng tuần (chạy trên GitHub Actions, Node 18+). KHÔNG dùng AI, không cần khoá.
// Tải trang lịch thi chính thức → đọc ngày thi bằng quy tắc cố định → CHỈ ghi những ngày có chữ khớp
// nguyên văn trên trang. Không đọc được thì giữ ngày cũ, báo "chưa kiểm tra được" trên trang Lịch thi,
// và GitHub gửi email báo lỗi.
//
// Quy tắc đọc:
//  - SAT (College Board): mỗi hàng bảng = ngày thi (luôn là thứ Bảy) + hạn đăng ký + hạn muộn (sớm hơn ngày thi).
//    Ngày thứ Bảy nằm sau tiêu đề "Anticipated…" = ngày dự kiến.
//  - HSA (ĐHQGHN): mỗi đợt ghi dạng "07 & 08/3/2026" (thứ Bảy & Chủ nhật liền nhau), mã đợt 3 chữ số đứng trước.
//
// Chạy thử không cần mạng: MOCK_DIR=thu-muc node scripts/update-exams.mjs   (đọc thu-muc/<nhom>.html làm trang)
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../exams.json', import.meta.url);
const MOCK = process.env.MOCK_DIR || '';
const TODAY = process.env.TODAY || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // giờ Việt Nam

// ---------- tiện ích ngày
const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const ABB = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sept?', 'oct', 'nov', 'dec'];
const norm = s => String(s || '').normalize('NFC').replace(/[\s ]+/g, ' ').replace(/[–—]/g, '-').trim().toLowerCase();
const pad = n => String(n).padStart(2, '0');
const isoOk = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const iso = (y, m, d) => { const s = y + '-' + pad(m) + '-' + pad(d); return isoOk(s) ? s : ''; };
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay(); // 6 = thứ Bảy
const vn = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);

// ngày "d" có được viết trong đoạn "q" không (tiếng Anh, số, tiếng Việt)
function dateIn(q, d) {
  const y = d.slice(0, 4), m = +d.slice(5, 7), dy = +d.slice(8, 10), t = norm(q);
  const D = '0?' + dy, Mo = '0?' + m, mm = '(?:' + MON[m - 1] + '|' + ABB[m - 1] + ')\\.?';
  const pats = [
    '\\b' + mm + ' ' + D + ',? ' + y + '\\b',                          // March 6, 2027 / Mar. 6, 2027
    '\\b' + D + ' ' + mm + ',? ' + y + '\\b',                          // 6 March 2027
    '\\b' + D + ' ?[/.-] ?' + Mo + ' ?[/.-] ?' + y + '\\b',             // 6/3/2027
    'ngày ' + D + ' tháng ' + Mo + ' năm ' + y + '\\b',               // ngày 6 tháng 3 năm 2027
    '\\b' + D + ' ?(?:&|và|-|,) ?\\d{1,2} ?[/.] ?\\d{1,2} ?[/.] ?' + y + '\\b' // 07 & 08/3/2027 (ngày đầu của đợt)
  ];
  return pats.some(p => new RegExp(p, 'i').test(t));
}

// ---------- đọc ngày từ trang
// SAT: tất cả ngày "Month D, YYYY" theo thứ tự trên trang
function enDates(t) {
  const re = new RegExp('\\b(' + MON.join('|') + '|' + ABB.join('|') + ')\\.? (\\d{1,2}),? (\\d{4})\\b', 'g');
  const out = []; let m;
  while ((m = re.exec(t))) {
    const k = m[1], mi = MON.indexOf(k) >= 0 ? MON.indexOf(k) : ABB.findIndex(a => new RegExp('^' + a + '$').test(k));
    const d = mi >= 0 ? iso(+m[3], mi + 1, +m[2]) : '';
    if (d) out.push({ d, s: m.index, e: m.index + m[0].length });
  }
  return out;
}
function satExtract(text) {
  const t = norm(text), L = enDates(t), items = [], seen = [];
  const ant = t.search(/anticipated[^.|]{0,60}dates?/);
  for (let i = 0; i < L.length; i++) {
    const a = L[i]; if (dow(a.d) !== 6) continue;
    const b = L[i + 1], c = L[i + 2];
    const row = b && c && c.s - a.e < 260 && b.d < c.d && c.d < a.d && diff(a.d, b.d) <= 40;
    if (row) {
      seen.push(a.d);
      items.push({ date: a.d, kind: 'official', quote: t.slice(a.s, c.e), regDeadline: b.d, lateDeadline: c.d });
      i += 2; continue;
    }
    const lastOff = items.filter(x => x.kind === 'official').map(x => x.date).sort().pop() || '';
    if (ant >= 0 && a.s > ant && a.s < ant + 3000 && a.d > lastOff) {
      seen.push(a.d);
      items.push({ date: a.d, kind: 'anticipated', quote: t.slice(a.s, a.e) });
    }
  }
  return { items, seen };
}
// HSA: "07 & 08/3/2026", "31 & 01/6/2027"; mã đợt 3 chữ số đứng ngay trước
function hsaExtract(text) {
  const t = norm(text), items = [], seen = [];
  const re = /(^|[^\d/])(\d{1,2}) ?(?:&|và|-|,) ?(\d{1,2}) ?\/ ?(\d{1,2}) ?\/ ?(20\d{2})(?![\d/])/g;
  let m;
  while ((m = re.exec(t))) {
    const d1 = +m[2], d2 = +m[3], mo = +m[4], y = +m[5];
    let first = iso(y, mo, d1);
    if (!first || addDays(first, 1) !== iso(y, mo, d2)) {                    // hai ngày ở hai tháng: 31 & 01/6
      const pm = mo === 1 ? 12 : mo - 1, py = mo === 1 ? y - 1 : y;
      first = iso(py, pm, d1);
      if (!first || addDays(first, 1) !== iso(y, mo, d2)) continue;
    }
    if (dow(first) !== 6) continue;                                           // đợt HSA: thứ Bảy + Chủ nhật
    const s = m.index + m[1].length, q = t.slice(s, re.lastIndex);
    const code = (t.slice(Math.max(0, s - 30), s).match(/\b([1-9]\d{2})\b[\s|*]*$/) || [])[1];
    seen.push(first);
    items.push({ date: first, kind: 'official', quote: q, note: code ? 'Đợt ' + code : '' });
  }
  // Thời gian đăng ký ca thi (ghi chung cho các đợt). Bỏ qua dòng tiêu đề và dòng "tạo tài khoản".
  const p = s => { const [d, mo, y] = s.split('/').map(Number); return iso(y, mo, d); };
  for (const r of t.matchAll(/đăng k[ýí] ca thi([^]{0,60}?)(\d{1,2}\/\d{1,2}\/20\d{2})([^]{0,80}?)(\d{1,2}\/\d{1,2}\/20\d{2})/g)) {
    if (/tài khoản|\d{1,2}\/\d{1,2}\/20/.test(r[1])) continue;
    const a = p(r[2]), b = p(r[4]);
    if (!a || !b || b < a || diff(b, a) > 31) continue;
    for (const it of items) if (diff(it.date, b) > 0 && diff(it.date, b) < 120) it.regText = (b < TODAY ? 'Đã hết hạn đăng ký ca thi (' + vn(b) + ')' : 'Đăng ký ca thi ' + vn(a) + ' – ' + vn(b));
    break;
  }
  return { items, seen };
}

const SOURCES = {
  sat: { url: 'https://satsuite.collegeboard.org/sat/dates-deadlines', extract: satExtract },
  hsa: { url: 'https://hsa.edu.vn/lich-thi/lich-thi-hsa', extract: hsaExtract }
};

function validItem(it, text) {
  if (!it || !isoOk(it.date)) return false;
  if (it.date < addDays(TODAY, -1) || it.date > addDays(TODAY, 3 * 366)) return false;
  const q = norm(it.quote); if (q.length < 6 || q.length > 400) return false;
  if (!norm(text).includes(q)) return false;          // đoạn trích phải có nguyên văn trên trang
  return dateIn(it.quote, it.date);                   // và phải chứa đúng ngày thi
}
// ---------- tải trang → chữ
function htmlText(html) {
  return String(html)
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(td|th)>/gi, ' | ').replace(/<(br|\/p|\/tr|\/li|\/h\d|\/div)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&ndash;|&mdash;/g, '-')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/[ \t ]+/g, ' ').replace(/ ?\n[\s|]*\n/g, '\n').replace(/\n /g, '\n').trim();
}
async function page(g, url) {
  if (MOCK) return htmlText(await readFile(MOCK + '/' + g + '.html', 'utf8'));
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 30000);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36 LvgnStu-lich-thi', 'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8' } });
    if (!r.ok) throw new Error('trang trả về lỗi HTTP ' + r.status);
    return htmlText(await r.text());
  } finally { clearTimeout(to); }
}
// ---------- gộp kết quả mới vào lịch cũ (thận trọng)
function merge(exams, g, items) {
  const others = exams.filter(e => e.g !== g), old = exams.filter(e => e.g === g && e.d >= addDays(TODAY, -7));
  const fresh = new Map();
  for (const it of items) {
    const reg = isoOk(it.regDeadline) && dateIn(it.quote, it.regDeadline) ? 'Hạn đăng ký ' + vn(it.regDeadline) + (isoOk(it.lateDeadline) && dateIn(it.quote, it.lateDeadline) ? ' · muộn ' + vn(it.lateDeadline) : '') : '';
    const prev = old.find(e => e.d === it.date), o = { g, d: it.date, st: it.kind === 'anticipated' ? 'dk' : 'ct' };
    if (reg) o.reg = it.regDeadline < TODAY ? 'Đã hết hạn đăng ký (' + vn(it.regDeadline) + ')' : reg;
    else if (it.regText) o.reg = it.regText;
    else if (prev && prev.reg) o.reg = prev.reg;
    if (prev && prev.note) o.note = prev.note; else if (it.note) o.note = it.note;
    if (!fresh.has(it.date) || o.st === 'ct') fresh.set(it.date, o);
  }
  const horizon = [...fresh.keys()].sort().pop(), warn = [];
  for (const e of old) {
    if (fresh.has(e.d)) continue;
    if (e.d > horizon) { fresh.set(e.d, e); continue; }                       // xa hơn phạm vi trang: giữ (ví dụ ngày ước tính)
    if (e.st === 'ct' && e.d >= TODAY) { fresh.set(e.d, e); warn.push(vn(e.d)); } // ngày chính thức cũ biến mất: giữ lại và cảnh báo
  }
  return { exams: others.concat([...fresh.values()]).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.g < b.g ? -1 : 1), warn };
}
// ---------- chạy
const data = JSON.parse(await readFile(FILE, 'utf8'));
data.sources = data.sources || {};
let bad = 0;
for (const [g, src] of Object.entries(SOURCES)) {
  const st = { url: src.url, checked: TODAY };
  try {
    const text = await page(g, src.url);
    if (text.length < 300) throw new Error('trang gần như không có chữ (có thể chặn bot hoặc cần JavaScript)');
    const { items: all, seen } = src.extract(text);
    if (!seen.length) throw new Error('không đọc được ngày thi nào — có thể trang đã đổi cách trình bày');
    const items = all.filter(it => validItem(it, text));
    if (!items.length) {                                                       // trang chỉ còn lịch cũ: bình thường, giữ nguyên
      st.ok = true; st.found = 0; st.msg = 'Trang chưa có lịch mới (ngày gần nhất trên trang: ' + vn(seen.sort().pop()) + ')';
      console.log(`[${g}] ${st.msg} — giữ nguyên lịch cũ`);
    } else {
      const r = merge(data.exams || [], g, items); data.exams = r.exams;
      st.ok = !r.warn.length; st.found = items.length;
      if (r.warn.length) st.msg = 'Trang không còn ghi ngày ' + r.warn.join(', ') + ' — đang giữ ngày cũ, cần xem lại';
      console.log(`[${g}] ${items.length} ngày đã đối chiếu: ` + items.map(i => vn(i.date) + (i.kind === 'anticipated' ? ' (dự kiến)' : '')).join(', ') + (st.msg ? ' — ' + st.msg : ''));
    }
  } catch (e) {
    st.ok = false; st.msg = String((e && e.message) || e).slice(0, 220); bad++;
    console.log(`[${g}] CHƯA KIỂM TRA ĐƯỢC: ${st.msg} — giữ nguyên lịch cũ`);
  }
  data.sources[g] = st;
}
data.updated = TODAY;
await writeFile(FILE, JSON.stringify(data, null, 2) + '\n');
if (bad || Object.values(data.sources).some(s => s && s.ok === false)) { console.log('Có nguồn chưa kiểm tra được — xem trang Lịch thi.'); process.exitCode = 2; }

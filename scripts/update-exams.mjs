// LvgnStu — tự kiểm tra lịch thi hằng tuần (chạy trên GitHub Actions, Node 18+).
// Tải trang lịch thi chính thức → nhờ Gemini (API miễn phí) đọc ra ngày thi → CHỈ ghi những ngày
// có trích dẫn khớp nguyên văn với trang chính thức. Không đối chiếu được thì giữ ngày cũ và báo
// "chưa kiểm tra được" trên trang Lịch thi.
//
// Biến môi trường: GEMINI_API_KEY (bắt buộc), GEMINI_MODEL (tuỳ chọn).
// Chạy thử không cần mạng: MOCK_DIR=thu-muc node scripts/update-exams.mjs
//   (đọc thu-muc/<nhom>.html làm trang, thu-muc/<nhom>.json làm câu trả lời của Gemini).
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../exams.json', import.meta.url);
const KEY = process.env.GEMINI_API_KEY || '';
const MOCK = process.env.MOCK_DIR || '';
// Model: lấy GEMINI_MODEL nếu có, nếu không thì tự hỏi Google danh sách model "flash" đang dùng được
// (tên model đổi theo thời gian, nên không ghi cứng).
let MODELS = null;
async function models() {
  if (MODELS) return MODELS;
  const L = [process.env.GEMINI_MODEL, 'gemini-flash-latest'].filter(Boolean);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': KEY } });
    if (r.ok) {
      const j = await r.json(), ver = n => (n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1] * 1;
      const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name || '').replace(/^models\//, ''))
        .filter(n => /flash/.test(n) && !/(image|tts|audio|live|embed|vision|preview-\d{2}-\d{2}|exp)/.test(n));
      ok.sort((a, b) => (/lite/.test(a) - /lite/.test(b)) || ver(b) - ver(a) || a.length - b.length);
      L.push(...ok);
    }
  } catch (e) {}
  return (MODELS = [...new Set(L)]);
}
const TODAY = process.env.TODAY || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // giờ Việt Nam

const SOURCES = {
  sat: {
    url: 'https://satsuite.collegeboard.org/sat/dates-deadlines',
    prompt: `You read the official College Board page "SAT Suite Test Dates and Deadlines" (text below).
List every SAT Weekend test date on the page: the dates in the official test-date table (kind "official")
and the dates in any "Anticipated" list (kind "anticipated"). Do NOT include SAT School Day, PSAT or in-school testing windows.
For each date copy, character for character, a short quote from the page text that contains that test date
(for a table row, copy the row text, e.g. "March 6, 2027 | Feb. 19, 2027 | Feb. 23, 2027").
If the table gives a registration deadline and a late-registration deadline, add them; otherwise leave them empty.
Never invent dates. Answer with JSON only:
{"items":[{"date":"YYYY-MM-DD","kind":"official|anticipated","quote":"...","regDeadline":"YYYY-MM-DD or empty","lateDeadline":"YYYY-MM-DD or empty"}]}`
  },
  hsa: {
    url: 'https://hsa.edu.vn/lich-thi/lich-thi-hsa',
    prompt: `Bạn đọc trang lịch thi chính thức của kỳ thi đánh giá năng lực HSA (ĐHQGHN), nội dung ở dưới.
Liệt kê ngày thi đầu tiên của từng đợt thi HSA có ghi trên trang (kind "official").
Với mỗi ngày, chép NGUYÊN VĂN một đoạn ngắn trên trang có chứa ngày thi đó (có cả năm).
Không bịa ngày. Chỉ trả lời JSON:
{"items":[{"date":"YYYY-MM-DD","kind":"official","quote":"...","regDeadline":"","lateDeadline":""}]}`
  }
};

// ---------- tiện ích ngày
const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const ABB = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sept?', 'oct', 'nov', 'dec'];
const norm = s => String(s || '').normalize('NFC').replace(/[ \s]+/g, ' ').replace(/[–—]/g, '-').trim().toLowerCase();
const isoOk = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const vn = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
// ngày "d" có được viết trong đoạn "q" không (tiếng Anh, số, tiếng Việt)
function dateIn(q, d) {
  const y = d.slice(0, 4), m = +d.slice(5, 7), dy = +d.slice(8, 10), t = norm(q);
  const D = '0?' + dy, Mo = '0?' + m, mm = '(?:' + MON[m - 1] + '|' + ABB[m - 1] + ')\\.?';
  const pats = [
    '\\b' + mm + ' ' + D + ',? ' + y + '\\b',              // March 6, 2027 / Mar. 6, 2027
    '\\b' + D + ' ' + mm + ',? ' + y + '\\b',              // 6 March 2027
    '\\b' + D + ' ?[/.-] ?' + Mo + ' ?[/.-] ?' + y + '\\b', // 6/3/2027
    'ngày ' + D + ' tháng ' + Mo + ' năm ' + y + '\\b',   // ngày 6 tháng 3 năm 2027
    '\\b' + D + ' ?- ?\\d{1,2} ?[/.] ?' + Mo + ' ?[/.] ?' + y + '\\b' // 6-7/3/2027 (ngày đầu của đợt)
  ];
  return pats.some(p => new RegExp(p, 'i').test(t));
}
function validItem(it, text) {
  if (!it || !isoOk(it.date)) return false;
  if (it.date < addDays(TODAY, -1) || it.date > addDays(TODAY, 3 * 366)) return false;
  const q = norm(it.quote); if (q.length < 6 || q.length > 400) return false;
  if (!norm(text).includes(q)) return false;          // trích dẫn phải có nguyên văn trên trang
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
async function gemini(g, prompt) {
  if (MOCK) return JSON.parse(await readFile(MOCK + '/' + g + '.json', 'utf8'));
  if (!KEY) throw new Error('chưa có GEMINI_API_KEY trong Secrets của repo');
  let last = '';
  for (const m of await models()) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } })
    });
    const body = await r.text();
    if (r.status === 404 || (r.status === 400 && /model/i.test(body))) { last = 'model ' + m + ' không dùng được'; continue; }
    if (!r.ok) throw new Error('Gemini lỗi HTTP ' + r.status + ': ' + body.slice(0, 160));
    const j = JSON.parse(body), t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    return JSON.parse(t.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''));
  }
  throw new Error(last || 'không gọi được Gemini');
}
// ---------- gộp kết quả mới vào lịch cũ (thận trọng)
function merge(exams, g, items) {
  const others = exams.filter(e => e.g !== g), old = exams.filter(e => e.g === g && e.d >= addDays(TODAY, -7));
  const fresh = new Map();
  for (const it of items) {
    const reg = isoOk(it.regDeadline) && dateIn(it.quote, it.regDeadline) ? 'Hạn đăng ký ' + vn(it.regDeadline) + (isoOk(it.lateDeadline) && dateIn(it.quote, it.lateDeadline) ? ' · muộn ' + vn(it.lateDeadline) : '') : '';
    const prev = old.find(e => e.d === it.date), o = { g, d: it.date, st: it.kind === 'anticipated' ? 'dk' : 'ct' };
    if (reg) o.reg = it.regDeadline < TODAY ? 'Đã hết hạn đăng ký (' + vn(it.regDeadline) + ')' : reg; else if (prev && prev.reg) o.reg = prev.reg;
    if (prev && prev.note) o.note = prev.note;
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
    const ans = await gemini(g, src.prompt + '\n\n----- NỘI DUNG TRANG -----\n' + text.slice(0, 90000));
    const items = (Array.isArray(ans && ans.items) ? ans.items : []).filter(it => validItem(it, text));
    const rej = (ans && ans.items ? ans.items.length : 0) - items.length;
    if (!items.length) throw new Error('không đối chiếu được ngày nào với trang chính thức');
    const r = merge(data.exams || [], g, items); data.exams = r.exams;
    st.ok = !r.warn.length; st.found = items.length; if (rej) st.rejected = rej;
    if (r.warn.length) st.msg = 'Trang không còn ghi ngày ' + r.warn.join(', ') + ' — đang giữ ngày cũ, cần xem lại';
    console.log(`[${g}] ${items.length} ngày đã đối chiếu` + (rej ? `, bỏ ${rej} ngày không khớp trang` : '') + (st.msg ? ' — ' + st.msg : ''));
  } catch (e) {
    st.ok = false; st.msg = String((e && e.message) || e).slice(0, 220); bad++;
    console.log(`[${g}] CHƯA KIỂM TRA ĐƯỢC: ${st.msg} — giữ nguyên lịch cũ`);
  }
  data.sources[g] = st;
}
data.updated = TODAY;
await writeFile(FILE, JSON.stringify(data, null, 2) + '\n');
if (bad || Object.values(data.sources).some(s => s && s.ok === false)) { console.log('Có nguồn chưa kiểm tra được — xem trang Lịch thi.'); process.exitCode = 2; }

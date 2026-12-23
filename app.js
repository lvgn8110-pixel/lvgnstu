/* LvgnStu — app core: lưu trữ, điều hướng, kế hoạch, Pomodoro, tiếng Anh */
(() => {
'use strict';
// ---------- tiện ích
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const today = () => ymd(new Date());
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dd = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const fd = s => { const d = pd(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
const fds = s => { const d = pd(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const WS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DOW = [1, 2, 3, 4, 5, 6, 0];
const t2m = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const m2t = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const monday = s => { const d = pd(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
const fdt = ts => { const d = new Date(ts); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' lúc ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const norm = s => String(s || '').toLowerCase().trim().replace(/\s+/g, ' ');
const timeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);

function toast(msg, ms = 2800) { $$('.toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), ms); }
let modalEl = null;
function modal(html, mount) {
  closeModal();
  const bg = document.createElement('div'); bg.className = 'mbg';
  bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
  bg.addEventListener('click', e => { if (e.target === bg) closeModal(); else if (e.target.closest('a[href^="#"]')) closeModal(); });
  $('#layer').append(bg); modalEl = bg;
  const m = bg.firstChild; if (mount) mount(m);
  const f = m.querySelector('input:not([type=checkbox]),textarea,button.btn'); if (f) f.focus();
  return m;
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalEl && !modalEl.dataset.lock) closeModal(); });
function confirmBox(msg, ok, yes = 'Đồng ý') {
  modal('<h2>' + esc(msg) + '</h2><div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn gh" data-x>Huỷ</button><button class="btn" data-ok>' + esc(yes) + '</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal; m.querySelector('[data-ok]').onclick = () => { closeModal(); ok(); };
  });
}

// ---------- dữ liệu cố định
const SJ = { ielts: ['IELTS', 'var(--c-ielts)'], sat: ['SAT', 'var(--c-sat)'], toan: ['Toán', 'var(--c-toan)'], ly: ['Vật lý', 'var(--c-ly)'], hsa: ['HSA', 'var(--c-hsa)'], anh: ['Tiếng Anh THPT', 'var(--c-anh)'], hk: ['Ôn thi học kì', 'var(--bad)'], khac: ['Khác', 'var(--c-khac)'] };
const GOAL = { ielts: ['IELTS', 'Mục tiêu 8.5+ / 9.0', 'var(--c-ielts)'], sat: ['SAT', 'Mục tiêu 1500+ / 1600', 'var(--c-sat)'], hsa: ['ĐGNL HSA', 'Mục tiêu 130+ / 150', 'var(--c-hsa)'], thpt: ['THPT · A01', 'Toán – Lý – Anh', 'var(--c-thpt)'], khac: ['Kỳ thi khác', 'Thi học kì, thi thử…', 'var(--c-khac)'] };
const SRC = [
  ['College Board — SAT Test Dates and Deadlines', 'https://satsuite.collegeboard.org/sat/dates-deadlines'],
  ['Hànộimới — Kỳ thi tốt nghiệp THPT 2027 dự kiến 11–12/6 (QĐ 2308/QĐ-BGDĐT)', 'https://hanoimoi.vn/ky-thi-tot-nghiep-thpt-nam-2027-du-kien-dien-ra-ngay-11-va-12-6-1768442.html'],
  ['Viện Đào tạo số và Khảo thí ĐHQGHN (HSA)', 'https://www.hsa.edu.vn/tat-ca-bai-dang'],
  ['Tuyensinh247 — HSA 2026: 6 đợt, cấu trúc, đối tượng', 'https://diemthi.tuyensinh247.com/cac-ky-thi/hsa.html'],
  ['IDP Việt Nam — Lịch thi IELTS', 'https://ielts.idp.com/vietnam/test-day']
];
const ST = { ct: ['Chính thức', 'var(--ok)'], dk: ['Dự kiến', 'var(--acc)'], ut: ['Ước tính', 'var(--warn)'], me: ['Bạn thêm', 'var(--mut)'] };
const EX = [
  { g: 'sat', d: '2026-12-05', st: 'ct', reg: 'Đã hết hạn đăng ký (20/11 · muộn 24/11/2026)' },
  { g: 'sat', d: '2027-03-06', st: 'ct', reg: 'Hạn 19/02/2027 · muộn 23/02/2027' },
  { g: 'sat', d: '2027-05-01', st: 'ct', reg: 'Hạn 16/04/2027 · muộn 20/04/2027' },
  { g: 'sat', d: '2027-06-05', st: 'ct', reg: 'Hạn 21/05/2027 · muộn 25/05/2027' },
  { g: 'sat', d: '2027-08-28', st: 'dk' }, { g: 'sat', d: '2027-09-18', st: 'dk' }, { g: 'sat', d: '2027-10-09', st: 'dk' },
  { g: 'sat', d: '2027-11-06', st: 'dk' }, { g: 'sat', d: '2027-12-04', st: 'dk' }, { g: 'sat', d: '2028-03-04', st: 'dk' },
  { g: 'sat', d: '2028-05-06', st: 'dk' }, { g: 'sat', d: '2028-06-03', st: 'dk' },
  { g: 'thpt', d: '2027-06-11', st: 'dk', reg: 'Thi 11–12/6/2027', note: 'Kỳ thi của khóa 2k9 (lớp 12 năm học 2026–2027), chưa phải kỳ của bạn.' },
  { g: 'thpt', d: '2028-06-11', st: 'dk', reg: 'Thi 11–12/6/2028', note: 'Kỳ thi của bạn. QĐ 2308/QĐ-BGDĐT (06/8/2026): thi tốt nghiệp dự kiến 11–12/6 hằng năm. Khối A01 xét Toán + Vật lý + Tiếng Anh; Ngữ văn là môn thi bắt buộc.' },
  { g: 'hsa', d: '2028-03-04', st: 'ut', reg: 'Thường mở đăng ký từ cuối tháng 11 năm trước', note: 'Kỳ HSA của bạn (khi học lớp 12). Ngày ước tính theo nhịp năm 2026 (đợt 1 ngày 7–8/3) — sửa lại khi ĐHQGHN công bố.' }
];
const DEFT = { sat: '2027-10-09', hsa: '2028-03-04', thpt: '2028-06-11' };
const LK = {
  bb: 'https://satsuite.collegeboard.org/practice/practice-tests/bluebook',
  bbapp: 'https://bluebook.collegeboard.org/students',
  paper: 'https://satsuite.collegeboard.org/practice/practice-tests/paper',
  ka: 'https://www.khanacademy.org/test-prep/digital-sat',
  kahow: 'https://satsuite.collegeboard.org/practice/khan-academy',
  qb: 'https://satsuite.collegeboard.org/practice/student-question-bank',
  qotd: 'https://qotd.collegeboard.org',
  desmos: 'https://www.desmos.com/calculator',
  bc: 'https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/academic',
  ready: 'https://takeielts.britishcouncil.org/takeielts/prepare/ielts-ready',
  idp: 'https://ielts.idp.com/vietnam/prepare/article-free-practice-tests/en-gb',
  bd: 'https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-writing-band-descriptors.pdf',
  hsa: 'https://www.vnu.edu.vn/upload/2024/08/35425/2024-08-09%20De%20thi%20tham%20khao%20HSA%20nam%202025.pdf',
  hsaweb: 'https://hsa.edu.vn',
  hsalich: 'https://hsa.edu.vn/lich-thi/lich-thi-hsa',
  moet: 'https://moet.gov.vn/tintuc/Pages/tin-tong-hop.aspx?ItemID=9916',
  dol: 'https://tuhocielts.dolenglish.vn',
  fighter: 'https://ielts-fighter.com/',
  sbca: 'https://springboard.vn/tai-lieu-chuyen-anh/',
  sbca24: encodeURI('https://springboard.vn/wp-content/uploads/2025/06/Sách-dề-thi-chuyên-Anh-10-năm-2024-Tập-1.pdf'),
  hsghd: 'https://springboard.vn/?p=3342',
  hsght: 'https://springboard.vn/?p=3870',
  hsgly: 'https://locthanhbaoloc.lamdong.edu.vn/home/uploads/news/2024_10/de-hsg-vat-ly-12so-gddt-thua-thien-hue.pdf',
  hsglyvj: 'https://vietjack.com/de-thi/de-thi-hoc-sinh-gioi-vat-li-lop-12.jsp',
  hsgqg: 'https://dbnd.1cdn.vn/2026/01/19/09.tienganh.pdf',
  hsgqgbai: 'https://daibieunhandan.vn/bo-gd-dt-cong-bo-de-thi-dap-an-ky-thi-chon-hoc-sinh-gioi-quoc-gia-thpt-nam-hoc-2025-2026-10404221.html',
  olp304: 'https://cdn.thuvienphapluat.vn/phap-luat/2022-2/NTMH/05032025/olp-anh.pdf',
  olpprep: 'https://prepedu.com/vi/blog/de-thi-olympic-tieng-anh',
  olpvnu: 'https://ulis.vnu.edu.vn/files/uploads/2025/09/TIENG-ANH-OLYMPIC-VNU-TRAC-NGHIEM-MINH-HOA.pdf',
  hsg11vj: 'https://vietjack.com/de-thi/de-thi-hoc-sinh-gioi-tieng-anh-lop-11.jsp',
  hsg12vj: 'https://vietjack.com/de-thi/de-thi-hoc-sinh-gioi-tieng-anh-lop-12.jsp',
  glqd: 'https://chuyenlequydongialai.edu.vn/wp-content/uploads/2025/09/QUY-DINH-THI-CHON-HSG-TREN-DIA-BAN-TINH-GIA-LAI.pdf',
  glhd: 'https://chuyenlequydongialai.edu.vn/wp-content/uploads/2025/09/1225_CV-SGDDT_16092025.pdf',
  glToan: 'https://vietjack.com/de-thi/de-thi-hoc-sinh-gioi-toan-12-so-gddt-gia-lai-2025-2026.jsp'
};
const lk = (t, k) => '[' + t + '](' + (LK[k] || k) + ')';
const RES = [
  ['SAT · Digital', 'var(--c-sat)', [
    [lk('Bluebook — đề thi thử full-length chính thức', 'bb'), 'Làm trong ứng dụng Bluebook, có chấm điểm và giải thích.', 1],
    [lk('Tải ứng dụng Bluebook', 'bbapp'), 'Cài trên máy tính (Windows, Mac) hoặc iPad.', 1],
    [lk('Đề SAT bản PDF + đáp án', 'paper'), 'Bản giấy không thích ứng — dùng để chữa lại hoặc luyện từng phần.', 1],
    [lk('Khan Academy — Official Digital SAT Prep', 'ka'), 'Luyện theo kỹ năng, miễn phí. ' + lk('Hướng dẫn của College Board', 'kahow') + '.', 1],
    [lk('SAT Student Question Bank', 'qb'), 'Lọc câu hỏi theo phần, domain, kỹ năng, độ khó.', 1],
    [lk('SAT Question of the Day', 'qotd'), 'Mỗi ngày 1 câu.', 1],
    [lk('Máy tính Desmos', 'desmos'), 'Giống máy tính tích hợp trong Bluebook.', 1]
  ]],
  ['IELTS Academic', 'var(--c-ielts)', [
    [lk('British Council — đề Academic miễn phí', 'bc'), 'Listening, Reading, Writing, Speaking.', 1],
    [lk('British Council — IELTS Ready', 'ready'), 'Bài luyện và đề thử khi đăng ký tài khoản.', 1],
    [lk('IDP Việt Nam — đề luyện miễn phí', 'idp'), 'Đề thử 4 kỹ năng của IDP.', 1],
    [lk('IELTS Writing band descriptors (PDF)', 'bd'), 'Thang chấm chính thức để tự chấm Writing.', 1],
    [lk('DOL Tự Học IELTS', 'dol'), 'Trang tự học IELTS của DOL English: bài mẫu, luyện kỹ năng, từ vựng — trung tâm luyện thi.'],
    [lk('IELTS Fighter', 'fighter'), 'Tài liệu và bài test IELTS miễn phí — trung tâm luyện thi.']
  ]],
  ['ĐGNL HSA · ĐHQGHN', 'var(--c-hsa)', [
    [lk('Đề thi tham khảo HSA 2025 (PDF)', 'hsa'), 'Do ĐHQGHN công bố — 3 phần, 150 câu, 195 phút.', 1],
    [lk('Lịch thi HSA', 'hsalich'), 'Theo dõi đợt thi và hạn đăng ký.', 1],
    [lk('hsa.edu.vn', 'hsaweb'), 'Trang đăng ký thi chính thức.', 1]
  ]],
  ['THPT · A01', 'var(--c-thpt)', [
    [lk('Bộ GD&ĐT — đề tham khảo kỳ thi tốt nghiệp từ 2025', 'moet'), 'Đề minh họa 18 môn, gồm Toán, Vật lý, Tiếng Anh.', 1],
    [lk('Luyện đề Toán trong LvgnStu', '#toan-thi'), 'Danh mục mã đề, xem trước, tải Word để in.'],
    [lk('Phòng thi Vật lý trong LvgnStu', '#ly-thi'), 'Đề 50 phút theo cấu trúc 2025.']
  ]],
  ['Chuyên Anh · HSG quốc gia & Olympic', 'var(--c-anh)', [
    [lk('Đề + đáp án HSG quốc gia THPT 2025–2026 môn Tiếng Anh (PDF)', 'hsgqg'), 'Bộ GD&ĐT công bố ngày 19/01/2026; file đăng trên báo Đại biểu Nhân dân (' + lk('bài báo', 'hsgqgbai') + ').'],
    [lk('Olympic 30/4 năm 2025 — nội dung và cấu trúc đề Tiếng Anh (PDF)', 'olp304'), 'Do ban tổ chức kỳ thi (THPT chuyên Lê Hồng Phong) ban hành; file lưu trên Thư viện Pháp luật.'],
    [lk('Đề Olympic 30/4 Tiếng Anh lớp 10, 11 các năm (PREP)', 'olpprep'), 'Tổng hợp PDF kèm đáp án.'],
    [lk('Olympic ĐHQGHN bậc THPT — đề minh họa Tiếng Anh (PDF)', 'olpvnu'), 'ĐHQGHN công bố, 60 câu trắc nghiệm.', 1],
    [lk('Đề HSG Tiếng Anh 11 các trường chuyên (VietJack)', 'hsg11vj'), 'Có đề đề xuất khu vực Duyên hải & Đồng bằng Bắc Bộ; một phần trả phí.'],
    [lk('Springboard — kho tài liệu Chuyên Anh & HSG', 'sbca'), 'Đề chuyên Anh và HSG Anh các tỉnh, đáp án có giải thích.'],
    [lk('Tổng hợp đề chuyên Anh vào 10 năm 2024, tập 1 (PDF)', 'sbca24'), 'Đề chính thức các tỉnh, có giải thích.']
  ]],
  ['HSG cấp tỉnh · Gia Lai', 'var(--c-thpt)', [
    [lk('Quy định thi chọn HSG trên địa bàn tỉnh Gia Lai (PDF)', 'glqd'), 'Văn bản của Sở GD&ĐT Gia Lai, đăng trên web THPT chuyên Lê Quý Đôn: đối tượng, nội dung, hình thức thi.'],
    [lk('Hướng dẫn thi HSG cấp tỉnh lớp 12 năm học 2025–2026 (PDF)', 'glhd'), 'Công văn của Sở GD&ĐT Gia Lai: kỳ 2025–2026 thi ngày 18–19/10/2025, môn Tiếng Anh có thêm phần thi Nói.'],
    [lk('Đề HSG Toán 12 Sở GD&ĐT Gia Lai 2025–2026 (VietJack)', 'glToan'), 'Đề tự luận 180 phút.'],
    [lk('Đề HSG Tiếng Anh 12 các tỉnh 2025–2026 (VietJack)', 'hsg12vj'), 'Đề Sở và đề trường; một phần trả phí.'],
    [lk('HSG Tiếng Anh 12 — Hải Dương 2023–2024', 'hsghd'), 'Đề chính thức + đáp án giải thích.'],
    [lk('HSG Tiếng Anh 12 — Hà Tĩnh 2024–2025', 'hsght'), 'Có giải thích đáp án.'],
    [lk('HSG Vật lí 12 — Thừa Thiên Huế 2024–2025 (PDF)', 'hsgly'), 'Đề chính thức, lưu trên web một trường THPT.'],
    [lk('Đề HSG Vật lí 12 nhiều tỉnh (VietJack)', 'hsglyvj'), 'Tổng hợp, một phần trả phí.']
  ]]
];
const PH = [
  { id: 1, n: 'Nền móng', a: '2026-12-04', b: '2027-02-28', goal: 'Xuất phát: IELTS ≈ 6.0, SAT và HSA chưa làm bài nào. IELTS: tìm kỹ năng yếu nhất và kéo lên 6.5–7.0 — có nền chuyên Anh nên tập trung vào kỹ năng làm bài và Writing/Speaking theo band descriptors. SAT: làm quen Digital SAT từ con số 0, học nền tảng trên Khan Academy, làm bài thử đầu tiên. Toán – Lý: theo kịp lớp 11, ôn thi học kì 1.', q: { ielts: [5, 50], sat: [3, 50], toan: [3, 50], ly: [3, 45] }, ms: ['Làm 1 đề Listening + Reading bấm giờ thật (' + lk('British Council', 'bc') + ') để biết band từng kỹ năng → ghi vào ' + lk('Process', '#process'), 'Cài ' + lk('Bluebook', 'bbapp') + ' và xem cấu trúc Digital SAT (2 phần, mỗi phần 2 module)', 'Làm bài thử full-length đầu tiên trên ' + lk('Bluebook', 'bb') + ' (2 giờ 14 phút) → ghi điểm xuất phát vào ' + lk('Process', '#process'), 'Viết 4 bài Writing Task 2, tự chấm theo ' + lk('band descriptors', 'bd')], tk: { sat: [lk('Khan Academy', 'ka') + ': Math nền tảng — Algebra (phương trình, hệ phương trình bậc nhất)', lk('Khan Academy', 'ka') + ': R&W — Craft and Structure (từ trong ngữ cảnh, mục đích và cấu trúc văn bản)', 'Standard English Conventions: dấu câu, hòa hợp chủ – vị — 15 câu dễ–trung bình từ ' + lk('Question Bank', 'qb'), 'Math: 15 câu dễ–trung bình từ ' + lk('Question Bank', 'qb') + ', tập giải bằng ' + lk('Desmos', 'desmos'), lk('Khan Academy', 'ka') + ': R&W — Information and Ideas (đọc hiểu, đọc số liệu bảng/biểu đồ)', lk('Question of the Day', 'qotd') + ' + 15 từ học thuật SAT vào ' + lk('Vocabulary', '#tuvung')] } },
  { id: 2, n: 'Tăng tốc', a: '2027-03-01', b: '2027-05-31', goal: 'IELTS: 1 full test mỗi tuần, hướng 7.0–7.5; Writing/Speaking tự chấm theo band descriptors. SAT: luyện theo từng domain (Question Bank + Khan Academy), mỗi tháng 1 bài thử Bluebook, hướng 1300–1400. Thi học kì 2 lớp 11.', q: { ielts: [5, 60], sat: [4, 50], toan: [3, 50], ly: [3, 45] }, ms: ['Mỗi tháng 1 bài thử ' + lk('Bluebook', 'bb') + ' (3, 4, 5/2027) → ghi vào ' + lk('Process', '#process'), 'Mỗi tuần 1 full test IELTS → ghi vào ' + lk('Process', '#process'), 'Chọn ngày thi IELTS cuối hè và đặt chỗ sớm'] },
  { id: 3, n: 'Hè bứt phá', a: '2027-06-01', b: '2027-08-31', goal: 'Thi IELTS lần 1 cuối hè, mục tiêu 8.0+ (đặt chỗ thi trên máy của British Council hoặc IDP sớm). Từ 6.0 lên 8.5 là bước nhảy lớn — nếu lần 1 chưa đạt 8.5 thì thi lại trong tháng 10–11/2027. SAT: mỗi tuần 1 bài thử full, hướng 1450+. Học trước Toán 12 và Lý 12.', q: { ielts: [6, 60], sat: [5, 60], toan: [4, 60], ly: [3, 60] }, ms: ['Thi IELTS lần 1 (cuối tháng 8/2027)', 'Đăng ký SAT đợt tháng 10/2027 trên College Board (xem hạn đăng ký trên trang chính thức)', 'Mỗi tuần 1 bài thử full trên ' + lk('Bluebook', 'bb')], tk: { ielts: ['Full test Listening + Reading bấm giờ thật (' + lk('British Council', 'bc') + ' / ' + lk('IDP', 'idp') + ' / Cambridge IELTS) → chữa kỹ', 'Writing Task 1 + Task 2 trong 60 phút → tự chấm theo ' + lk('band descriptors', 'bd'), 'Speaking mock Part 1–3 (ghi âm 11–14 phút) → sửa lỗi phát âm, từ nối', 'Đọc 1 bài báo học thuật (The Economist/Guardian) → tóm tắt 120 từ', 'Ôn từ đến hạn trong ' + lk('Vocabulary', '#tuvung') + ' + 20 collocation chủ đề hay ra', 'Chữa lại các câu sai của tuần, ghi lỗi lặp lại'] } },
  { id: 4, n: 'SAT & lớp 12', a: '2027-09-01', b: '2027-12-15', goal: 'Thi SAT (ngày dự kiến 09/10, 06/11, 04/12/2027), mục tiêu 1500+ — thi lần 1 tháng 10, còn 2 đợt để thi lại. Thi lại IELTS nếu chưa đạt 8.5. Lớp 12 học kì 1. Làm quen cấu trúc HSA.', q: { sat: [5, 60], ielts: [2, 45], toan: [4, 60], ly: [3, 60], hsa: [2, 60] }, ms: ['Thi SAT lần 1 (09/10/2027, dự kiến)', 'Thi lại IELTS nếu chưa đạt 8.5', 'Làm ' + lk('đề tham khảo HSA', 'hsa') + ' lần đầu để biết điểm xuất phát'], tk: { sat: [lk('Bài thử full-length trên Bluebook', 'bb') + ' (2 giờ 14 phút) → chấm, phân loại lỗi', 'Chữa bài thử: làm lại mọi câu sai không xem đáp án', 'Math: 20 câu khó (Advanced Math / Problem-Solving) từ ' + lk('Question Bank', 'qb') + ' + ' + lk('Desmos', 'desmos'), 'R&W: 2 bộ 27 câu từ ' + lk('Question Bank', 'qb') + ' → ghi lỗi theo domain', lk('Khan Academy', 'ka') + ': luyện kỹ năng có tỉ lệ sai cao nhất'] } },
  { id: 5, n: 'HSA', a: '2027-12-16', b: '2028-05-24', goal: 'Ôn đủ 3 phần HSA, thi 1–2 lượt trong tháng 3–5/2028 (2 lượt cách nhau ít nhất 28 ngày), mục tiêu 130+/150. Song song ôn A01 cho thi tốt nghiệp.', q: { hsa: [4, 60], toan: [4, 60], ly: [3, 60], anh: [2, 45] }, ms: ['Đăng ký thi HSA trên ' + lk('hsa.edu.vn', 'hsaweb'), 'Thi HSA lượt 1', 'Thi HSA lượt 2 nếu cần (cách lượt 1 ít nhất 28 ngày)'] },
  { id: 6, n: 'Nước rút THPT A01', a: '2028-05-25', b: '2028-06-12', goal: 'Toán – Vật lý – Tiếng Anh theo cấu trúc đề tốt nghiệp, mỗi ngày ít nhất 1 đề. Thi dự kiến 11–12/6/2028.', q: { toan: [6, 60], ly: [5, 60], anh: [3, 45] }, ms: ['Làm lại ' + lk('đề tham khảo Bộ GD&ĐT', 'moet') + ' cả 3 môn Toán, Vật lý, Tiếng Anh', 'Kiểm tra giấy báo dự thi và điểm thi'], tk: { toan: ['Đề Toán tốt nghiệp 90 phút (' + lk('đề tham khảo Bộ GD&ĐT', 'moet') + ' / ' + lk('Luyện đề', '#toan-thi') + ') → chấm theo thang 2025 → chữa', 'Ôn lại 1 phần yếu trong ' + lk('Phần yếu', '#phanyeu')], ly: ['Đề Vật lý tốt nghiệp 50 phút (' + lk('đề tham khảo Bộ GD&ĐT', 'moet') + ' / ' + lk('Phòng thi', '#ly-thi') + ') → chấm → chữa', 'Ôn công thức 1 chương (' + lk('Vật lý', '#ly') + ') + mô phỏng'], anh: ['Đề Tiếng Anh tốt nghiệp 40 câu / 50 phút (' + lk('đề tham khảo Bộ GD&ĐT', 'moet') + ') → chữa'] } }
];
const TK = {
  ielts: ['Đọc 2 bài mẫu band 8+ cùng chủ đề (' + lk('DOL Tự Học', 'dol') + ' / ' + lk('IELTS Fighter', 'fighter') + ') → ghi 10 cụm hay vào ' + lk('Vocabulary', '#tuvung'), 'Listening: 1 section (' + lk('British Council', 'bc') + ' hoặc Cambridge IELTS) → chép chính tả các câu sai', 'Reading: 1 passage bấm giờ 20 phút (' + lk('IDP', 'idp') + ') → ghi 10 từ/cụm hay vào ' + lk('Vocabulary', '#tuvung'), 'Writing Task 2: dàn ý 2 đề, viết hoàn chỉnh 1 đoạn thân bài → đối chiếu ' + lk('band descriptors', 'bd'), 'Speaking Part 1–2: 3 câu hỏi + 1 cue card, ghi âm rồi nghe lại (' + lk('IELTS Ready', 'ready') + ')', 'Từ vựng theo chủ đề: 15 từ mới vào ' + lk('Vocabulary', '#tuvung') + ' + ' + lk('Vocab check', '#kiemtra'), 'Writing Task 1: 1 biểu đồ (20 phút) → tự chấm theo ' + lk('band descriptors', 'bd'), 'Reading: full 3 passages, 60 phút (' + lk('đề Academic British Council', 'bc') + ') → phân loại lỗi theo dạng câu', 'Listening: full test 4 phần (' + lk('IDP', 'idp') + ') → nghe lại phần sai với transcript'],
  sat: ['R&W: 1 bộ 27 câu / 32 phút (bằng 1 module) từ ' + lk('Question Bank', 'qb') + ' → chữa', 'Math: 1 bộ 22 câu / 35 phút từ ' + lk('Question Bank', 'qb') + ', dùng ' + lk('Desmos', 'desmos') + ' → chữa', lk('Khan Academy — Official Digital SAT Prep', 'ka') + ': luyện 1 kỹ năng yếu nhất', 'R&W – Standard English Conventions: 20 câu (' + lk('Question Bank', 'qb') + ') — dấu câu, hòa hợp chủ – vị', 'Math – Advanced Math: 15 câu, tập giải bằng ' + lk('Desmos', 'desmos'), lk('Question of the Day', 'qotd') + ' + 15 từ học thuật SAT vào ' + lk('Vocabulary', '#tuvung')],
  toan: ['Ôn công thức + lưu ý chương đang học trên lớp (' + lk('Toán', '#toan') + ') → làm bộ bài của chương', '10 câu trắc nghiệm + 2 câu trả lời ngắn chương đang học, bấm giờ', 'Luyện đề rút gọn (' + lk('Luyện đề', '#toan-thi') + ') → ghi câu sai vào ' + lk('Phần yếu', '#phanyeu'), 'Ôn 1 phần yếu (' + lk('Phần yếu', '#phanyeu') + '): xem lại công thức, làm lại bài, tạo bài mới'],
  ly: ['Ôn công thức chương đang học (' + lk('Vật lý', '#ly') + ') + 1 mô phỏng liên quan', '8 câu trắc nghiệm + 1 câu đúng/sai chương đang học', lk('Phòng thi Vật lý', '#ly-thi') + ' (mã đề) → xem lời giải, ghi lỗi sai'],
  hsa: ['HSA – Toán học & xử lý số liệu: 25 câu (≈37 phút) theo ' + lk('đề tham khảo HSA', 'hsa'), 'HSA – Văn học – Ngôn ngữ: 25 câu (≈30 phút) theo ' + lk('đề tham khảo HSA', 'hsa'), 'HSA – phần 3 (Khoa học hoặc Tiếng Anh): 25 câu (≈30 phút)', 'Đề HSA full 195 phút (' + lk('đề tham khảo ĐHQGHN', 'hsa') + ', cuối tuần) → chữa, thống kê lỗi'],
  anh: ['Đề Tiếng Anh tốt nghiệp: 40 câu / 50 phút (' + lk('đề tham khảo Bộ GD&ĐT', 'moet') + ') → chữa', 'Ngữ pháp trọng tâm THPT: 30 câu + ghi lỗi'],
  khac: ['Tự học']
};
const LRE = /\[([^\]]+)\]\(((?:https:\/\/|#)[^)\s]+)\)/g;
function rich(s) {
  s = String(s ?? ''); let out = '', i = 0, m; LRE.lastIndex = 0;
  while ((m = LRE.exec(s))) { out += esc(s.slice(i, m.index)); const u = m[2], ext = u[0] !== '#'; out += '<a class="lk" href="' + esc(u) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(m[1]) + '</a>'; i = LRE.lastIndex; }
  return out + esc(s.slice(i));
}
const plain = s => String(s ?? '').replace(LRE, '$1');
const hasLk = s => /\[[^\]]+\]\((?:https:\/\/|#)/.test(String(s || ''));
const DWIN = { 1: [['19:30', '22:30']], 2: [['19:30', '22:30']], 3: [['19:30', '22:30']], 4: [['19:30', '22:30']], 5: [['19:30', '22:30']], 6: [['08:00', '11:00'], ['14:00', '17:00'], ['19:30', '22:00']], 0: [['08:00', '11:00'], ['14:00', '17:00']] };
const BUF = 10, WK0 = '2026-11-30';
const BASE = { d: '2026-12-04', t: 'IELTS ≈ 6.0 (lớp chuyên Anh) · SAT: chưa làm bài nào · ĐGNL HSA: chưa làm bài nào' };
const BUOI = [['sang', 'Sáng', '07:00', '08:00'], ['trua', 'Trưa', '11:30', '12:30'], ['chieu', 'Chiều', '14:00', '15:00'], ['toi', 'Tối', '19:30', '20:30']];
const IV = [1, 2, 4, 7, 15, 30, 60];

// ---------- kho dữ liệu
const DEF = () => ({ v: 1, tt: {}, ttd: {}, rm: { win: null, q: {}, done: {} }, pomo: { focus: 25, short: 5, long: 15, every: 4, auto: false, sound: true }, plog: {}, ex: { tg: {}, cus: [] }, sites: [], weak: [], scores: [], vq: [], vsec: [], wfold: [], wtags: null, tasks: [], prog: [], ci: {}, nfold: [], sk: null, ttypes: [], psub: [], pwh: null, set: { pop: 45, auto: true } });
function normSt(d) { const o = Object.assign(DEF(), d || {}); const D = DEF(); for (const k of ['rm', 'pomo', 'ex', 'set']) o[k] = Object.assign(D[k], o[k] || {}); return o; }
const S = { mode: 'init', st: DEF(), voc: {}, dirty: 0, last: '', busy: false, ai: null };
const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
function onErr(e) {
  console.warn('LvgnStu save', e);
  if (e && e.code === 'quota_exceeded') toast('Kho dữ liệu đã đầy — hãy xoá bớt dữ liệu cũ.');
  else if (e && (e.code === 'not_granted' || e.code === 'revoked')) toast('Không lưu được lên kho — dữ liệu chỉ còn trên trang này.');
  else toast('Chưa lưu được, sẽ thử lại ở lần thay đổi sau.');
}
let mt = null, mchain = Promise.resolve();
function save() { S.dirty++; clearTimeout(mt); mt = setTimeout(flush, 700); }
function flush() {
  clearTimeout(mt); mt = null; const snap = clone(S.st);
  mchain = mchain.then(async () => {
    if (S.mode === 'db') { await S.mref.set(snap); S.last = JSON.stringify(snap); } else LS.set('lv_main', snap);
  }).catch(onErr).finally(() => { if (!mt) S.dirty = 0; });
}
const vch = {}; let vpend = 0;
function saveDay(k) {
  vpend++; const words = clone(S.voc[k] || []);
  vch[k] = (vch[k] || Promise.resolve()).then(async () => {
    if (S.mode === 'db') { const r = S.vref.doc('d' + k); if (words.length) await r.set({ k, words }); else await r.delete(); }
    else LS.set('lv_voc', S.voc);
  }).catch(onErr).finally(() => { vpend--; });
}
function allW() { return Object.values(S.voc).flat(); }
function findW(id) { for (const k in S.voc) { const w = S.voc[k].find(x => x.id === id); if (w) return w; } return null; }
function prune() {
  if (!S.st.rm.cfrom) { S.st.rm.cfrom = today(); save(); }
  const lim = addD(today(), -90);
  for (const o of [S.st.ttd, S.st.rm.done]) for (const k of Object.keys(o)) if (k < lim) delete o[k];
  const lim2 = addD(today(), -800); for (const k of Object.keys(S.st.plog)) if (k < lim2) delete S.st.plog[k];
  // chi tiết việc từng phiên chỉ giữ 120 ngày gần nhất (tổng phút theo môn vẫn giữ) để kho không quá nặng
  const lim3 = addD(today(), -120); for (const k of Object.keys(S.st.plog)) if (k < lim3 && S.st.plog[k] && S.st.plog[k].s) delete S.st.plog[k].s;
}
function listen() {
  try {
    S.mref.onSnapshot(s => {
      if (!s.exists || s.metadata.hasPendingWrites || S.dirty) return;
      const str = JSON.stringify(s.data()); if (str === S.last) return;
      S.last = str; S.st = normSt(JSON.parse(str)); soft();
    }, () => {});
    S.vref.limit(1000).onSnapshot(q => {
      if (q.metadata.hasPendingWrites || vpend) return;
      const nv = {}; q.docs.forEach(x => { const d = x.data(); if (d && d.k) nv[d.k] = d.words || []; });
      const canon = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); if (canon(nv) === canon(S.voc)) return; const str = JSON.stringify(nv);
      S.voc = JSON.parse(str); soft();
    }, () => {});
  } catch (e) {}
}
function soft() { const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; if (S.busy || modalEl) return; route(true); }

// ---------- điều hướng
const R = {}, PRE = [];
const reg = (n, f) => { R[n] = f; };
const regPre = (p, f) => { PRE.push([p, f]); };
let cleanup = null;
function route(isSoft) {
  const k = location.hash.slice(1) || 'home';
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  let fn = R[k], arg = null;
  if (!fn) for (const [p, f] of PRE) if (k.startsWith(p)) { fn = f; arg = k.slice(p.length); break; }
  if (!fn) fn = R.home;
  let best = null;
  $$('#nav a').forEach(a => { const h = a.getAttribute('href').slice(1); if ((k === h || k.startsWith(h + '-')) && (!best || h.length > best.h.length)) best = { a, h }; a.classList.remove('on'); });
  if (best) best.a.classList.add('on');
  if (!isSoft) window.scrollTo(0, 0);
  S.busy = false;
  const v = $('#view');
  try { const r = fn(v, arg); if (typeof r === 'function') cleanup = r; }
  catch (e) { console.error(e); v.innerHTML = '<div class="card"><h2>Có lỗi khi mở trang này</h2><p class="mut">' + esc(e.message) + '</p></div>'; }
}
window.addEventListener('hashchange', () => route());

// ---------- dùng chung
const chipSJ = s => '<span class="chip"><span class="dot" style="background:' + (SJ[s] || SJ.khac)[1] + '"></span>' + esc((SJ[s] || SJ.khac)[0]) + '</span>';
function cdText(d) { const n = dd(today(), d); return n > 1 ? n + ' ngày' : n === 1 ? 'Ngày mai' : n === 0 ? 'Hôm nay' : 'Đã qua ' + (-n) + ' ngày'; }
function phaseOf(t) { return PH.find(p => t >= p.a && t <= p.b) || null; }
function examList(g) {
  const base = EX.filter(e => !g || e.g === g).map(e => Object.assign({ key: e.g + '|' + e.d }, e));
  const cus = (S.st.ex.cus || []).filter(e => !g || e.g === g).map(e => Object.assign({ key: e.g + '|' + e.d + '|' + e.id, st: 'me' }, e));
  return base.concat(cus).sort((a, b) => a.d < b.d ? -1 : 1);
}
function target(g) {
  const t = today(), tg = S.st.ex.tg[g];
  if (tg && tg >= t) return examList(g).find(e => e.d === tg) || { g, d: tg, st: 'me' };
  if (DEFT[g] && DEFT[g] >= t) return examList(g).find(e => e.d === DEFT[g]);
  return examList(g).find(e => e.d >= t) || null;
}
function cdCards() {
  return ['ielts', 'sat', 'hsa', 'thpt'].map(g => {
    const e = target(g), G = GOAL[g];
    if (!e) return '<a class="cd" href="#lichthi" style="--k:' + G[2] + ';text-decoration:none;color:inherit"><div class="l">' + G[0] + '</div><div class="n" style="font-size:24px;margin:10px 0 6px">Chưa đặt ngày</div><div class="d">' + G[1] + ' · bấm để chọn ngày thi</div></a>';
    const n = dd(today(), e.d);
    return '<div class="cd" style="--k:' + G[2] + '"><div class="l">' + G[0] + '</div><div class="row" style="align-items:baseline;gap:6px;margin:6px 0 4px"><span class="n">' + (n > 0 ? n : n === 0 ? '0' : '—') + '</span><span class="mut" style="font-weight:700">' + (n === 0 ? 'hôm nay' : 'ngày') + '</span></div><div class="d">' + WS[pd(e.d).getDay()] + ' ' + fd(e.d) + ' · ' + ST[e.st || 'me'][0] + '</div><div class="d">' + G[1] + '</div></div>';
  }).join('');
}

// ---------- lộ trình
function quota(ph) { const o = {}, ov = (S.st.rm.q || {})[ph.id] || {}; for (const k in ph.q) o[k] = ov[k] || ph.q[k]; for (const k in ov) if (!o[k]) o[k] = ov[k]; return o; }
function wins(dow) { const w = S.st.rm.win || DWIN; return (w[dow] || []).map(([a, b]) => [t2m(a), t2m(b)]).filter(x => x[0] != null && x[1] != null && x[1] > x[0]); }
// ---------- thi học kì: S.st.hk = [{ id, ky, d, m, a, b }] — ngày thi, môn, giờ thi
const hkL = () => Array.isArray(S.st.hk) ? S.st.hk : (S.st.hk = []);
const hkSet = () => Object.assign({ days: 14, len: 60 }, S.st.hkset || {});
const hkOn = d => hkL().filter(e => e.d === d && e.m);
// giờ bận theo NGÀY cụ thể (giờ thi học kì + lịch Google Calendar), tính bằng phút
function busyOn(date) {
  const L = [];
  for (const e of hkOn(date)) { const a = t2m(e.a), b = t2m(e.b); if (a != null && b != null && b > a) L.push([a, b]); }
  const G = window.LVGCAL ? window.LVGCAL.busy(date) : []; for (const x of G) if (!x.allDay && x.e > x.s) L.push([x.s, x.e]);
  return L;
}
function freeSlots(dow, date) {
  let fr = wins(dow);
  const blocks = (S.st.tt[dow] || []).filter(r => r.a && r.b).map(r => [t2m(r.a), t2m(r.b)]).concat(date ? busyOn(date) : []);
  for (const [a0, b0] of blocks) {
    if (a0 == null || b0 == null) continue; const a = a0 - BUF, b = b0 + BUF; const nx = [];
    for (const [x, y] of fr) { if (b <= x || a >= y) nx.push([x, y]); else { if (a > x) nx.push([x, a]); if (b < y) nx.push([b, y]); } }
    fr = nx;
  }
  return fr.filter(([x, y]) => y - x >= 20);
}
// việc ôn thi HK theo số ngày còn lại
function hkTask(e, r, i) {
  const m = e.m, du = t2m(e.b) - t2m(e.a);
  if (r <= 1) return 'Ôn nhẹ ' + m + ': đọc lại đề cương, công thức, lỗi sai đã ghi · chuẩn bị đồ dùng thi, ngủ sớm';
  if (r <= 3) return ['Ôn đề cương ' + m + ': học thuộc phần cần nhớ, tự trả lời câu hỏi không nhìn vở', 'Làm lại các câu đã sai môn ' + m + ' trong các đề vừa luyện', 'Làm nhanh 1 đề ' + m + ' (bấm giờ' + (du > 0 ? ' ' + du + ' phút' : '') + ') → chữa ngay'][i % 3];
  if (r <= 7) return ['Làm 1 đề kiểm tra học kì ' + m + ' các năm trước (bấm giờ' + (du > 0 ? ' ' + du + ' phút' : '') + ') → chữa kỹ, ghi lỗi sai', 'Ôn dạng bài còn yếu môn ' + m + ' (từ lỗi sai trong đề đã làm) + làm thêm bài tương tự'][i % 2];
  return ['Lập đề cương ' + m + ': liệt kê các bài/chương thi, hệ thống lý thuyết và công thức', 'Làm bài tập SGK / sách bài tập ' + m + ' các chương thi, đánh dấu dạng còn yếu', 'Ôn lý thuyết 1–2 chương ' + m + ' + làm bài tập vận dụng'][i % 3];
}
function tasksFor(ph, s) { return (ph.tk && ph.tk[s]) || TK[s] || TK.khac; }
function planRaw(mon) {
  const ph = phaseOf(addD(mon, 3)) || phaseOf(mon) || phaseOf(addD(mon, 6));
  const res = { mon, ph, days: {}, un: [] };
  for (let i = 0; i < 7; i++) res.days[addD(mon, i)] = [];
  if (!ph) return res;
  const R0 = PH[0].a, R1 = PH[PH.length - 1].b, act = Object.keys(res.days).filter(d => d >= R0 && d <= R1).length;
  const q = clone(quota(ph)); if (act < 7) for (const k in q) q[k][0] = Math.ceil(q[k][0] * act / 7);
  // tuần có ôn thi học kì: giảm bớt số buổi các môn khác để ưu tiên ôn thi
  const HS = hkSet(), HX = hkL().filter(e => e.d && e.m), hkDay = d => HX.filter(e => e.d > d && dd(d, e.d) <= HS.days).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.a || '') < (b.a || '') ? -1 : 1);
  const nHK = Object.keys(res.days).filter(d => hkDay(d).length || hkOn(d).length).length;
  if (nHK) { const f = Math.max(0.25, 1 - 0.75 * nHK / 7); for (const k in q) q[k][0] = Math.round(q[k][0] * f); }
  const subs = Object.keys(q).filter(k => q[k][0] > 0);
  const mx = Math.max(0, ...subs.map(k => q[k][0])), list = [];
  for (let i = 0; i < mx; i++) for (const k of subs) if (i < q[k][0]) list.push({ s: k, len: q[k][1], i });
  const slots = {}; for (const d in res.days) slots[d] = d >= R0 && d <= R1 ? freeSlots(pd(d).getDay(), d) : [];
  // 1) xếp phiên ôn thi học kì trước (ưu tiên)
  for (const d in res.days) {
    const U = hkDay(d); if (!U.length) continue;
    if (!(d >= R0 && d <= R1)) slots[d] = freeSlots(pd(d).getDay(), d);
    const r0 = dd(d, U[0].d), near = r0 <= 1 ? U.filter(e => e.d === U[0].d) : U;
    const n = r0 <= 2 ? 3 : r0 <= 6 ? 2 : 1, off = Math.max(0, dd(WK0, d));
    for (let i = 0; i < n; i++) {
      const e = near[(i + (r0 <= 2 ? 0 : off)) % near.length], sl = slots[d];
      let len = HS.len, j = sl.findIndex(([x, y]) => y - x >= len);
      if (j < 0) { len = 45; j = sl.findIndex(([x, y]) => y - x >= len); } if (j < 0) break;
      const [x, y] = sl[j]; sl[j] = [x + len + BUF, y]; if (sl[j][1] - sl[j][0] < 20) sl.splice(j, 1);
      const r = dd(d, e.d);
      res.days[d].push({ k: 'hk-' + e.id + '-' + i, s: 'hk', title: 'Ôn thi HK · ' + e.m, a: m2t(x), b: m2t(x + len), task: 'Ôn thi học kì ' + e.m + ' (thi ' + fds(e.d) + ', còn ' + r + ' ngày): ' + hkTask(e, r, off + i) });
    }
  }
  // ngày thi: không xếp phiên thường
  for (const d in res.days) if (hkOn(d).length || !(d >= R0 && d <= R1)) slots[d] = [];
  const tot = sl => sl.reduce((s, [x, y]) => s + y - x, 0);
  const wi = Math.max(0, Math.floor(dd(WK0, mon) / 7));
  for (const it of list) {
    const ds = Object.keys(slots).sort((a, b) => {
      const ca = res.days[a].filter(x => x.s === it.s).length, cb = res.days[b].filter(x => x.s === it.s).length;
      return ca - cb || res.days[a].length - res.days[b].length || tot(slots[b]) - tot(slots[a]) || (a < b ? -1 : 1);
    });
    let ok = false;
    for (const d of ds) {
      const sl = slots[d], j = sl.findIndex(([x, y]) => y - x >= it.len); if (j < 0) continue;
      const [x, y] = sl[j]; sl[j] = [x + it.len + BUF, y]; if (sl[j][1] - sl[j][0] < 20) sl.splice(j, 1);
      const tl = tasksFor(ph, it.s);
      res.days[d].push({ k: it.s + '-' + it.i, s: it.s, a: m2t(x), b: m2t(x + it.len), task: tl[(wi * q[it.s][0] + it.i) % tl.length] });
      ok = true; break;
    }
    if (!ok) res.un.push(it);
  }
  for (const d in res.days) res.days[d].sort((a, b) => a.a < b.a ? -1 : 1);
  res.free = slots;
  return res;
}
// ---------- phiên chưa hoàn thành → tự dời sang hôm nay / các ngày sau (không bỏ qua)
const CARRY_DAYS = 14, CARRY_MAX = 2; // xét các phiên trễ trong 14 ngày gần nhất; mỗi ngày nhận tối đa 2 phiên bù
const isDone = (d, k) => !!((S.st.rm.done[d] || {})[k]);
function backlog(t) {
  const from = [S.st.rm.cfrom || t, addD(t, -CARRY_DAYS)].sort()[1], L = [], cache = {};
  for (let d = from; d < t; d = addD(d, 1)) {
    const mon = monday(d), wp = cache[mon] || (cache[mon] = planRaw(mon));
    for (const x of (wp.days[d] || [])) {
      if (isDone(d, x.k)) continue;
      if (x.s === 'hk') { const e = hkL().find(o => x.k.startsWith('hk-' + o.id + '-')); if (!e || e.d <= t) continue; }
      L.push(Object.assign({}, x, { od: d, ok: x.k }));
    }
  }
  return L;
}
function weekPlan(mon) {
  const res = planRaw(mon), t = today(), end = addD(mon, 6);
  res.moved = {}; res.debt = 0;
  if (end < t) return res;
  const B = backlog(t); if (!B.length) return res;
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes() + 5;
  const days = Object.keys(res.days).filter(d => d >= t);
  for (const it of B) {
    const len = t2m(it.b) - t2m(it.a); let put = false;
    for (const d of days) {
      if (res.days[d].filter(x => x.od).length >= CARRY_MAX) continue;
      let fr = (res.free[d] || []).map(x => x.slice()); if (d === t) fr = fr.map(([x, y]) => [Math.max(x, nowM), y]);
      let a = null; const j = fr.findIndex(([x, y]) => y - x >= len);
      if (j >= 0) { a = fr[j][0]; res.free[d] = (res.free[d] || []).map(([x, y]) => x <= a && a + len <= y ? [a + len + BUF, y] : [x, y]).filter(([x, y]) => y - x >= 20); }
      else {
        // hết giờ trống: thay phiên thường muộn nhất trong ngày (phiên bị thay sẽ được dời tiếp vào ngày sau)
        const cand = res.days[d].filter(x => !x.od && x.s !== 'hk' && t2m(x.b) - t2m(x.a) >= len && (d !== t || t2m(x.a) >= nowM)).pop();
        if (!cand) continue;
        res.days[d] = res.days[d].filter(x => x !== cand); a = t2m(cand.a);
      }
      res.days[d].push(Object.assign({}, it, { k: 'cf-' + it.od + '-' + it.ok, a: m2t(a), b: m2t(a + len), task: '↻ Bù phiên ' + WS[pd(it.od).getDay()] + ' ' + fds(it.od) + ': ' + it.task }));
      res.days[d].sort((x, y) => x.a < y.a ? -1 : 1);
      res.moved[it.od + '|' + it.ok] = d; put = true; break;
    }
    if (!put) res.debt++;
  }
  return res;
}
function daySched(t) {
  const dow = pd(t).getDay(), out = [];
  for (const r of (S.st.tt[dow] || [])) out.push({ kind: 'tt', id: r.id, a: r.a || '', b: r.b || '', title: r.c || '(chưa ghi nội dung)', tasks: String(r.t || '').split('\n').map(s => s.trim()).filter(Boolean), bu: r.bu });
  const wp = weekPlan(monday(t));
  for (const s of (wp.days[t] || [])) out.push({ kind: 'rm', id: s.k, od: s.od, ok: s.ok, a: s.a, b: s.b, s: s.s, title: s.title || SJ[s.s][0], tasks: [s.task] });
  for (const e of hkOn(t)) out.push({ kind: 'ex', id: 'ex-' + e.id, a: e.a || '', b: e.b || '', title: 'Thi học kì · ' + e.m + (e.ky ? ' (' + e.ky + ')' : ''), tasks: [] });
  if (window.LVGCAL) for (const x of window.LVGCAL.busy(t)) out.push({ kind: 'gc', id: 'gc-' + x.id, a: x.allDay ? '' : m2t(x.s), b: x.allDay ? '' : m2t(Math.min(x.e, 1439)), title: x.t, tasks: [], allDay: x.allDay });
  return out.sort((x, y) => (x.a || '99') < (y.a || '99') ? -1 : 1);
}
function schedHTML(items, t) {
  if (!items.length) return '<div class="empty" style="margin-top:12px">Hôm nay chưa có lịch. <a href="#tkb">Điền Nai\'s</a> — lộ trình sẽ tự xếp vào giờ trống.</div>';
  const dn = S.st.ttd[t] || {}, rd = S.st.rm.done[t] || {};
  return '<ul class="sched">' + items.map(it => {
    if (it.kind === 'ex') return '<li class="rm" style="--k:var(--bad)"><div class="t">' + esc(it.a) + '<small>' + esc(it.b) + '</small></div><div><div class="who" style="color:var(--bad)">Thi học kì</div><div class="ct" style="font-weight:800">' + esc(it.title) + '</div></div></li>';
    if (it.kind === 'gc') return '<li class="gcl"><div class="t">' + (it.allDay ? 'Cả ngày' : esc(it.a) + '<small>' + esc(it.b) + '</small>') + '</div><div><div class="who mut">Google Calendar</div><div class="ct">' + esc(it.title) + '</div></div></li>';
    if (it.kind === 'rm') {
      const on = it.od ? isDone(it.od, it.ok) : !!rd[it.id];
      return '<li class="rm' + (on ? ' done' : '') + '" style="--k:' + SJ[it.s][1] + '"><div class="t">' + it.a + '<small>' + it.b + '</small></div><div><div class="who" style="color:' + SJ[it.s][1] + '">Lộ trình · ' + esc(it.title) + (it.od ? ' · học bù' : '') + '</div><label class="tk ct"><input type="checkbox" data-rm="' + esc(it.ok || it.id) + '"' + (it.od ? ' data-rmd="' + it.od + '"' : '') + (on ? ' checked' : '') + '> <span>' + rich(it.tasks[0]) + '</span></label></div></li>';
    }
    const ds = dn[it.id] || [];
    return '<li><div class="t">' + (esc(it.a) || '—') + '<small>' + esc(it.b) + '</small></div><div><div class="ct" style="font-weight:800">' + esc(it.title) + '</div>' +
      it.tasks.map((x, i) => '<label class="tk"><input type="checkbox" data-tt="' + esc(it.id) + '" data-i="' + i + '"' + (ds.includes(i) ? ' checked' : '') + '> <span' + (ds.includes(i) ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + esc(x) + '</span></label>').join('') + '</div></li>';
  }).join('') + '</ul>';
}
function bindSched(root, t, rerender) {
  $$('[data-rm]', root).forEach(c => c.onchange = () => { const dk = c.dataset.rmd || t, o = S.st.rm.done[dk] || (S.st.rm.done[dk] = {}); if (c.checked) o[c.dataset.rm] = 1; else delete o[c.dataset.rm]; save(); rerender(); });
  $$('[data-tt]', root).forEach(c => c.onchange = () => { const o = S.st.ttd[t] || (S.st.ttd[t] = {}); const a = o[c.dataset.tt] || (o[c.dataset.tt] = []); const i = +c.dataset.i; const j = a.indexOf(i); if (c.checked && j < 0) a.push(i); if (!c.checked && j >= 0) a.splice(j, 1); save(); rerender(); });
}

// ---------- TRANG: Tổng quan
function homeTasks() {
  const L = (Array.isArray(S.st.tasks) ? S.st.tasks : []).filter(t => !t.done && t.q === 1).sort((a, b) => (a.d || '9999') < (b.d || '9999') ? -1 : 1);
  const od = (Array.isArray(S.st.tasks) ? S.st.tasks : []).filter(t => !t.done && t.d && t.d < today()).length;
  return '<section class="card"><div class="row"><h2 style="margin:0">Tasks · Làm ngay</h2><span class="sp"></span><a class="btn sm gh" href="#tasks">Mở Tasks</a></div>' + (L.length ? '<ul class="tkl" style="margin-top:8px">' + L.slice(0, 5).map(t => '<li class="tki"><span style="color:var(--bad)">●</span><a href="#tasks" class="tkt" style="text-decoration:none">' + esc(t.t) + '</a>' + (t.d ? '<span class="tdue" style="color:' + (t.d < today() ? 'var(--bad)' : 'var(--mut)') + '">' + (t.d < today() ? 'Quá hạn' : t.d === today() ? 'Hôm nay' : fds(t.d)) + '</span>' : '') + '</li>').join('') + '</ul>' + (L.length > 5 ? '<p class="xs mut" style="margin:6px 0 0">+ ' + (L.length - 5) + ' việc nữa</p>' : '') : '<p class="sm mut" style="margin:8px 0 0">Không có việc gấp và quan trọng nào.' + (od ? ' Có ' + od + ' việc quá hạn ở các ô khác.' : '') + '</p>') + '</section>';
}
function greet() { const h = new Date().getHours(); return (h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối') + ', Lvgn'; }
reg('home', v => {
  const t = today(), ph = phaseOf(t), ws = allW().filter(w => String(w.w || '').trim()), due = ws.filter(w => isDue(w) && w.vi).length, mem = ws.filter(w => w.mem).length, addT = new Set(ws.filter(w => w.d === t).map(w => w.id)).size;
  const pl = S.st.plog[t] || { n: 0, m: {} }, pm = Object.values(pl.m).reduce((a, b) => a + b, 0);
  const draw = () => {
    v.innerHTML = '<div class="top"><div><h1>' + greet() + '</h1><p class="sub">' + WD[pd(t).getDay()] + ', ' + fd(t) + (ph ? ' · Giai đoạn ' + ph.id + ': ' + esc(ph.n) : '') + '</p></div><div class="row"><a class="btn" href="#pomodoro">Bắt đầu Pomodoro</a><a class="btn gh" href="#tuvung">Thêm từ mới</a></div></div>' +
      '<div class="cds">' + cdCards() + '</div>' +
      '<div class="grid g21" style="margin-top:16px"><section class="card"><div class="row"><h2 style="margin:0">Hôm nay</h2><span class="sp"></span><a class="btn sm gh" href="#lotrinh">Lộ trình tuần</a><a class="btn sm gh" href="#tkb">Mở Nai\'s</a></div>' + schedHTML(daySched(t), t) + '</section>' +
      '<div><section class="card"><h2>Từ vựng</h2><div class="grid g3" style="text-align:center"><div><div class="score" style="font-size:36px">' + due + '</div><div class="xs mut">đến hạn ôn</div></div><div><div class="score" style="font-size:36px">' + addT + '</div><div class="xs mut">ghi hôm nay</div></div><div><div class="score" style="font-size:36px">' + mem + '/' + ws.length + '</div><div class="xs mut">đã thuộc</div></div></div><div class="row" style="margin-top:14px"><button class="btn sm" id="hrev"' + (due ? '' : ' disabled') + '>Ôn ' + due + ' từ đến hạn</button><button class="btn sm gh" id="hpop"' + (ws.length ? '' : ' disabled') + '>Hỏi nhanh 1 từ</button><a class="btn sm gh" href="#kiemtra">Kiểm tra 10 từ</a></div></section>' +
      '<section class="card"><h2>Pomodoro hôm nay</h2><p style="margin:0"><b style="font-size:28px">' + pl.n + '</b> phiên · <b>' + pm + '</b> phút tập trung' + (window.LVPLAN ? ' · <a href="#process">Streak <b>' + window.LVPLAN.streak().cur + '</b> ngày</a>' : '') + '</p>' + (ph ? '<p class="sm mut" style="margin:10px 0 0">Mục tiêu giai đoạn: ' + esc(ph.goal) + '</p>' : '') + '</section>' + homeTasks() + '</div></div>';
    bindSched(v, t, draw);
    const hr = $('#hrev'); if (hr) hr.onclick = reviewDue;
    const hp = $('#hpop'); if (hp) hp.onclick = () => popWord(false);
  };
  draw();
});

// ---------- TRANG: Nai's — thời khóa biểu dạng lịch tuần + bảng tính
const buOf = a => { const m = t2m(a); return m == null || m < 660 ? 'sang' : m < 810 ? 'trua' : m < 1080 ? 'chieu' : 'toi'; };
const BUN = { sang: 'Sáng', trua: 'Trưa', chieu: 'Chiều', toi: 'Tối' };
const ECOL0 = ['', 'ielts', 'sat', 'toan', 'ly', 'hsa', 'anh'];
const ttys = () => Array.isArray(S.st.ttypes) ? S.st.ttypes : (S.st.ttypes = []);
const ECOLS = () => ECOL0.concat(ttys().map(x => x.id));
const ecol = k => k && SJ[k] ? SJ[k][1] : ((k && ttys().find(x => x.id === k)) || {}).c || 'var(--acc)';
const ecolN = k => k && SJ[k] ? SJ[k][0] : ((k && ttys().find(x => x.id === k)) || {}).n || 'Mặc định';
function hsl2hex(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); }
function hex2hsl(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [270, 55, 50]; const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = Math.round(h * 60); if (h < 0) h += 360; } return [h, Math.round(s * 100), Math.round(l * 100)]; }
// bảng tạo / sửa Type (dùng trong hộp thoại thêm lịch)
function typeEditor(box, ty, done, opt) {
  opt = opt || { list: ttys, keys: ECOLS, name: ecolN, pre: 't', set: L => { S.st.ttypes = L; }, uses: id => DOW.reduce((a, d) => a + (S.st.tt[d] || []).filter(r => r.col === id).length, 0), drop: id => DOW.forEach(d => (S.st.tt[d] || []).forEach(r => { if (r.col === id) r.col = ''; })), what: 'lịch', ph: 'Tên type, ví dụ: Học thêm, CLB, Thể thao' };
  let [h, sa, l] = ty ? hex2hsl(ty.c) : [Math.floor(Math.random() * 360), 60, 48]; if (sa < 25) sa = 60;
  box.hidden = false;
  box.innerHTML = '<div class="row" style="flex-wrap:nowrap"><span class="tysw" aria-hidden="true"></span><input id="tyn" maxlength="30" placeholder="' + esc(opt.ph) + '" value="' + esc(ty ? ty.n : '') + '" autocomplete="off"></div>' +
    '<label class="fld" style="margin-top:10px"><span class="f">Thanh màu</span><input type="range" class="hue" id="tyh" min="0" max="359" value="' + h + '" aria-label="Sắc màu"></label>' +
    '<label class="fld" style="margin-top:6px"><span class="f">Đậm – nhạt</span><input type="range" class="lig" id="tyl" min="28" max="72" value="' + l + '" aria-label="Độ sáng"></label>' +
    '<div class="row" style="margin-top:10px"><label class="sm row" style="gap:6px;margin:0">Chọn chính xác <input type="color" id="tyc" aria-label="Chọn màu chính xác"></label><span class="sp"></span>' + (ty ? '<button type="button" class="btn gh sm dn" id="tydel">Xoá</button>' : '') + '<button type="button" class="btn gh sm" id="tyx">Huỷ</button><button type="button" class="btn sm" id="tyok">' + (ty ? 'Lưu' : 'Thêm') + '</button></div>';
  const q = x => box.querySelector(x), sw = q('.tysw'), hu = q('#tyh'), li = q('#tyl'), cp = q('#tyc');
  const paintC = (fromPicker) => { if (!fromPicker) cp.value = hsl2hex(h, sa, l); sw.style.background = cp.value; li.style.setProperty('--h', h); li.style.setProperty('--s', sa + '%'); };
  hu.oninput = () => { h = +hu.value; paintC(); }; li.oninput = () => { l = +li.value; paintC(); };
  cp.oninput = () => { [h, sa, l] = hex2hsl(cp.value); hu.value = h; li.value = Math.max(28, Math.min(72, l)); paintC(true); };
  paintC(); setTimeout(() => q('#tyn').focus(), 20);
  q('#tyx').onclick = () => { box.hidden = true; box.innerHTML = ''; done(null); };
  const ok = () => { const n = q('#tyn').value.trim(); if (!n) { toast('Đặt tên cho type'); q('#tyn').focus(); return; } if (opt.keys().some(k => k !== (ty && ty.id) && norm(opt.name(k)) === norm(n))) { toast('Đã có tên này'); return; } if (ty) { ty.n = n; ty.c = cp.value; } else { ty = { id: opt.pre + uid(), n, c: cp.value }; opt.list().push(ty); } save(); box.hidden = true; box.innerHTML = ''; done(ty.id); };
  q('#tyok').onclick = ok; q('#tyn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
  const del = q('#tydel'); if (del) del.onclick = () => { const n = opt.uses(ty.id); if (n && !del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Bấm lần nữa: ' + n + ' ' + opt.what + ' sẽ về mặc định'; return; } opt.drop(ty.id); opt.set(opt.list().filter(x => x !== ty)); save(); box.hidden = true; box.innerHTML = ''; done(''); };
}
function pTime(s) {
  s = String(s || '').trim().toLowerCase().replace(/\s+/g, ''); if (!s) return null; let h, mi, m;
  if ((m = s.match(/^(\d{1,2})(?:[:.h](\d{1,2})?)?$/))) { h = +m[1]; mi = m[2] ? +m[2] : 0; }
  else if ((m = s.match(/^(\d{1,2})(\d{2})$/))) { h = +m[1]; mi = +m[2]; } else return null;
  if (h > 24 || mi > 59 || (h === 24 && mi)) return null; return h === 24 ? '23:59' : pad(h) + ':' + pad(mi);
}
const TT = { week: null, day: null, sf: 'all', sel: { id: 'new', c: 4 }, draft: null, sy: null, snap: null };
function rmSnap() { const wp = weekPlan(monday(today())), o = {}; for (const d in wp.days) for (const x of wp.days[d]) o[x.k] = d + ' ' + x.a; return { o, un: wp.un.length, n: Object.keys(o).length }; }
function rmDiff(a, b) { let n = 0; for (const k of new Set(Object.keys(a.o).concat(Object.keys(b.o)))) if (a.o[k] !== b.o[k]) n++; return n; }
function ttFind(id) { for (const d of DOW) { const r = (S.st.tt[d] || []).find(x => x.id === id); if (r) return { d, r }; } return null; }
const ttList = d => S.st.tt[d] || (S.st.tt[d] = []);
function lanes(items) {
  items.sort((x, y) => x.s - y.s || y.e - x.e); let cl = [], end = -1;
  const flush = () => { const n = Math.max(...cl.map(i => i.lane)) + 1; cl.forEach(i => { i.n = n; }); cl = []; };
  for (const it of items) { if (cl.length && it.s >= end) { flush(); end = -1; } const used = cl.filter(o => o.e > it.s).map(o => o.lane); let l = 0; while (used.includes(l)) l++; it.lane = l; cl.push(it); end = Math.max(end, it.e); }
  if (cl.length) flush(); return items;
}
function evDialog(init, after) {
  const ex = init.id ? ttFind(init.id) : null, days = new Set([init.d]); let col = init.col || '';
  modal('<h2>' + (ex ? 'Sửa lịch' : 'Thêm vào Nai\'s') + '</h2>' +
    '<label class="fld"><span class="f">Nội dung</span><input id="ec" value="' + esc(init.c) + '" placeholder="Ví dụ: Học trên lớp, Học thêm Toán…" autocomplete="off"></label>' +
    '<div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Bắt đầu</span><input id="ea" type="time" step="300" value="' + esc(init.a) + '"></label><label class="fld"><span class="f">Kết thúc</span><input id="eb" type="time" step="300" value="' + esc(init.b) + '"></label></div>' +
    '<div class="fld" style="margin-top:12px"><span class="f">' + (ex ? 'Thứ — bỏ chọn để chuyển ngày, chọn thêm để nhân bản' : 'Lặp vào các thứ') + '</span><div class="dchips">' + DOW.map(d => '<button type="button" class="dchip' + (days.has(d) ? ' on' : '') + '" data-dd="' + d + '" aria-pressed="' + days.has(d) + '">' + WS[d] + '</button>').join('') + '</div></div>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Nhiệm vụ cần làm (mỗi dòng 1 việc)</span><textarea id="et" rows="3" placeholder="Ví dụ: Làm bài 3 trang 45">' + esc(init.t) + '</textarea></label>' +
    '<div class="fld" style="margin-top:12px"><span class="f">Type</span><div class="dchips" id="etys"></div><div class="tyed" id="etyed" hidden></div></div>' +
    '<p class="note" id="ewarn" hidden></p>' +
    '<div class="row" style="margin-top:16px">' + (ex ? '<button class="btn gh dn" id="edel">Xoá</button>' : '') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="eok">Lưu</button></div>', m => {
    const warn = () => {
      const a = t2m($('#ea').value), b = t2m($('#eb').value), w = $('#ewarn'), L = [];
      if (a != null && b != null && b > a) for (const d of days) for (const r of (S.st.tt[d] || [])) { if (ex && r === ex.r) continue; const x = t2m(r.a), y = t2m(r.b); if (x != null && y != null && x < b && a < y) L.push(WS[d] + ' ' + r.a + '–' + r.b + ' ' + (r.c || '')); }
      w.hidden = !(L.length || (a != null && b != null && b <= a)); w.textContent = a != null && b != null && b <= a ? 'Giờ kết thúc phải sau giờ bắt đầu.' : 'Trùng giờ với: ' + L.join('; ');
    };
    m.querySelector('[data-x]').onclick = () => { closeModal(); after(); };
    $$('[data-dd]', m).forEach(b => b.onclick = () => { const d = +b.dataset.dd; days.has(d) ? days.delete(d) : days.add(d); b.classList.toggle('on', days.has(d)); b.setAttribute('aria-pressed', days.has(d)); warn(); });
    const tyBox = $('#etys', m), tyEd = $('#etyed', m);
    const drawTy = () => {
      if (col && !ECOLS().includes(col) && !SJ[col]) col = '';
      const L = ECOLS().concat(col && SJ[col] && !ECOL0.includes(col) ? [col] : []), cu = ttys().find(x => x.id === col);
      tyBox.innerHTML = L.map(k => '<button type="button" class="cchip' + (col === k ? ' on' : '') + '" data-col="' + esc(k) + '" style="--k:' + ecol(k) + '" aria-pressed="' + (col === k) + '"><i></i>' + esc(ecolN(k)) + '</button>').join('') + (cu ? '<button type="button" class="cchip ed2" id="etyfix">✎ Sửa “' + esc(cu.n) + '”</button>' : '') + '<button type="button" class="cchip add" id="etyadd">＋ Thêm</button>';
      $$('[data-col]', tyBox).forEach(b => b.onclick = () => { col = b.dataset.col; drawTy(); });
      $('#etyadd', tyBox).onclick = () => typeEditor(tyEd, null, id => { if (id) col = id; drawTy(); });
      const fx = $('#etyfix', tyBox); if (fx) fx.onclick = () => typeEditor(tyEd, cu, id => { if (id !== null) col = id; drawTy(); });
    };
    drawTy();
    $('#ea').oninput = $('#eb').oninput = warn; warn();
    const ok = () => {
      const a = $('#ea').value, b = $('#eb').value, c = $('#ec').value.trim(), t = $('#et').value.replace(/\s+$/, '');
      if (!a || !b) { toast('Cần giờ bắt đầu và kết thúc'); return; }
      if (t2m(b) <= t2m(a)) { toast('Giờ kết thúc phải sau giờ bắt đầu'); return; }
      if (!days.size) { toast('Chọn ít nhất 1 thứ'); return; }
      const base = { a, b, bu: buOf(a), c, t, col }; let keep = ex && !days.has(ex.d) ? ex.r.id : null;
      if (ex) { if (days.has(ex.d)) Object.assign(ex.r, base); else S.st.tt[ex.d] = ttList(ex.d).filter(x => x !== ex.r); }
      for (const d of days) { if (ex && d === ex.d) continue; ttList(d).push(Object.assign({ id: keep || uid() }, base)); keep = null; }
      save(); closeModal(); toast(ex ? 'Đã lưu' : 'Đã thêm vào ' + [...days].map(d => WS[d]).join(', ')); after();
    };
    $('#eok').onclick = ok; $('#ec').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    const del = $('#edel'); if (del) del.onclick = () => confirmBox('Xoá “' + (ex.r.c || 'lịch này') + '” (' + WS[ex.d] + ' ' + ex.r.a + '–' + ex.r.b + ')?', () => { S.st.tt[ex.d] = ttList(ex.d).filter(x => x !== ex.r); save(); after(); }, 'Xoá');
  });
}
function cpDialog(after) {
  let from = TT.day != null ? TT.day : new Date().getDay(); const to = new Set();
  modal('<h2>Sao chép lịch một ngày</h2><label class="fld"><span class="f">Chép từ</span><select id="cpf">' + DOW.map(d => '<option value="' + d + '"' + (d === from ? ' selected' : '') + '>' + WD[d] + ' (' + (S.st.tt[d] || []).length + ' mục)</option>').join('') + '</select></label><div class="fld" style="margin-top:12px"><span class="f">Sang các thứ (lịch cũ của các thứ này sẽ bị thay)</span><div class="dchips">' + DOW.map(d => '<button type="button" class="dchip" data-dd="' + d + '" aria-pressed="false">' + WS[d] + '</button>').join('') + '</div></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="cpok">Sao chép</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    $('#cpf').onchange = e => { from = +e.target.value; };
    $$('[data-dd]', m).forEach(b => b.onclick = () => { const d = +b.dataset.dd; to.has(d) ? to.delete(d) : to.add(d); b.classList.toggle('on', to.has(d)); b.setAttribute('aria-pressed', to.has(d)); });
    $('#cpok').onclick = () => { to.delete(from); if (!to.size) { toast('Chọn thứ cần chép sang'); return; } for (const d of to) S.st.tt[d] = clone(S.st.tt[from] || []).map(r => Object.assign(r, { id: uid() })); save(); closeModal(); toast('Đã sao chép sang ' + [...to].map(d => WS[d]).join(', ')); after(); };
  });
}
const TC = [
  { k: 'd', t: 'Thứ', w: 96, sel: 1 }, { k: 'a', t: 'Bắt đầu', w: 80, tm: 1 }, { k: 'b', t: 'Kết thúc', w: 80, tm: 1 },
  { k: 'bu', t: 'Buổi', w: 66, ro: 1 }, { k: 'c', t: 'Nội dung', w: 200 }, { k: 't', t: 'Nhiệm vụ (mỗi dòng 1 việc)', w: 260, ml: 1 }, { k: 'col', t: 'Type', w: 116, sel: 1 }
];
const tTxt = (d, r, k) => k === 'd' ? WD[d] : k === 'bu' ? (r.a ? BUN[buOf(r.a)] : '') : k === 't' ? String(r.t || '').split('\n').map(s => s.trim()).filter(Boolean).join(' · ') : k === 'col' ? ecolN(r.col) : String(r[k] || '');
const tCell = (d, r, k) => k === 'col' ? '<span class="cdot" style="--k:' + ecol(r.col) + '"></span>' + esc(ecolN(r.col)) : k === 'c' ? '<b>' + esc(r.c || '') + '</b>' : esc(tTxt(d, r, k));
// ---------- thi học kì: hộp thoại
function hkGroups() { const G = {}; for (const e of hkL()) (G[e.ky || 'Thi học kì'] = G[e.ky || 'Thi học kì'] || []).push(e); return Object.entries(G).map(([ky, L]) => ({ ky, L: L.sort((a, b) => (a.d + a.a) < (b.d + b.a) ? -1 : 1) })).sort((a, b) => a.L[0].d < b.L[0].d ? 1 : -1); }
function hkDialog(e0, after) {
  const ky0 = e0 ? (e0.ky || 'Thi học kì') : '', isNew = !e0;
  const rows = isNew ? [{ id: uid(), d: '', m: '', a: '07:30', b: '09:00' }] : hkL().filter(x => (x.ky || 'Thi học kì') === ky0).map(x => Object.assign({}, x)).sort((a, b) => (a.d + a.a) < (b.d + b.a) ? -1 : 1);
  const SUBJ = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lí', 'Hóa học', 'Sinh học', 'Lịch sử', 'Địa lí', 'GD Kinh tế và Pháp luật', 'Tin học', 'Công nghệ', 'GD Quốc phòng và An ninh'];
  modal('<h2>' + (isNew ? 'Lịch thi học kì mới' : 'Sửa lịch thi “' + esc(ky0) + '”') + '</h2><p class="sm mut" style="margin-top:-6px">Nhập ngày thi, môn và giờ thi từng môn. Lộ trình sẽ tự thêm phiên <b>ôn thi học kì</b> trước ngày thi (ưu tiên hơn các môn khác) và không xếp gì vào giờ thi.</p>' +
    '<label class="fld"><span class="f">Tên kỳ thi</span><input id="hky" maxlength="40" value="' + esc(ky0 || 'Cuối học kì ' + (new Date().getMonth() < 6 ? 2 : 1)) + '" placeholder="Ví dụ: Cuối học kì 1 lớp 11"></label>' +
    '<datalist id="hksl">' + SUBJ.map(x => '<option value="' + x + '">').join('') + '</datalist>' +
    '<div class="hkh xs mut"><span>Ngày thi</span><span>Môn</span><span>Từ</span><span>Đến</span><span></span></div><div id="hkr"></div><button class="btn sm gh" id="hkadd" style="margin-top:6px">+ Thêm môn</button>' +
    '<div class="row" style="margin-top:16px">' + (isNew ? '' : '<button class="btn gh dn" id="hkdel">Xoá cả kỳ thi</button>') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="hkok">Lưu</button></div>', m => {
    m.closest('.modal').classList.add('wide');
    m.querySelector('[data-x]').onclick = closeModal;
    const draw = () => {
      $('#hkr', m).innerHTML = rows.map((r, i) => '<div class="hkrow" data-i="' + i + '"><input type="date" data-f="d" value="' + esc(r.d) + '" aria-label="Ngày thi"><input data-f="m" list="hksl" value="' + esc(r.m) + '" placeholder="Môn thi" aria-label="Môn thi"><input type="time" data-f="a" value="' + esc(r.a) + '" aria-label="Giờ bắt đầu"><input type="time" data-f="b" value="' + esc(r.b) + '" aria-label="Giờ kết thúc"><button class="btn sm gh dn" data-rm="' + i + '" aria-label="Xoá môn">⨯</button></div>').join('');
      $$('.hkrow', m).forEach(el => $$('input', el).forEach(inp => inp.oninput = () => { rows[+el.dataset.i][inp.dataset.f] = inp.value; }));
      $$('[data-rm]', m).forEach(b => b.onclick = () => { rows.splice(+b.dataset.rm, 1); draw(); });
    };
    draw();
    $('#hkadd', m).onclick = () => { const L = rows[rows.length - 1] || {}; rows.push({ id: uid(), d: L.d || '', m: '', a: L.b && t2m(L.b) != null && t2m(L.b) < 1200 ? m2t(t2m(L.b) + 30) : '07:30', b: L.b && t2m(L.b) != null && t2m(L.b) < 1200 ? m2t(t2m(L.b) + 120) : '09:00' }); draw(); const I = $$('.hkrow input[data-f="m"]', m); I[I.length - 1].focus(); };
    $('#hkok', m).onclick = () => {
      const ky = $('#hky', m).value.trim() || 'Thi học kì';
      if (hkGroups().some(g => g.ky === ky && g.ky !== ky0)) { toast('Đã có kỳ thi tên này'); return; }
      const L = rows.filter(r => r.d || r.m.trim());
      for (const r of L) { r.m = r.m.trim(); if (!r.d || !r.m) { toast('Mỗi dòng cần ngày thi và môn thi'); return; } if (t2m(r.a) == null || t2m(r.b) == null || t2m(r.b) <= t2m(r.a)) { toast('Giờ thi môn ' + r.m + ' chưa đúng'); return; } }
      if (!L.length) { toast('Thêm ít nhất 1 môn thi'); return; }
      S.st.hk = hkL().filter(x => (x.ky || 'Thi học kì') !== ky0).concat(L.map(r => ({ id: r.id || uid(), ky, d: r.d, m: r.m, a: r.a, b: r.b })));
      save(); closeModal(); toast('Đã lưu lịch thi · lộ trình đã thêm phiên ôn thi'); if (after) after();
    };
    const del = $('#hkdel', m); if (del) del.onclick = () => confirmBox('Xoá lịch thi “' + ky0 + '”? Các phiên ôn thi của kỳ này cũng biến khỏi lộ trình.', () => { S.st.hk = hkL().filter(x => (x.ky || 'Thi học kì') !== ky0); save(); if (after) after(); }, 'Xoá');
  });
}
function hkManager(after) {
  const t = today(), G = hkGroups(), H = hkSet();
  modal('<div class="row"><h2 style="margin:0;flex:1">Thi học kì</h2><button class="btn sm" id="hknew">+ Lịch thi mới</button></div>' +
    (G.length ? G.map(g => '<div class="hkg"><div class="row"><b>' + esc(g.ky) + '</b><span class="xs mut">' + fds(g.L[0].d) + (g.L.length > 1 && g.L[g.L.length - 1].d !== g.L[0].d ? ' – ' + fds(g.L[g.L.length - 1].d) : '') + '</span><span class="sp"></span><button class="btn sm gh" data-hke="' + esc(g.L[0].id) + '">Sửa</button></div><ul class="hkl">' + g.L.map(e => '<li' + (e.d < t ? ' class="past"' : '') + '><span>' + WS[pd(e.d).getDay()] + ' ' + fds(e.d) + '</span><b>' + esc(e.m) + '</b><span class="xs mut">' + esc(e.a) + '–' + esc(e.b) + '</span><span class="xs ' + (e.d < t ? 'mut' : '') + '">' + cdText(e.d) + '</span></li>').join('') + '</ul></div>').join('') : '<div class="empty" style="margin-top:12px">Chưa có lịch thi học kì nào.</div>') +
    '<h3 style="margin-top:16px">Cách ôn trong lộ trình</h3><div class="grid g2"><label class="fld"><span class="f">Bắt đầu ôn trước ngày thi</span><select id="hkd">' + [7, 10, 14, 21, 28].map(n => '<option value="' + n + '"' + (H.days === n ? ' selected' : '') + '>' + n + ' ngày</option>').join('') + '</select></label><label class="fld"><span class="f">Mỗi phiên ôn</span><select id="hkn">' + [30, 45, 60, 75, 90].map(n => '<option value="' + n + '"' + (H.len === n ? ' selected' : '') + '>' + n + ' phút</option>').join('') + '</select></label></div>' +
    '<p class="xs mut" style="margin:8px 0 0">Còn hơn 1 tuần: 1 phiên/ngày (đề cương, bài tập) · còn 3–6 ngày: 2 phiên/ngày (làm đề, chữa lỗi) · còn 1–2 ngày: 3 phiên/ngày cho môn thi gần nhất. Trong thời gian ôn, số buổi IELTS/SAT/… tự giảm; ngày thi không xếp phiên thường.</p>' +
    '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-x>Xong</button></div>', m => {
    const done = () => { closeModal(); if (after) after(); };
    m.querySelector('[data-x]').onclick = done;
    $('#hknew', m).onclick = () => hkDialog(null, after);
    $$('[data-hke]', m).forEach(b => b.onclick = () => hkDialog(hkL().find(x => x.id === b.dataset.hke), after));
    const st = () => { S.st.hkset = { days: +$('#hkd', m).value, len: +$('#hkn', m).value }; save(); };
    $('#hkd', m).onchange = st; $('#hkn', m).onchange = st;
  });
}
function hkStrip() {
  const t = today(), L = hkL().filter(e => e.d >= t).sort((a, b) => (a.d + a.a) < (b.d + b.a) ? -1 : 1);
  if (!L.length) return '';
  const n = dd(t, L[0].d), H = hkSet();
  return '<div class="hkstrip"><b>Thi học kì</b>' + L.slice(0, 6).map(e => '<button class="hkc" data-hke="' + esc(e.id) + '"><span>' + esc(e.m) + '</span> ' + fds(e.d) + ' · ' + esc(e.a) + '</button>').join('') + (L.length > 6 ? '<span class="xs mut">+' + (L.length - 6) + '</span>' : '') + '<span class="sp"></span><span class="xs">' + (n <= H.days ? '<b style="color:var(--bad)">Đang ôn thi</b> · còn ' + n + ' ngày' : 'Còn ' + n + ' ngày · bắt đầu ôn từ ' + fds(addD(L[0].d, -H.days))) + '</span></div>';
}
reg('tkb', v => {
  if (!TT.week) TT.week = monday(today());
  if (TT.day == null) TT.day = new Date().getDay();
  TT.snap = null;
  let ed = null, nowT = null, rz = null, wasNarrow = null;
  const view = () => S.st.set.ttv === 'sheet' ? 'sheet' : 'cal';
  const narrow = () => window.innerWidth < 700;
  const draw = focus => {
    const isN = narrow(); wasNarrow = isN;
    const oldW = $('.calw', v); if (oldW) TT.sy = oldW.scrollTop;
    const shOld = $('.shw', v), sx = shOld ? shOld.scrollLeft : 0, sy = shOld ? shOld.scrollTop : 0;
    ed = null;
    const ov = DOW.flatMap(d => overlaps(S.st.tt[d] || []).map(x => WS[d] + ': ' + x)), n = DOW.reduce((s, d) => s + (S.st.tt[d] || []).length, 0);
    const sn = rmSnap(), mv = TT.snap ? rmDiff(TT.snap, sn) : 0; TT.snap = sn;
    const rmMsg = mv ? '<p class="note ok" role="status">Lộ trình tuần này đã tự xếp lại ' + mv + ' phiên để không trùng lịch của bạn' + (sn.un ? ' · còn ' + sn.un + ' phiên chưa đủ giờ trống' : '') + '. <a href="#lotrinh">Xem lộ trình</a></p>' : sn.un ? '<p class="note">Lộ trình tuần này còn ' + sn.un + ' phiên chưa có giờ trống — thêm khung giờ học trong <a href="#lotrinh">Lộ trình</a>.</p>' : '';
    v.innerHTML = '<div class="top"><div><h1>Nai\'s</h1><p class="sub">Lịch riêng của bạn — ' + n + ' mục mỗi tuần. Chỉ có lịch bạn tự thêm; lộ trình học tự xếp vào giờ trống còn lại và tự xếp lại khi lịch ở đây đổi.</p></div><div class="row"><div class="seg" role="group" aria-label="Kiểu xem"><button data-view="cal" class="' + (view() === 'cal' ? 'on' : '') + '" aria-pressed="' + (view() === 'cal') + '">Lịch tuần</button><button data-view="sheet" class="' + (view() === 'sheet' ? 'on' : '') + '" aria-pressed="' + (view() === 'sheet') + '">Dạng bảng</button></div><button class="btn gh sm" id="cpd">Sao chép ngày…</button><button class="btn gh sm" id="hkbtn">📝 Thi học kì</button><button class="btn gh sm" id="gcbtn">' + (window.LVGCAL ? window.LVGCAL.badge() : '') + 'Google Calendar</button><button class="btn sm" id="addev">+ Thêm lịch</button></div></div>' +
      hkStrip() + (window.LVGCAL ? window.LVGCAL.note() : '') + rmMsg + (ov.length ? '<p class="note">Có khung giờ bị chồng nhau — ' + ov.map(esc).join('; ') + '</p>' : '') +
      (view() === 'cal' ? calHTML(isN) : sheetHTML());
    $$('[data-view]', v).forEach(b => b.onclick = () => { S.st.set.ttv = b.dataset.view; save(); draw(true); });
    $('#cpd').onclick = () => cpDialog(() => draw());
    $('#hkbtn').onclick = () => hkManager(() => draw());
    $$('.hkstrip [data-hke]', v).forEach(b => b.onclick = () => hkDialog(hkL().find(x => x.id === b.dataset.hke), () => draw()));
    $('#gcbtn').onclick = () => { if (window.LVGCAL) window.LVGCAL.dialog(() => draw()); else toast('Chưa tải được phần Google Calendar'); };
    $$('[data-gcgo]', v).forEach(b => b.onclick = () => window.LVGCAL && window.LVGCAL.connect(true));
    $('#addev').onclick = () => { const d = isN || view() === 'cal' ? (isN ? TT.day : new Date().getDay()) : (TT.sf === 'all' ? new Date().getDay() : +TT.sf); const last = (S.st.tt[d] || []).map(r => t2m(r.b)).filter(x => x != null).sort((a, b) => b - a)[0]; const s = last != null && last < 1380 ? last : 420; evDialog({ d, a: m2t(s), b: m2t(Math.min(s + 60, 1439)), c: '', t: '', col: '' }, () => draw()); };
    if (view() === 'cal') bindCal(); else { const W = $('.shw', v); W.scrollLeft = sx; W.scrollTop = sy; markS(); if (focus) W.focus({ preventScroll: true }); bindSheet(); }
  };
  // ----- lịch tuần
  let G = null;
  const calHTML = isN => {
    const t = today(), HH = isN ? 44 : 48, cols = isN ? [TT.day] : DOW;
    const dateOf = d => addD(TT.week, DOW.indexOf(d));
    let mn = 6 * 60, mx = 23 * 60;
    const per = cols.map(d => {
      const its = (S.st.tt[d] || []).filter(r => t2m(r.a) != null && t2m(r.b) != null && t2m(r.b) > t2m(r.a)).map(r => ({ r, s: t2m(r.a), e: t2m(r.b) }));
      its.forEach(i => { mn = Math.min(mn, i.s); mx = Math.max(mx, i.e); });
      busyOn(dateOf(d)).forEach(([a, b]) => { mn = Math.min(mn, a); mx = Math.max(mx, Math.min(b, 1440)); });
      return lanes(its);
    });
    const h0 = Math.floor(mn / 60), h1 = Math.min(24, Math.ceil(mx / 60)), H = (h1 - h0) * HH, y = m => (m - h0 * 60) / 60 * HH;
    G = { HH, h0, h1, y, dateOf };
    const gc = 'grid-template-columns:52px repeat(' + cols.length + ',minmax(0,1fr))';
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
    const BB = [[0, 'sang'], [660, 'trua'], [810, 'chieu'], [1080, 'toi'], [1440, '']];
    const bands = BB.slice(0, 4).map(([s, k], i) => { const a = Math.max(s, h0 * 60), b = Math.min(BB[i + 1][0], h1 * 60); return b > a ? { k, a, b } : null; }).filter(Boolean);
    const evH = (it, d) => {
      const top = y(it.s), h = Math.max(y(it.e) - top - 1, 15), L = 'calc(' + (it.lane / it.n * 100).toFixed(3) + '% + 2px)', Wd = 'calc(' + (100 / it.n).toFixed(3) + '% - 4px)', sm = (it.e - it.s) / 60 * HH < 34, big = (it.e - it.s) / 60 * HH >= 62;
      const pos = 'top:' + top + 'px;height:' + h + 'px;left:' + L + ';width:' + Wd;
      const r = it.r, tk = String(r.t || '').split('\n').map(s => s.trim()).filter(Boolean);
      return '<div class="ev' + (sm ? ' sm' : '') + '" data-id="' + esc(r.id) + '" style="' + pos + ';--k:' + ecol(r.col) + '" tabindex="0" role="button" aria-label="' + esc((r.c || 'Chưa ghi nội dung') + ', ' + r.a + ' đến ' + r.b) + '"><div class="et">' + esc(r.c || '(chưa ghi nội dung)') + '</div><div class="eh">' + esc(r.a) + '–' + esc(r.b) + '</div>' + (big && tk.length ? '<div class="edsc">' + esc(tk.join(' · ')) + '</div>' : '') + '<div class="rs" aria-hidden="true"></div></div>';
    };
    // lịch thi học kì + lịch Google Calendar (chỉ xem, không kéo được)
    const xtra = date => {
      let h = '';
      for (const x of (window.LVGCAL ? window.LVGCAL.busy(date) : [])) { if (x.allDay) continue; const a = Math.max(x.s, h0 * 60), b = Math.min(x.e, h1 * 60); if (b <= a) continue; const top = y(a); h += '<div class="xev gc" style="top:' + top + 'px;height:' + Math.max(y(b) - top - 1, 14) + 'px" title="Google Calendar · ' + esc(x.t + ' (' + m2t(x.s) + '–' + m2t(Math.min(x.e, 1439)) + ')') + '"><div class="et">' + esc(x.t) + '</div><div class="eh">' + m2t(x.s) + '–' + m2t(Math.min(x.e, 1439)) + '</div></div>'; }
      for (const e of hkOn(date)) { const a = t2m(e.a), b = t2m(e.b); if (a == null || b == null || b <= a) continue; const top = y(a); h += '<div class="xev hkx" data-hk="' + esc(e.id) + '" style="top:' + top + 'px;height:' + Math.max(y(b) - top - 1, 15) + 'px" tabindex="0" role="button" title="Bấm để sửa lịch thi"><div class="et">Thi HK · ' + esc(e.m) + '</div><div class="eh">' + esc(e.a) + '–' + esc(e.b) + '</div></div>'; }
      return h;
    };
    const allDay = date => (window.LVGCAL ? window.LVGCAL.busy(date).filter(x => x.allDay) : []).map(x => '<span class="gad" title="Google Calendar · cả ngày">' + esc(x.t) + '</span>').join('');
    let gut = ''; for (let h = h0 + 1; h < h1; h++) gut += '<span style="top:' + y(h * 60) + 'px">' + pad(h) + ':00</span>';
    bands.forEach(b => { gut += '<em style="top:' + (y(b.a) + 4) + 'px">' + BUN[b.k] + '</em>'; });
    return '<div class="row" style="margin-bottom:10px"><button class="btn sm gh" id="wprev" aria-label="Tuần trước">←</button><b>Tuần ' + fds(TT.week) + ' – ' + fds(addD(TT.week, 6)) + '</b><button class="btn sm gh" id="wnext" aria-label="Tuần sau">→</button>' + (TT.week !== monday(t) ? '<button class="btn sm gh" id="wnow">Tuần này</button>' : '') + '<span class="sp"></span><a class="btn sm gh" href="#lotrinh">Xem lộ trình tuần</a></div>' +
      (isN ? '<div class="tabs" role="tablist">' + DOW.map(d => '<button class="tab' + (d === TT.day ? ' on' : '') + '" data-day="' + d + '" role="tab" aria-selected="' + (d === TT.day) + '">' + WS[d] + ' ' + fds(dateOf(d)) + '</button>').join('') + '</div>' : '') +
      '<div class="calw"><div class="calh" style="' + gc + '"><div></div>' + cols.map(d => '<div class="dh' + (dateOf(d) === t ? ' now' : '') + '"><small>' + WS[d] + '</small><b>' + pd(dateOf(d)).getDate() + '</b>' + allDay(dateOf(d)) + '</div>').join('') + '</div>' +
      '<div class="calb" style="' + gc + ';--hh:' + HH + 'px"><div class="gut" style="height:' + H + 'px">' + gut + '</div>' +
      cols.map((d, i) => '<div class="ccol' + (dateOf(d) === t ? ' today' : '') + '" data-dow="' + d + '" style="height:' + H + 'px">' + bands.filter(b => b.k === 'trua' || b.k === 'toi').map(b => '<div class="band" style="top:' + y(b.a) + 'px;height:' + (y(b.b) - y(b.a)) + 'px"></div>').join('') + per[i].map(it => evH(it, d)).join('') + xtra(dateOf(d)) + (dateOf(d) === t && nm >= h0 * 60 && nm <= h1 * 60 ? '<div class="nowl" style="top:' + y(nm) + 'px"></div>' : '') + '</div>').join('') + '</div></div>' +
      '<p class="xs mut" style="margin-top:10px">' + (isN ? 'Chạm vào ô trống để thêm lịch, chạm vào lịch để sửa. ' : 'Bấm hoặc kéo trên ô trống để thêm lịch · kéo lịch để đổi giờ/đổi ngày · kéo mép dưới để đổi giờ kết thúc · bấm vào lịch để sửa. ') + 'Lịch lặp lại mỗi tuần. Đây chỉ là lịch riêng của bạn — phiên lộ trình nằm ở trang Lộ trình và tự xếp lại mỗi khi lịch ở đây thay đổi.</p>';
  };
  const bindCal = () => {
    const W = $('.calw', v), box = $('.calb', v); if (!box) return;
    const { HH, h0, h1, y, dateOf } = G;
    if (TT.sy != null) W.scrollTop = TT.sy; else { const n = new Date(), nm = n.getHours() * 60 + n.getMinutes(); W.scrollTop = Math.max(0, y(TT.week === monday(today()) && nm > 8 * 60 ? nm - 90 : 7 * 60) - 8); TT.sy = W.scrollTop; }
    W.addEventListener('scroll', () => { TT.sy = W.scrollTop; }, { passive: true });
    $('#wprev').onclick = () => { TT.week = addD(TT.week, -7); draw(); };
    $('#wnext').onclick = () => { TT.week = addD(TT.week, 7); draw(); };
    const wn = $('#wnow'); if (wn) wn.onclick = () => { TT.week = monday(today()); draw(); };
    $$('[data-day]', v).forEach(b => b.onclick = () => { TT.day = +b.dataset.day; draw(); });
    const at = $('.tabs .tab.on', v); if (at) { const tb = at.parentElement; tb.scrollLeft = at.offsetLeft - tb.offsetLeft - tb.clientWidth / 2 + at.offsetWidth / 2; }
    const minAt = (col, cy) => { const r = col.getBoundingClientRect(); return Math.max(h0 * 60, Math.min(h1 * 60, h0 * 60 + (cy - r.top) / HH * 60)); };
    const snap = m => Math.round(m / 15) * 15;
    const colAt = cx => { let best = null, bd = 1e9; for (const c of $$('.ccol', box)) { const r = c.getBoundingClientRect(), dd2 = cx < r.left ? r.left - cx : cx > r.right ? cx - r.right : 0; if (dd2 < bd) { bd = dd2; best = c; } } return best; };
    const place = (el, s, e) => { el.style.top = y(s) + 'px'; el.style.height = Math.max(y(e) - y(s) - 1, 15) + 'px'; el.style.left = '2px'; el.style.width = 'calc(100% - 4px)'; const h = el.querySelector('.eh'); if (h) h.textContent = m2t(s) + '–' + m2t(Math.min(e, 1439)); };
    const open = el => { const f = ttFind(el.dataset.id); if (f) evDialog(Object.assign({}, f.r, { d: f.d }), () => draw()); };
    let D = null;
    box.addEventListener('pointerdown', e => {
      const xe = e.target.closest('.xev'); if (xe) { if (xe.dataset.hk) { e.preventDefault(); hkDialog(hkL().find(x => x.id === xe.dataset.hk), () => draw()); } return; }
      if (e.button !== 0 || D) return;
      const ev = e.target.closest('.ev'), col = e.target.closest('.ccol'); if (!col) return;
      D = { x0: e.clientX, y0: e.clientY, touch: e.pointerType === 'touch', ev, col, moved: false, pid: e.pointerId };
      if (ev) { const f = ttFind(ev.dataset.id); if (!f) { D = null; return; } D.f = f; D.mode = e.target.closest('.rs') && !D.touch ? 'rs' : 'mv'; D.s0 = t2m(f.r.a); D.e0 = t2m(f.r.b); D.off = minAt(col, e.clientY) - D.s0; }
      else { D.mode = 'new'; D.m0 = minAt(col, e.clientY); }
      if (!D.touch) { try { box.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
    });
    box.addEventListener('pointermove', e => {
      if (!D || D.pid !== e.pointerId) return;
      if (!D.moved) {
        if (Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < (D.touch ? 9 : 4)) return;
        if (D.touch) { D.cancel = true; return; }
        D.moved = true; S.busy = true;
        if (D.mode === 'new') { D.gh = document.createElement('div'); D.gh.className = 'ev ghost'; D.gh.innerHTML = '<div class="et">Lịch mới</div><div class="eh"></div>'; D.col.append(D.gh); }
        else D.ev.classList.add('drag');
      }
      if (D.mode === 'new') { const m = minAt(D.col, e.clientY), a = Math.min(D.m0, m), b = Math.max(D.m0, m); D.s = Math.floor(a / 15) * 15; D.e = Math.max(D.s + 15, Math.ceil(b / 15) * 15); place(D.gh, D.s, D.e); }
      else if (D.mode === 'mv') { const col = colAt(e.clientX) || D.col, len = D.e0 - D.s0; let s = snap(minAt(col, e.clientY) - D.off); s = Math.max(h0 * 60, Math.min(h1 * 60 - len, s)); D.s = s; D.e = s + len; if (D.ev.parentElement !== col) col.append(D.ev); D.col = col; place(D.ev, s, D.e); }
      else if (D.mode === 'rs') { D.s = D.s0; D.e = Math.max(D.s0 + 15, Math.min(h1 * 60, snap(minAt(D.col, e.clientY)))); place(D.ev, D.s, D.e); }
    });
    const up = e => {
      if (!D || D.pid !== e.pointerId) return; const d = D; D = null; S.busy = false;
      if (d.cancel) return;
      if (!d.moved) {
        if (d.ev) { open(d.ev); return; }
        const s = Math.min(Math.floor(minAt(d.col, d.y0) / 30) * 30, 1380);
        evDialog({ d: +d.col.dataset.dow, a: m2t(s), b: m2t(Math.min(s + 60, 1439)), c: '', t: '', col: '' }, () => draw()); return;
      }
      if (d.mode === 'new') { d.gh.remove(); evDialog({ d: +d.col.dataset.dow, a: m2t(d.s), b: m2t(Math.min(d.e, 1439)), c: '', t: '', col: '' }, () => draw()); return; }
      const r = d.f.r, nd = +d.col.dataset.dow;
      r.a = m2t(d.s); r.b = m2t(Math.min(d.e, 1439)); r.bu = buOf(r.a);
      if (nd !== d.f.d) { S.st.tt[d.f.d] = ttList(d.f.d).filter(x => x !== r); ttList(nd).push(r); }
      save(); toast((r.c || 'Lịch') + ': ' + WS[nd] + ' ' + r.a + '–' + r.b, 1800); draw();
    };
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', e => { if (D && D.pid === e.pointerId) { const d = D; D = null; S.busy = false; if (d.moved) draw(); } });
    box.addEventListener('keydown', e => { const el = e.target.closest('.ev'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(el); } });
    clearInterval(nowT); nowT = setInterval(() => { const l = $('.nowl', v); if (!l) return; const n = new Date(); l.style.top = y(n.getHours() * 60 + n.getMinutes()) + 'px'; }, 60000);
  };
  // ----- dạng bảng
  const rowsS = () => DOW.filter(d => TT.sf === 'all' || +TT.sf === d).flatMap(d => (S.st.tt[d] || []).slice().sort((x, y) => (x.a || '99') < (y.a || '99') ? -1 : 1).map(r => ({ d, r })));
  const draft = () => {
    const d = TT.sf === 'all' ? (TT.draft ? TT.draft.d : new Date().getDay()) : +TT.sf;
    if (!TT.draft || TT.draft.d !== d) { const last = (S.st.tt[d] || []).map(r => t2m(r.b)).filter(x => x != null).sort((a, b) => b - a)[0]; const s = last != null && last < 1380 ? last : 420; TT.draft = { d, a: m2t(s), b: m2t(Math.min(s + 60, 1439)) }; }
    return TT.draft;
  };
  const sheetHTML = () => {
    const L = rowsS(), dr = draft(), cnt = d => (S.st.tt[d] || []).length;
    let body = '', pd2 = null, i = 0;
    for (const { d, r } of L) {
      if (TT.sf === 'all' && d !== pd2) { body += '<tr class="mh"><td class="rh"></td><td colspan="' + TC.length + '"><span>' + WD[d] + ' · ' + cnt(d) + ' mục</span></td></tr>'; pd2 = d; }
      body += '<tr data-id="' + esc(r.id) + '"><td class="rh"><button class="rb" data-more="' + esc(r.id) + '" aria-label="Sửa đầy đủ ' + esc(r.c) + '">' + (++i) + '</button></td>' + TC.map((c, j) => '<td data-c="' + j + '" class="' + (j === 0 ? 'c1' : '') + (c.ro ? ' rdo' : '') + '" title="' + esc(tTxt(d, r, c.k)) + '">' + tCell(d, r, c.k) + '</td>').join('') + '</tr>';
    }
    const nc = { d: WD[dr.d], a: dr.a, b: dr.b, c: 'Gõ nội dung…' };
    body += '<tr class="new" data-id="new"><td class="rh">+</td>' + TC.map((c, j) => '<td data-c="' + j + '" class="' + (j === 0 ? 'c1' : '') + (nc[c.k] == null ? ' rdo' : '') + '">' + esc(nc[c.k] || '') + '</td>').join('') + '</tr>';
    return '<div class="mchips" aria-label="Lọc theo thứ"><button class="mc' + (TT.sf === 'all' ? ' on' : '') + '" data-sf="all" aria-pressed="' + (TT.sf === 'all') + '">Cả tuần</button>' + DOW.map(d => '<button class="mc' + (String(TT.sf) === String(d) ? ' on' : '') + '" data-sf="' + d + '" aria-pressed="' + (String(TT.sf) === String(d)) + '">' + WD[d] + ' · ' + cnt(d) + '</button>').join('') + '<span class="sp"></span><button class="btn sm gh" id="tcp" style="min-height:34px">Copy bảng</button></div>' +
      '<div class="shw" tabindex="0" role="grid" aria-label="Bảng thời khóa biểu"><table class="sh" style="width:max(100%,' + (46 + TC.reduce((a, c) => a + c.w, 0)) + 'px)"><colgroup><col style="width:46px">' + TC.map(c => '<col style="width:' + c.w + 'px">').join('') + '</colgroup><thead><tr><th class="rh">#</th>' + TC.map((c, j) => '<th' + (j === 0 ? ' class="c1"' : '') + ' scope="col" style="cursor:default">' + c.t + '</th>').join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="xs mut" style="margin-top:10px">Dòng cuối: chọn thứ và giờ, gõ nội dung rồi Enter để thêm. Giờ gõ nhanh được: 7, 730, 7:30, 19h30. Bấm 1 lần để chọn ô, bấm lần nữa (hoặc gõ luôn, Enter) để sửa · Tab: sang phải · Shift + Enter trong cột Nhiệm vụ: xuống dòng · Delete: xoá ô · bấm số thứ tự để sửa đầy đủ, nhân bản sang ngày khác hoặc xoá.</p>';
  };
  const idsS = () => $$('tbody tr[data-id]', v).map(tr => tr.dataset.id);
  const tdS = s => { const tr = $('tbody tr[data-id="' + cssq(s.id) + '"]', v); return tr ? tr.querySelector('td[data-c="' + s.c + '"]') : null; };
  const editableNew = c => ['d', 'a', 'b', 'c'].includes(TC[c].k);
  const markS = () => { $$('td.sel', v).forEach(x => x.classList.remove('sel')); let td = tdS(TT.sel); if (!td) { TT.sel = { id: 'new', c: 4 }; td = tdS(TT.sel); } if (td) { td.classList.add('sel'); const W = $('.shw', v), r = td.getBoundingClientRect(), b = W.getBoundingClientRect(); if (r.top < b.top + 38) W.scrollTop -= b.top + 38 - r.top; else if (r.bottom > b.bottom - 2) W.scrollTop += r.bottom - b.bottom + 2; if (td.dataset.c !== '0') { const left = b.left + 46 + TC[0].w; if (r.left < left) W.scrollLeft -= left - r.left; else if (r.right > b.right - 2) W.scrollLeft += r.right - b.right + 2; } } };
  const moveS = (dr, dc) => { const L = idsS(); let r = L.indexOf(TT.sel.id); if (r < 0) r = L.length - 1; r = Math.max(0, Math.min(L.length - 1, r + dr)); let c = Math.max(0, Math.min(TC.length - 1, TT.sel.c + dc)); if (L[r] === 'new') { if (dc) { while (!editableNew(c) && c + Math.sign(dc) >= 0 && c + Math.sign(dc) < TC.length) c += Math.sign(dc); } if (!editableNew(c)) c = 4; } TT.sel = { id: L[r], c }; markS(); };
  const commitS = () => {
    if (!ed) return null; const { id, c, el } = ed; ed = null; const k = TC[c].k, val = el.value;
    if (id === 'new') {
      const dr = draft();
      if (k === 'd') { dr.d = +val; if (TT.sf !== 'all') TT.sf = 'all'; }
      else if (k === 'a' || k === 'b') { const t = pTime(val); if (!t) { if (val.trim()) toast('Giờ chưa đúng — gõ kiểu 7:30 hoặc 1930'); } else { dr[k] = t; if (t2m(dr.b) <= t2m(dr.a)) dr.b = m2t(Math.min(t2m(dr.a) + 60, 1439)); } }
      else if (k === 'c' && val.trim()) { const r = { id: uid(), a: dr.a, b: dr.b, bu: buOf(dr.a), c: val.trim(), t: '', col: '' }; ttList(dr.d).push(r); save(); TT.draft = { d: dr.d, a: dr.b, b: m2t(Math.min(t2m(dr.b) + 60, 1439)) }; if (t2m(TT.draft.a) >= 1439) TT.draft = null; return r.id; }
      return 'new';
    }
    const f = ttFind(id); if (!f) return id; const r = f.r;
    if (k === 'd') { const nd = +val; if (nd !== f.d) { S.st.tt[f.d] = ttList(f.d).filter(x => x !== r); ttList(nd).push(r); save(); } }
    else if (k === 'a' || k === 'b') { const t = pTime(val); if (!t) { toast('Giờ chưa đúng — gõ kiểu 7:30 hoặc 1930'); return id; } const a = k === 'a' ? t : r.a, b = k === 'b' ? t : r.b; if (a && b && t2m(b) <= t2m(a)) { toast('Giờ kết thúc phải sau giờ bắt đầu'); return id; } if (r[k] !== t) { r[k] = t; r.bu = buOf(r.a); save(); } }
    else if (k === 'col') { if ((r.col || '') !== val) { r.col = val; save(); } }
    else { const nv = k === 't' ? val.split('\n').map(s => s.trim()).filter(Boolean).join('\n') : val.trim(); if ((r[k] || '') !== nv) { r[k] = nv; save(); } }
    return id;
  };
  const startS = init => {
    const s = TT.sel, col = TC[s.c], td = tdS(s); if (!td) return;
    if (s.id === 'new' ? !editableNew(s.c) : col.ro) return;
    const f = s.id === 'new' ? null : ttFind(s.id), dr = s.id === 'new' ? draft() : null;
    let el;
    if (col.sel) {
      el = document.createElement('select'); el.setAttribute('aria-label', col.t);
      const cur = f ? (col.k === 'd' ? f.d : (f.r.col || '')) : dr.d;
      el.innerHTML = col.k === 'd' ? DOW.map(d => '<option value="' + d + '"' + (d === cur ? ' selected' : '') + '>' + WD[d] + '</option>').join('') : ECOLS().map(k => '<option value="' + esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + esc(ecolN(k)) + '</option>').join('');
    } else {
      el = document.createElement(col.ml ? 'textarea' : 'input'); el.spellcheck = false; el.setAttribute('aria-label', col.t); if (!col.ml) el.autocomplete = 'off';
      const cur = f ? String(f.r[col.k] || '') : col.k === 'c' ? '' : String(dr[col.k] || '');
      el.value = init != null ? init : cur; if (col.tm) el.placeholder = '07:30'; if (s.id === 'new' && col.k === 'c') el.placeholder = 'Gõ nội dung rồi Enter';
    }
    td.classList.add('ed'); td.textContent = ''; td.append(el); ed = { id: s.id, c: s.c, el };
    const fin = (dr2, dc) => { if (!(ed && ed.el === el)) return; const was = s.id, nid = commitS(); TT.sel = { id: was === 'new' && nid !== 'new' ? 'new' : nid, c: s.c }; draw(true); if (dr2 || dc) moveS(dr2, dc); };
    if (col.sel) el.addEventListener('change', () => fin(0, 0));
    el.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); ed = null; draw(true); return; }
      if (e.key === 'Enter' && !(col.ml && e.shiftKey)) { e.preventDefault(); fin(s.id === 'new' || col.sel ? 0 : 1, 0); return; }
      if (e.key === 'Tab') { e.preventDefault(); fin(0, e.shiftKey ? -1 : 1); }
    });
    el.addEventListener('blur', () => { if (ed && ed.el === el) fin(0, 0); });
    el.focus(); if (!col.sel) { const n = el.value.length; try { el.setSelectionRange(n, n); } catch (x) {} }
  };
  const bindSheet = () => {
    const W = $('.shw', v);
    $$('[data-sf]', v).forEach(b => b.onclick = () => { TT.sf = b.dataset.sf === 'all' ? 'all' : +b.dataset.sf; TT.draft = null; draw(true); });
    $('#tcp').onclick = async () => { const txt = TC.map(c => c.t).join('\t') + '\n' + rowsS().map(({ d, r }) => TC.map(c => tTxt(d, r, c.k).replace(/[\t\n]/g, ' ')).join('\t')).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Đã copy — dán vào Excel hoặc Google Sheets'); } catch (e) { modal('<h2>Copy bảng</h2><textarea rows="10" readonly>' + esc(txt) + '</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-x>Đóng</button></div>', m => { m.querySelector('[data-x]').onclick = closeModal; m.querySelector('textarea').select(); }); } };
    W.addEventListener('click', e => {
      const more = e.target.closest('[data-more]'); if (more) { const f = ttFind(more.dataset.more); if (f) evDialog(Object.assign({}, f.r, { d: f.d }), () => draw(true)); return; }
      const td = e.target.closest('td[data-c]'); if (!td || td.classList.contains('ed')) return;
      const s = { id: td.parentElement.dataset.id, c: +td.dataset.c };
      if (TT.sel.id === s.id && TT.sel.c === s.c) startS(null); else { TT.sel = s; markS(); W.focus({ preventScroll: true }); }
    });
    W.addEventListener('dblclick', e => { const td = e.target.closest('td[data-c]'); if (td && !td.classList.contains('ed')) { TT.sel = { id: td.parentElement.dataset.id, c: +td.dataset.c }; startS(null); } });
    W.addEventListener('keydown', e => {
      if (ed) return; const k = e.key;
      const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (mv) { e.preventDefault(); moveS(...mv); return; }
      if (k === 'Tab') { e.preventDefault(); moveS(0, e.shiftKey ? -1 : 1); return; }
      if (k === 'Enter' || k === 'F2') { e.preventDefault(); startS(null); return; }
      const c = TC[TT.sel.c];
      if ((k === 'Delete' || k === 'Backspace') && TT.sel.id !== 'new' && !c.ro && !c.sel && !c.tm) { e.preventDefault(); const f = ttFind(TT.sel.id); if (f) { f.r[c.k] = ''; save(); draw(true); } return; }
      if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !c.ro) { e.preventDefault(); startS(c.sel ? null : k); }
    });
    W.addEventListener('copy', e => { if (ed) return; const f = ttFind(TT.sel.id); if (!f) return; e.clipboardData.setData('text/plain', tTxt(f.d, f.r, TC[TT.sel.c].k)); e.preventDefault(); });
    W.addEventListener('paste', e => {
      if (ed) return; const txt = ((e.clipboardData || window.clipboardData).getData('text/plain') || '').trim(); if (!txt) return; e.preventDefault();
      const c = TC[TT.sel.c]; if (c.ro || c.sel) return;
      if (TT.sel.id === 'new') { if (!editableNew(TT.sel.c)) return; ed = { id: 'new', c: TT.sel.c, el: { value: txt } }; const nid = commitS(); TT.sel = { id: nid === 'new' ? 'new' : 'new', c: TT.sel.c }; draw(true); return; }
      ed = { id: TT.sel.id, c: TT.sel.c, el: { value: txt } }; commitS(); draw(true);
    });
  };
  rz = () => { if (narrow() !== wasNarrow && view() === 'cal' && !modalEl && !S.busy) draw(); };
  window.addEventListener('resize', rz);
  draw(view() === 'sheet');
  return () => { if (ed) commitS(); clearInterval(nowT); window.removeEventListener('resize', rz); S.busy = false; };
});
function overlaps(rows) {
  const r = rows.filter(x => x.a && x.b).sort((x, y) => x.a < y.a ? -1 : 1), out = [];
  for (let i = 0; i < r.length; i++) { if (t2m(r[i].b) <= t2m(r[i].a)) out.push((r[i].c || 'Một dòng') + ' có giờ kết thúc trước giờ bắt đầu'); for (let j = i + 1; j < r.length; j++) if (t2m(r[j].a) < t2m(r[i].b)) out.push((r[i].c || r[i].a) + ' và ' + (r[j].c || r[j].a)); }
  return out;
}

// ---------- TRANG: Lộ trình
let rmWeek = null;
reg('lotrinh', v => {
  if (!rmWeek) rmWeek = monday(today());
  const draw = () => {
    const t = today(), wp = weekPlan(rmWeek), cur = phaseOf(t), ph = wp.ph;
    const q = ph ? quota(ph) : {};
    const rd = S.st.rm.done;
    let total = 0, done = 0; for (const d in wp.days) for (const s of wp.days[d]) { if (!s.od && wp.moved[d + '|' + s.k]) continue; total++; if (isDone(s.od || d, s.ok || s.k)) done++; }
    v.innerHTML = '<div class="top"><div><h1>Lộ trình đến kỳ thi 2028</h1><p class="sub">IELTS 8.5+ · SAT 1500+ · HSA 130+ · THPT A01. Phiên học được tự xếp vào giờ trống, không trùng thời khóa biểu riêng.</p></div></div>' +
      '<p class="note" style="margin-top:0"><b>Xuất phát ' + fd(BASE.d) + ':</b> ' + esc(BASE.t) + '. Lộ trình bắt đầu từ ngày này; ghi điểm các bài thử vào <a href="#process">Process</a> để theo dõi tiến độ.</p>' +
      '<div class="phs">' + PH.map(p => '<div class="ph' + (cur && cur.id === p.id ? ' now' : t > p.b ? ' past' : '') + '"><b>' + p.id + '. ' + esc(p.n) + '</b>' + fds(p.a) + '/' + p.a.slice(2, 4) + ' – ' + fds(p.b) + '/' + p.b.slice(2, 4) + '</div>').join('') + '</div>' +
      (ph ? '<div class="card" style="margin-top:16px"><div class="row"><h2 style="margin:0">Giai đoạn ' + ph.id + ': ' + esc(ph.n) + '</h2><span class="sp"></span><span class="pill">' + fd(ph.a) + ' → ' + fd(ph.b) + '</span></div><p style="margin:10px 0 14px">' + esc(ph.goal) + '</p>' + (ph.ms ? '<h3 style="margin:0 0 6px">Mốc cần xong trong giai đoạn</h3><div class="msl">' + ph.ms.map((m, i) => { const on = !!((S.st.rm.ms || {})[ph.id] || {})[i]; return '<label class="tk' + (on ? ' done' : '') + '"><input type="checkbox" data-ms="' + i + '"' + (on ? ' checked' : '') + '> <span>' + rich(m) + '</span></label>'; }).join('') + '</div>' : '') +
        '<details><summary class="btn sm gh">Chỉnh số buổi/tuần</summary><div class="grid g3" style="margin-top:12px">' + Object.keys(q).map(k => '<div class="card" style="padding:12px;box-shadow:none">' + chipSJ(k) + '<div class="row" style="margin-top:8px;flex-wrap:nowrap"><input type="number" min="0" max="14" value="' + q[k][0] + '" data-qn="' + k + '" aria-label="Số buổi"><span class="sm">buổi ×</span><input type="number" min="20" max="180" step="5" value="' + q[k][1] + '" data-ql="' + k + '" aria-label="Số phút"><span class="sm">phút</span></div></div>').join('') + '</div><button class="btn sm gh" id="qreset" style="margin-top:10px">Về mặc định</button></details></div>' : '<div class="card" style="margin-top:16px"><h2>Ngoài khung lộ trình</h2><p class="mut">Tuần này nằm ngoài các giai đoạn (' + fd(PH[0].a) + ' – ' + fd(PH[PH.length - 1].b) + ').</p></div>') +
      '<div class="row" style="margin:20px 0 12px"><button class="btn sm gh" id="wprev" aria-label="Tuần trước">←</button><h2 style="margin:0">Tuần ' + fds(rmWeek) + ' – ' + fds(addD(rmWeek, 6)) + '</h2><button class="btn sm gh" id="wnext" aria-label="Tuần sau">→</button><button class="btn sm gh" id="wnow">Tuần này</button><span class="sp"></span><span class="pill">Hoàn thành ' + done + '/' + total + ' phiên</span></div><p class="xs mut" style="margin:-4px 0 10px">Phiên nào qua ngày mà chưa tick xong sẽ tự dời sang hôm nay hoặc các ngày sau (đánh dấu “học bù”) — không bị bỏ qua.</p>' +
      (wp.debt ? '<p class="note">Còn ' + wp.debt + ' phiên chưa hoàn thành chưa có chỗ để dời trong tuần này (mỗi ngày nhận tối đa ' + CARRY_MAX + ' phiên bù) — sẽ tiếp tục được dời sang các ngày sau.</p>' : '') +
      (wp.un.length ? '<p class="note">Không đủ giờ trống cho ' + wp.un.length + ' phiên (' + [...new Set(wp.un.map(u => SJ[u.s][0]))].join(', ') + '). Thêm khung giờ học bên dưới hoặc giảm số buổi.</p>' : '') +
      '<div class="wk">' + Object.keys(wp.days).map(d => {
        const dow = pd(d).getDay(), mine = (S.st.tt[dow] || []).filter(r => r.a).map(r => ({ me: 1, a: r.a, b: r.b, c: r.c })).concat(hkOn(d).map(e => ({ me: 1, ex: 1, a: e.a || '', b: e.b || '', c: 'Thi HK · ' + e.m }))).concat(window.LVGCAL ? window.LVGCAL.busy(d).filter(x => !x.allDay).map(x => ({ me: 1, gc: 1, a: m2t(x.s), b: m2t(Math.min(x.e, 1439)), c: x.t })) : []);
        const items = mine.concat(wp.days[d]).sort((x, y) => x.a < y.a ? -1 : 1);
        return '<div class="day' + (d === t ? ' now' : '') + '"><h4>' + WS[dow] + ' ' + fds(d) + '</h4>' + (items.length ? items.map(it => it.me ? '<div class="it me"' + (it.ex ? ' style="border-left-color:var(--bad);opacity:1"' : it.gc ? ' title="Google Calendar"' : '') + '><b>' + esc(it.a) + '–' + esc(it.b) + '</b>' + esc(it.c || 'Lịch riêng') + '</div>' :
          (() => { const dn = isDone(it.od || d, it.ok || it.k), mv = !it.od && !dn && wp.moved[d + '|' + it.k]; const pend = !it.od && !dn && !mv && d < t && d >= (S.st.rm.cfrom || t) && dd(d, t) <= CARRY_DAYS && (it.s !== 'hk' || hkL().some(o => it.k.startsWith('hk-' + o.id + '-') && o.d > t)); return '<label class="it' + (dn ? ' done' : '') + (mv || pend ? ' mvd' : '') + '" style="--k:' + SJ[it.s][1] + ';display:block;cursor:pointer"><b>' + it.a + '–' + it.b + ' · ' + esc(it.title || SJ[it.s][0]) + (it.od ? ' · học bù' : '') + '</b><input type="checkbox" data-d="' + (it.od || d) + '" data-k="' + esc(it.ok || it.k) + '"' + (dn ? ' checked' : '') + ' style="width:16px;height:16px;vertical-align:-3px;margin-right:4px">' + rich(it.task) + (mv ? '<span class="mvt">↻ Chưa xong · đã dời sang ' + WS[pd(mv).getDay()] + ' ' + fds(mv) + '</span>' : '') + (pend ? '<span class="mvt">↻ Chưa xong · sẽ dời sang ngày còn giờ trống</span>' : '') + '</label>'; })()).join('') : '<span class="xs mut">Trống</span>') + '</div>';
      }).join('') + '</div>' +
      '<section class="card" style="margin-top:16px"><h2>Đề & nguồn luyện thi</h2><p class="sm mut" style="margin-top:-4px">Link trong các phiên lộ trình ở trên mở thẳng tới đề hoặc trang luyện. Nhãn <span class="offb">chính thức</span> là trang của chính tổ chức ra đề; còn lại là trang tổng hợp hoặc trung tâm luyện thi — nên đối chiếu đề gốc.</p><div class="grid g2 res">' + RES.map(([h, c, L]) => '<div><h3 style="display:flex;align-items:center;gap:8px"><span class="dot" style="background:' + c + '"></span>' + esc(h) + '</h3><ul>' + L.map(([a, b, o]) => '<li>' + rich(a) + (o ? ' <span class="offb">chính thức</span>' : '') + '<span class="xs mut"> — ' + rich(b) + '</span></li>').join('') + '</ul></div>').join('') + '</div></section>' +
      '<div class="card" style="margin-top:16px"><h2>Khung giờ có thể học</h2><p class="sm mut" style="margin-top:-4px">Ghi các khoảng, cách nhau bằng dấu phẩy, ví dụ <b>05:30-06:30, 19:30-22:30</b>. Lộ trình chỉ xếp trong các khoảng này, trừ đi giờ trong thời khóa biểu (chừa 10 phút đệm).</p><div class="grid g2">' +
      DOW.map(d => '<label class="fld"><span class="f">' + WD[d] + '</span><input data-win="' + d + '" value="' + esc(((S.st.rm.win || DWIN)[d] || []).map(x => x.join('-')).join(', ')) + '"></label>').join('') + '</div><div class="row" style="margin-top:12px"><button class="btn sm" id="wsave">Lưu khung giờ</button><button class="btn sm gh" id="wdef">Dùng mặc định</button></div></div>';
    $('#wprev').onclick = () => { rmWeek = addD(rmWeek, -7); draw(); };
    $('#wnext').onclick = () => { rmWeek = addD(rmWeek, 7); draw(); };
    $('#wnow').onclick = () => { rmWeek = monday(today()); draw(); };
    $$('[data-ms]', v).forEach(c => c.onchange = () => { const o = (S.st.rm.ms = S.st.rm.ms || {}), p = (o[ph.id] = o[ph.id] || {}); if (c.checked) p[c.dataset.ms] = 1; else delete p[c.dataset.ms]; save(); draw(); });
    $$('[data-k]', v).forEach(c => c.onchange = () => { const o = S.st.rm.done[c.dataset.d] || (S.st.rm.done[c.dataset.d] = {}); if (c.checked) o[c.dataset.k] = 1; else delete o[c.dataset.k]; save(); draw(); });
    if (ph) {
      const upd = () => { const o = (S.st.rm.q[ph.id] = S.st.rm.q[ph.id] || {}); for (const k of Object.keys(q)) { const n = Math.max(0, Math.min(14, +$('[data-qn="' + k + '"]', v).value || 0)), l = Math.max(20, Math.min(180, +$('[data-ql="' + k + '"]', v).value || 45)); o[k] = [n, l]; } save(); draw(); };
      $$('[data-qn],[data-ql]', v).forEach(i => i.onchange = upd);
      $('#qreset').onclick = () => { delete S.st.rm.q[ph.id]; save(); draw(); };
    }
    $('#wsave').onclick = () => {
      const w = {}; let bad = false;
      $$('[data-win]', v).forEach(i => { w[i.dataset.win] = i.value.split(',').map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/); if (!m) { bad = true; return null; } return [pad(+m[1]) + ':' + m[2], pad(+m[3]) + ':' + m[4]]; }).filter(Boolean); });
      if (bad) { toast('Có khoảng chưa đúng dạng HH:MM-HH:MM'); return; }
      S.st.rm.win = w; save(); toast('Đã lưu khung giờ'); draw();
    };
    $('#wdef').onclick = () => { S.st.rm.win = null; save(); draw(); };
  };
  draw();
});

// ---------- Pomodoro
const psubs = () => Array.isArray(S.st.psub) ? S.st.psub : (S.st.psub = []);
function sjOf(k) { if (SJ[k]) return SJ[k]; const x = psubs().find(o => o.id === k); return x ? [x.n, x.c] : ['Khác', 'var(--c-khac)']; }
const PKEYS = () => Object.keys(SJ).concat(psubs().map(x => x.id));
const PSOPT = { list: psubs, keys: PKEYS, name: k => sjOf(k)[0], pre: 'p', set: L => { S.st.psub = L; }, uses: () => 0, drop: id => { if (P.subj === id) P.subj = 'ielts'; }, what: 'phiên', ph: 'Tên mục, ví dụ: Hóa, Ngữ văn, HSG Anh, Đọc sách' };
const P = { mode: 'focus', run: false, end: 0, rem: null, n: 0, subj: 'ielts', task: '', rt: '' };
const PM = { focus: 'Tập trung', short: 'Nghỉ ngắn', long: 'Nghỉ dài' };
let AC = null, pendPop = false;
function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.resume) AC.resume(); } catch (e) {} }
function chime(up, force) {
  if ((!S.st.pomo.sound && !force) || !AC) return;
  try {
    const t0 = AC.currentTime + .05, N = up ? [523.25, 587.33, 659.25] : [659.25, 587.33, 523.25], out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination);
    N.forEach((f, i) => {
      const t = t0 + i * .42, len = i === 2 ? 1.6 : .9;
      [[f, .16], [f * 2, .035], [f * 3, .012]].forEach(([fr, pk]) => {
        const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = fr;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
      });
    });
  } catch (e) {}
}
const beep = up => chime(up !== false);
const pdur = m => Math.round((m === 'focus' ? S.st.pomo.focus : m === 'short' ? S.st.pomo.short : S.st.pomo.long) * 60);
const prem = () => P.run ? Math.max(0, Math.ceil((P.end - Date.now()) / 1000)) : (P.rem ?? pdur(P.mode));
function pStart() { audio(); if (P.run) return; P.end = Date.now() + prem() * 1000; P.run = true; P.rem = null; paint(); }
function pPause() { if (!P.run) return; P.rem = prem(); P.run = false; paint(); }
function pSet(m) { P.mode = m; P.run = false; P.rem = pdur(m); paint(); }
function pNext(nat) {
  if (P.mode === 'focus') {
    if (nat) { const t = today(), l = S.st.plog[t] || (S.st.plog[t] = { n: 0, m: {} }); l.n++; l.m[P.subj] = (l.m[P.subj] || 0) + S.st.pomo.focus; (l.s = l.s || []).push({ s: P.subj, t: String(P.task || '').trim().slice(0, 160), min: S.st.pomo.focus, at: new Date().toTimeString().slice(0, 5) }); save(); }
    P.n++; pSet(P.n % S.st.pomo.every === 0 ? 'long' : 'short');
    if (pendPop) { pendPop = false; setTimeout(() => popWord(false), 1200); }
  } else pSet('focus');
  if (nat) { beep(P.mode !== 'focus'); toast(P.mode === 'focus' ? 'Hết giờ nghỉ — vào phiên tập trung mới!' : 'Xong một phiên tập trung. Nghỉ chút nhé!'); if (S.st.pomo.auto) pStart(); }
  if (location.hash === '#pomodoro') route(true);
}
const fmtS = s => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
function paint() {
  const r = prem(), chip = $('#pchip');
  if (chip) { chip.classList.toggle('on', P.run || (P.rem != null && P.rem < pdur(P.mode))); chip.textContent = (P.run ? '● ' : '❚❚ ') + fmtS(r) + ' · ' + PM[P.mode]; }
  document.title = P.run ? fmtS(r) + ' · ' + PM[P.mode] + ' — LvgnStu' : 'LvgnStu';
  const tx = $('#ptime'); if (!tx) return;
  tx.textContent = fmtS(r);
  const tot = pdur(P.mode), ring = $('#pring'); if (ring) ring.style.strokeDashoffset = String(289.03 * (1 - (tot ? r / tot : 0)));
  const b = $('#pgo'); if (b) b.textContent = P.run ? 'Tạm dừng' : (r < tot ? 'Tiếp tục' : 'Bắt đầu');
}
setInterval(() => { if (P.run && Date.now() >= P.end) pNext(true); paint(); }, 500);
// gom phút + việc cụ thể theo môn trong một khoảng ngày
function pDetail(days) {
  const out = {};
  for (const d of days) {
    const l = S.st.plog[d]; if (!l) continue;
    const logged = {};
    for (const x of l.s || []) {
      const o = out[x.s] || (out[x.s] = { min: 0, tasks: new Map() }); const key = x.t || '';
      const tk = o.tasks.get(key) || { min: 0, n: 0, days: new Set(), at: [] }; tk.min += x.min || 0; tk.n++; tk.days.add(d); tk.at.push([d, x.at]); o.tasks.set(key, tk);
      logged[x.s] = (logged[x.s] || 0) + (x.min || 0);
    }
    for (const k in l.m) {
      const o = out[k] || (out[k] = { min: 0, tasks: new Map() }); o.min += l.m[k];
      const rest = l.m[k] - (logged[k] || 0);
      if (rest > 0) { const tk = o.tasks.get('\u0000') || { min: 0, n: 0, days: new Set(), at: [] }; tk.min += rest; tk.days.add(d); o.tasks.set('\u0000', tk); }
    }
  }
  return out;
}
const PV = { r: 'week' };
reg('pomodoro', v => {
  const t = today(), pl = S.st.plog[t] || { n: 0, m: {} };
  const rng = PV.r === 'today' ? [t] : PV.r === 'week' ? Array.from({ length: 7 }, (_, i) => addD(monday(t), i)).filter(d => d <= t) : Array.from({ length: 30 }, (_, i) => addD(t, -i));
  const det = pDetail(rng), week = {}; for (const k in det) week[k] = det[k].min;
  const mx = Math.max(1, ...Object.values(week));
  const fmtM = m => m >= 60 ? Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : '') : m + ' phút';
  const detHTML = Object.keys(week).length ? Object.keys(week).sort((a, b) => week[b] - week[a]).map(k => {
    const o = det[k], L = [...o.tasks.entries()].sort((a, b) => a[0] === '\u0000' ? 1 : b[0] === '\u0000' ? -1 : b[1].min - a[1].min);
    return '<details class="pdt"><summary><div class="br"><span>' + esc(sjOf(k)[0]) + '</span><span class="tr"><i style="width:' + (week[k] / mx * 100).toFixed(1) + '%;background:' + sjOf(k)[1] + '"></i></span><span style="text-align:right">' + fmtM(week[k]) + '</span></div></summary><ul class="ptl">' +
      L.map(([name, x]) => '<li><span class="ptn' + (name === '\u0000' || !name ? ' mut' : '') + '">' + (name === '\u0000' ? 'Chưa ghi việc cụ thể (phiên cũ)' : name ? esc(name) : 'Không ghi việc cụ thể') + '</span><span class="xs mut">' + (x.n ? x.n + ' phiên · ' : '') + (PV.r === 'today' ? (x.at || []).map(a => a[1]).filter(Boolean).join(', ') : [...x.days].sort().map(fds).join(', ')) + '</span><b>' + fmtM(x.min) + '</b></li>').join('') + '</ul></details>';
  }).join('') : '<p class="mut sm">Chưa có phiên nào ' + (PV.r === 'today' ? 'hôm nay' : PV.r === 'week' ? 'tuần này' : 'trong 30 ngày qua') + '.</p>';
  const todays = daySched(t).filter(x => x.kind === 'rm');
  const ps = S.st.pomo;
  v.innerHTML = '<div class="top"><div><h1>Pomodoro</h1><p class="sub">' + ps.focus + ' phút tập trung · ' + ps.short + ' phút nghỉ · nghỉ dài ' + ps.long + ' phút sau mỗi ' + ps.every + ' phiên.</p></div></div>' +
    '<div class="pomo"><section class="card" style="text-align:center"><div class="tabs" style="justify-content:center">' + Object.keys(PM).map(m => '<button class="tab' + (P.mode === m ? ' on' : '') + '" data-m="' + m + '">' + PM[m] + '</button>').join('') + '</div>' +
    '<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--soft)" stroke-width="6"/><circle id="pring" cx="50" cy="50" r="46" fill="none" stroke="' + (P.mode === 'focus' ? sjOf(P.subj)[1] : 'var(--ok)') + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="289.03" stroke-dashoffset="0"/></svg><div class="tx"><div><b id="ptime">00:00</b><div class="mut" style="font-weight:700">' + PM[P.mode] + ' · phiên ' + (P.n % ps.every + (P.mode === 'focus' ? 1 : 0)) + '/' + ps.every + '</div></div></div></div>' +
    '<div class="row" style="justify-content:center"><button class="btn" id="pgo" style="min-width:140px">Bắt đầu</button><button class="btn gh" id="preset">Đặt lại</button><button class="btn gh" id="pskip">Bỏ qua</button></div>' +
    '<div class="grid g2" style="margin-top:16px;text-align:left"><div class="fld"><label class="f" for="psubj">Đang học</label><div class="row" style="flex-wrap:nowrap;gap:6px"><select id="psubj">' + PKEYS().map(k => '<option value="' + esc(k) + '"' + (P.subj === k ? ' selected' : '') + '>' + esc(sjOf(k)[0]) + '</option>').join('') + '</select><button class="btn gh sm" id="padd" type="button" title="Thêm mục mới" aria-label="Thêm mục mới">＋</button>' + (psubs().some(x => x.id === P.subj) ? '<button class="btn gh sm" id="pedit" type="button" title="Sửa mục này" aria-label="Sửa mục này">✎</button>' : '') + '</div><div class="tyed" id="ptyed" hidden></div></div><label class="fld"><span class="f">Việc cụ thể</span><input id="ptask" value="' + esc(P.task) + '" placeholder="Ví dụ: Cam 18 Test 1 Listening"></label></div>' +
    (todays.length ? '<p class="sm" style="text-align:left;margin:12px 0 4px"><b>Phiên lộ trình hôm nay:</b></p><div class="row">' + todays.map((x, i) => '<button class="btn sm gh" data-pick="' + i + '">' + esc(x.a) + ' ' + esc(x.title) + '</button>').join('') + '</div>' : '') + (P.rt && P.task === plain(P.rt) && hasLk(P.rt) ? '<p class="sm plk" style="text-align:left;margin:10px 0 0"><b>Mở đề / tài liệu:</b> ' + rich(P.rt) + '</p>' : '') + '</section>' +
    '<div><section class="card"><h2>Hôm nay</h2><p style="margin:0"><b style="font-size:30px">' + pl.n + '</b> phiên · <b>' + Object.values(pl.m).reduce((a, b) => a + b, 0) + '</b> phút</p><div class="row" style="margin-top:16px"><h3 style="margin:0">Theo môn & việc cụ thể</h3><span class="sp"></span><div class="seg" role="group" aria-label="Khoảng thời gian">' + [['today', 'Hôm nay'], ['week', 'Tuần này'], ['30', '30 ngày']].map(x => '<button data-pr="' + x[0] + '" class="' + (PV.r === x[0] ? 'on' : '') + '" aria-pressed="' + (PV.r === x[0]) + '">' + x[1] + '</button>').join('') + '</div></div><p class="xs mut" style="margin:6px 0 4px">Bấm vào từng môn để xem trong khoảng thời gian đó bạn đã làm những việc gì. Việc được lấy từ ô “Việc cụ thể” lúc phiên kết thúc.</p><div class="bars">' + detHTML + '</div></section>' +
    '<section class="card"><h2>Cài đặt</h2><div class="grid g2"><label class="fld"><span class="f">Tập trung (phút)</span><input type="number" min="5" max="120" id="sf" value="' + ps.focus + '"></label><label class="fld"><span class="f">Nghỉ ngắn</span><input type="number" min="1" max="30" id="ss" value="' + ps.short + '"></label><label class="fld"><span class="f">Nghỉ dài</span><input type="number" min="5" max="60" id="sl" value="' + ps.long + '"></label><label class="fld"><span class="f">Nghỉ dài sau</span><input type="number" min="2" max="8" id="se" value="' + ps.every + '"></label></div>' +
    '<label class="tk" style="margin-top:12px"><input type="checkbox" id="sa"' + (ps.auto ? ' checked' : '') + '> Tự chuyển phiên</label><label class="tk"><input type="checkbox" id="ssd"' + (ps.sound ? ' checked' : '') + '> Chuông báo khi hết giờ (Đô – Rê – Mi nhẹ)</label><button class="btn sm gh" id="stest" style="margin-top:8px">Nghe thử chuông</button></section></div></div>';
  $$('[data-m]', v).forEach(b => b.onclick = () => { pSet(b.dataset.m); route(true); });
  $$('[data-pr]', v).forEach(b => b.onclick = () => { PV.r = b.dataset.pr; route(true); });
  $('#pgo').onclick = () => { P.run ? pPause() : pStart(); };
  $('#preset').onclick = () => pSet(P.mode);
  $('#pskip').onclick = () => pNext(false);
  $('#psubj').onchange = e => { P.subj = e.target.value; route(true); };
  $('#padd').onclick = () => typeEditor($('#ptyed'), null, id => { if (id) { P.subj = id; route(true); } }, PSOPT);
  const pe = $('#pedit'); if (pe) pe.onclick = () => typeEditor($('#ptyed'), psubs().find(x => x.id === P.subj), id => { if (id === '') P.subj = 'ielts'; route(true); }, PSOPT);
  $('#ptask').oninput = e => { P.task = e.target.value; };
  $$('[data-pick]', v).forEach(b => b.onclick = () => { const x = todays[+b.dataset.pick]; P.subj = x.s; P.rt = x.tasks[0]; P.task = plain(P.rt); route(true); });
  const upd = () => { const g = (id, lo, hi, df) => Math.max(lo, Math.min(hi, +$(id).value || df)); Object.assign(S.st.pomo, { focus: g('#sf', 5, 120, 25), short: g('#ss', 1, 30, 5), long: g('#sl', 5, 60, 15), every: g('#se', 2, 8, 4), auto: $('#sa').checked, sound: $('#ssd').checked }); if (!P.run) P.rem = pdur(P.mode); save(); paint(); };
  $$('#sf,#ss,#sl,#se,#sa,#ssd').forEach(i => i.onchange = upd);
  $('#stest').onclick = () => { audio(); chime(true, true); };
  paint();
});
$('#pchip').onclick = () => { location.hash = 'pomodoro'; };
// ---------- toàn màn hình
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function fsPaint() { const b = $('#fsbtn'); if (!b) return; const on = !!fsEl(); b.innerHTML = on ? '<span aria-hidden="true">⤡</span><span class="fsl"> Thoát toàn màn hình</span>' : '<span aria-hidden="true">⛶</span><span class="fsl"> Toàn màn hình</span>'; b.setAttribute('aria-pressed', on); b.title = (on ? 'Thoát toàn màn hình' : 'Toàn màn hình') + ' (phím F)'; }
async function fsToggle() {
  const d = document.documentElement;
  try {
    if (fsEl()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' });
    else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
    else toast('Trình duyệt này không hỗ trợ toàn màn hình. Trên iPhone: bấm Chia sẻ → Thêm vào MH chính, rồi mở LvgnStu từ biểu tượng đó.');
  } catch (e) { toast('Chưa bật được toàn màn hình'); }
}
$('#fsbtn').onclick = fsToggle;
document.addEventListener('fullscreenchange', fsPaint); document.addEventListener('webkitfullscreenchange', fsPaint);
document.addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !modalEl && !PWG.open) { const a = document.activeElement; if (a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable || a.closest('.shw'))) return; e.preventDefault(); fsToggle(); } });
fsPaint();

// ---------- TRANG: Lịch thi
reg('lichthi', v => {
  const draw = () => {
    const t = today();
    const sec = (g, extra) => {
      const L = examList(g).filter(e => e.d >= addD(t, -3)), tg = (target(g) || {}).d;
      return '<section class="card"><div class="row"><span class="dot" style="background:' + GOAL[g][2] + ';width:14px;height:14px"></span><h2 style="margin:0">' + GOAL[g][0] + '</h2><span class="pill">' + esc(GOAL[g][1]) + '</span></div>' + (extra || '') +
        (L.length ? '<div class="scroll"><table class="stack" style="margin-top:10px"><thead><tr><th>Ngày thi</th><th>Còn</th><th>Trạng thái</th><th>Đăng ký / ghi chú</th><th></th></tr></thead><tbody>' + L.map(e => '<tr' + (e.d < t ? ' style="opacity:.5"' : '') + '><td style="white-space:nowrap"><b>' + WS[pd(e.d).getDay()] + ' ' + fd(e.d) + '</b>' + (e.name ? '<div class="xs mut">' + esc(e.name) + '</div>' : '') + '</td><td style="white-space:nowrap;font-weight:800">' + cdText(e.d) + '</td><td><span class="chip" style="color:' + ST[e.st || 'me'][1] + '">' + ST[e.st || 'me'][0] + '</span></td><td class="sm">' + esc([e.reg, e.note].filter(Boolean).join(' · ')) + '</td><td style="white-space:nowrap">' + (e.d >= t ? '<button class="btn sm ' + (tg === e.d ? '' : 'gh') + '" data-tg="' + g + '|' + e.d + '">' + (tg === e.d ? '★ Mục tiêu' : 'Chọn') + '</button>' : '') + (e.st === 'me' ? ' <button class="btn sm gh dn" data-dc="' + esc(e.id) + '">Xoá</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty" style="margin-top:10px">Chưa có ngày thi.</div>') + '</section>';
    };
    v.innerHTML = '<div class="top"><div><h1>Lịch thi & đếm ngược</h1><p class="sub">' + (EXAUTO ? 'Lịch thi được tự kiểm tra hằng tuần từ trang chính thức.' : 'Cập nhật ngày 03/12/2026 từ nguồn chính thức.') + ' Ngày "dự kiến" và "ước tính" có thể đổi — bấm "Chọn" để đặt kỳ làm mục tiêu đếm ngược.</p></div><button class="btn" id="addex">+ Thêm ngày thi</button></div>' +
      (EXAUTO ? '<p class="note' + (Object.values(EXAUTO.sources || {}).some(x => x && x.ok === false) ? '' : ' ok') + '" style="margin-top:0">Tự kiểm tra lần cuối: <b>' + (EXAUTO.updated ? fd(String(EXAUTO.updated).slice(0, 10)) : '—') + '</b>' + Object.entries(EXAUTO.sources || {}).map(([g, x]) => ' · ' + esc((GOAL[g] || [g])[0]) + ': ' + (x && x.ok ? 'đã đối chiếu ✓' : x && x.ok === false ? '<b>chưa kiểm tra được</b> — xem trang chính thức' + (x.url && /^https:\/\//.test(x.url) ? ' (<a href="' + esc(x.url) + '" target="_blank" rel="noopener">mở</a>)' : '') : 'nhập tay')).join('') + '</p>' : '') +
      '<div class="cds" style="margin-bottom:16px">' + cdCards() + '</div><div class="stack">' +
      sec('ielts', '<p class="sm" style="margin:10px 0 0">IELTS tại Việt Nam chỉ còn thi trên máy tính; IDP Hà Nội và TP.HCM tổ chức 7 ngày/tuần, nên không có lịch cố định. <b>Bạn đặt lịch xong thì bấm "Thêm ngày thi"</b> để LvgnStu đếm ngược. Lộ trình gợi ý thi vào cuối hè 2027.</p>') +
      sec('sat', '<p class="sm" style="margin:10px 0 0">Lịch SAT áp dụng chung cho thí sinh Mỹ và quốc tế. Các ngày năm 2027–2028 từ tháng 8/2027 là lịch dự kiến của College Board. Đăng ký muộn mất thêm phí.</p>') +
      sec('hsa', '<div class="sm" style="margin-top:10px"><p style="margin:0 0 6px"><b>HSA 2027 chưa được công bố</b> (tính đến cuối tháng 11/2026). Năm 2026 có 6 đợt: 7–8/3, 21–22/3, 4–5/4, 18–19/4, 9–10/5, 23–24/5.</p><p style="margin:0 0 6px">Đối tượng: học sinh lớp 12 hoặc đã tốt nghiệp trong vòng 3 năm — HSA không dành cho lớp 10–11, nên kỳ của bạn là năm 2028. Tối đa 2 lượt/năm, cách nhau ít nhất 28 ngày.</p><p style="margin:0">Bài thi 150 điểm, 195 phút trên máy tính: Toán học & xử lý số liệu (50 câu, 75 phút) · Văn học – Ngôn ngữ (50 câu, 60 phút) · Khoa học hoặc Tiếng Anh (50 câu, 60 phút). Cấu trúc năm 2027 đang được ĐHQGHN nghiên cứu điều chỉnh.</p></div>') +
      sec('thpt', '<p class="sm" style="margin:10px 0 0">Thi 4 môn: Toán, Ngữ văn (bắt buộc) + 2 môn tự chọn — với A01 chọn Vật lý và Tiếng Anh. Lịch chi tiết từng buổi sẽ có trong quy chế/hướng dẫn hằng năm của Bộ.</p>') +
      sec('khac') + '</div>' +
      '<div class="card" style="margin-top:16px"><h3>Nguồn</h3><ul class="sm" style="margin:0;padding-left:18px">' + SRC.map(s => '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a></li>').join('') + '</ul></div>';
    $$('[data-tg]', v).forEach(b => b.onclick = () => { const [g, d] = b.dataset.tg.split('|'); S.st.ex.tg[g] = d; save(); draw(); });
    $$('[data-dc]', v).forEach(b => b.onclick = () => { S.st.ex.cus = S.st.ex.cus.filter(e => e.id !== b.dataset.dc); save(); draw(); });
    $('#addex').onclick = () => modal('<h2>Thêm ngày thi</h2><div class="stack"><label class="fld"><span class="f">Kỳ thi</span><select id="xg">' + Object.keys(GOAL).map(g => '<option value="' + g + '">' + GOAL[g][0] + '</option>').join('') + '</select></label><label class="fld"><span class="f">Ngày thi</span><input type="date" id="xd" min="' + today() + '"></label><label class="fld"><span class="f">Tên (tuỳ chọn)</span><input id="xn" placeholder="Ví dụ: IELTS IDP 28 Phan Bội Châu"></label><label class="fld"><span class="f">Ghi chú</span><input id="xo" placeholder="Ca thi, địa điểm…"></label><label class="tk"><input type="checkbox" id="xt" checked> Đặt làm mục tiêu đếm ngược</label></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="xok">Lưu</button></div>', m => {
      m.querySelector('[data-x]').onclick = closeModal;
      $('#xok').onclick = () => { const d = $('#xd').value; if (!d) { toast('Chọn ngày thi'); return; } const g = $('#xg').value; S.st.ex.cus.push({ id: uid(), g, d, name: $('#xn').value.trim(), note: $('#xo').value.trim() }); if ($('#xt').checked) S.st.ex.tg[g] = d; save(); closeModal(); draw(); };
    });
  };
  draw();
});

// ---------- Từ vựng
const isDue = w => !w.mem && w.nx && w.nx <= today();
function review(w, ok) {
  const t = today(); w.h = (w.h || []).concat([[t, ok ? 1 : 0]]).slice(-10);
  if (ok) { if (!w.mem && w.nx <= t) { w.st = (w.st || 0) + 1; w.nx = addD(t, IV[w.st] || 120); } }
  else { w.st = 0; w.nx = addD(t, 1); w.wr = (w.wr || 0) + 1; if (w.mem) { w.mem = false; toast('“' + w.w + '” đã được đưa lại vào danh sách ôn'); } }
  saveDay(w.d);
}
function chips(w) {
  let h = ''; const st = w.st || 0;
  for (let i = 0; i < Math.min(st, IV.length); i++) h += '<span class="ok">✓ Lần ' + (i + 1) + '</span>';
  if (w.mem) return h + '<span class="ok">Đã thuộc</span>';
  let d = w.nx || addD(w.d, 1);
  for (let i = st; i < IV.length; i++) { h += '<span class="' + (i === st ? 'nx' : '') + '">Lần ' + (i + 1) + ': ' + fds(d) + '</span>'; d = addD(d, IV[i + 1] || 120); }
  if (st >= IV.length) h += '<span class="nx">Ôn duy trì: ' + fds(w.nx) + '</span>';
  return h;
}
function speak(w) { try { const u = new SpeechSynthesisUtterance(w); u.lang = 'en-GB'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { toast('Trình duyệt chưa hỗ trợ đọc từ'); } }
const POS = ['n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'phrasal verb', 'idiom', 'collocation', 'n phrase'];
function wordForm(w) {
  w = w || {};
  return '<div class="grid g2"><label class="fld"><span class="f">Từ / cụm từ *</span><input id="vw" value="' + esc(w.w) + '" autocomplete="off" placeholder="Ví dụ: mitigate"></label><label class="fld"><span class="f">Loại từ</span><input id="vp" list="posl" value="' + esc(w.pos) + '" placeholder="n, v, adj…"><datalist id="posl">' + POS.map(p => '<option value="' + p + '">').join('') + '</datalist></label></div>' +
    '<div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Phiên âm</span><input id="vi" value="' + esc(w.ipa) + '" placeholder="/ˈmɪtɪɡeɪt/"></label><label class="fld"><span class="f">Nghĩa Anh – Việt *</span><input id="vv" value="' + esc(w.vi) + '" placeholder="làm giảm nhẹ"></label></div>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Nghĩa Anh – Anh</span><input id="ve" value="' + esc(w.en) + '" placeholder="to make something less harmful or serious"></label>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Ví dụ (mỗi dòng một câu)</span><textarea id="vx" rows="2">' + esc((w.ex || []).join('\n')) + '</textarea></label>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Collocation</span><input id="vc" value="' + esc(w.col) + '" placeholder="mitigate the risk / effects of…"></label>' +
    '<label class="fld" style="margin-top:12px"><span class="f">Ghi chú (word family, lưu ý…)</span><input id="vn" value="' + esc(w.note) + '"></label>';
}
function readForm() { return { w: $('#vw').value.trim(), pos: $('#vp').value.trim(), ipa: $('#vi').value.trim(), vi: $('#vv').value.trim(), en: $('#ve').value.trim(), ex: $('#vx').value.split('\n').map(s => s.trim()).filter(Boolean), col: $('#vc').value.trim(), note: $('#vn').value.trim() }; }
async function aiLookup(word, ctx) {
  return S.ai.json('Bạn là từ điển Anh–Việt cho học sinh Việt Nam luyện IELTS 8.5 và SAT 1500. Từ/cụm từ: "' + word + '".' + (ctx ? ' Ngữ cảnh: ' + ctx : '') + '\nTrả về DUY NHẤT một JSON object với các khóa: "pos" (loại từ viết tắt tiếng Anh: n, v, adj, adv, prep, conj, phrasal verb, idiom…), "ipa" (phiên âm IPA giọng Anh–Anh, đặt trong /…/), "vi" (nghĩa tiếng Việt ngắn gọn, tối đa 3 nghĩa, ngăn bằng "; "), "en" (định nghĩa Anh–Anh ngắn kiểu từ điển learner), "ex" (mảng 2 câu ví dụ tự nhiên trình độ C1, ưu tiên ngữ cảnh học thuật), "note" (collocation hoặc word family hữu ích, ngắn). Nếu từ có nhiều nghĩa, chọn nghĩa phổ biến nhất trong IELTS/SAT. Kiểm tra kỹ phiên âm.', { modelTier: 'quick' });
}
function aiErr(e) { if (e && e.code === 'not_granted') { S.ai = null; toast('Bạn chưa cho phép trang hỏi Claude'); } else if (e && e.code === 'rate_limited') toast('Hỏi hơi nhiều, đợi một lát nhé'); else toast('Chưa tra được, thử lại sau'); }
async function aiFillWord(w, after) {
  if (!S.ai) { toast('Tính năng hỏi Claude chưa bật ở chế độ xem này'); return; }
  if (!w || !w.w) { toast('Chọn một dòng đã có từ'); return; }
  toast('Claude đang tra “' + w.w + '”…', 2000);
  try {
    const r = await aiLookup(w.w, w.note); if (!r || typeof r !== 'object') throw new Error('empty');
    const n = applyAI(w, r, null).length;
    saveDay(w.d); toast(n ? 'Claude đã điền ' + n + ' ô trống của “' + w.w + '” — kiểm tra lại nhé' : 'Dòng này đã đủ, Claude không ghi đè'); if (after) after();
  } catch (e) { aiErr(e); }
}
// ---------- Từ vựng dạng bảng tính
const VC = [
  { k: 'w', t: 'Từ / cụm từ', w: 170 }, { k: 'pos', t: 'Loại từ', w: 92 }, { k: 'ipa', t: 'Phiên âm', w: 140 },
  { k: 'vi', t: 'Nghĩa Anh – Việt', w: 210 }, { k: 'en', t: 'Nghĩa Anh – Anh', w: 250 }, { k: 'ex', t: 'Ví dụ', w: 300 },
  { k: 'col', t: 'Collocation', w: 230 }, { k: 'note', t: 'Ghi chú', w: 170 }, { k: 'sec', t: 'Phần', w: 128, sel: 1 }, { k: 'd', t: 'Ngày ghi', w: 96, ro: 1 }, { k: 'nx', t: 'Ôn tiếp', w: 108, ro: 1 },
  { k: 'st', t: 'Tiến độ ôn', w: 118, ro: 1 }, { k: 'mem', t: 'Đã thuộc', w: 84, chk: 1 }
];
const AIK = ['pos', 'ipa', 'vi', 'en', 'ex', 'note'];
const IMW = 64, IMAFTER = 'ex'; // cột ảnh minh hoạ, đứng ngay sau cột Ví dụ
const VZ = { z: (() => { try { const x = +localStorage.getItem('lv_vzoom'); return x >= .5 && x <= 1.5 ? x : 1; } catch (e) { return 1; } })() };
const imCell = w => '<td class="im" data-im="' + esc(w.id) + '" title="' + (w.img ? 'Bấm để xem / đổi / xoá ảnh' : 'Bấm để chèn ảnh minh hoạ (hoặc kéo thả ảnh vào đây)') + '">' + (w.img ? '<img data-img="' + esc(w.img) + '" alt="Ảnh minh hoạ ' + esc(w.w) + '">' : '<span class="imadd" aria-hidden="true">＋</span>') + '</td>';
// từ điển tra nhanh: {w} sẽ được thay bằng từ đang chọn / từ gõ vào ô tra
const DICT0 = [
  { n: 'Cambridge', u: 'https://dictionary.cambridge.org/dictionary/english/{w}' },
  { n: 'Oxford Learner’s', u: 'https://www.oxfordlearnersdictionaries.com/search/english/?q={w}' },
  { n: 'Longman', u: 'https://www.ldoceonline.com/search/english/direct/?q={w}' },
  { n: 'Ozdic (collocation)', u: 'https://ozdic.com/collocation-dictionary/{w}' },
  { n: 'YouGlish', u: 'https://youglish.com/pronounce/{w}/english' }
];
const dicts = () => Array.isArray(S.st.dicts) ? S.st.dicts : DICT0.map(x => Object.assign({}, x));
const dictUrl = (d, w) => d.u.includes('{w}') ? d.u.split('{w}').join(encodeURIComponent(String(w || '').trim().toLowerCase())) : d.u;
const VSt = { sort: 'd', dir: 1, filt: 'all', q: '', sel: { id: 'new', c: 0 }, pin: new Set(), lim: 400, sec: 'all', mon: 'all' };
const secs = () => Array.isArray(S.st.vsec) ? S.st.vsec : (S.st.vsec = []);
const secName = id => { const x = id && secs().find(s => s.id === id); return x ? x.n : ''; };
const secOf = w => (w.sec && secs().some(s => s.id === w.sec)) ? w.sec : '';
const inSec = (w, sc) => sc === 'all' || (sc === '_' ? !secOf(w) : secOf(w) === sc);
const curSec = () => VSt.sec !== 'all' && VSt.sec !== '_' && secs().some(s => s.id === VSt.sec) ? VSt.sec : '';
const monL = m => 'Tháng ' + (+m.slice(5, 7)) + '/' + m.slice(0, 4);
const cssq = s => window.CSS && CSS.escape ? CSS.escape(s) : s;
const vTxt = (w, k) => k === 'ex' ? (w.ex || []).join(' / ') : k === 'd' ? fd(w.d) : k === 'nx' ? (w.mem ? '' : fd(w.nx)) : k === 'st' ? String(w.st || 0) : k === 'mem' ? (w.mem ? 'x' : '') : k === 'sec' ? secName(w.sec) : String(w[k] || '');
function vCell(w, k, t) {
  if (AF.busy.has(w.id) && AIK.includes(k) && !vTxt(w, k).trim()) return '<span class="ldg">' + (k === 'vi' ? 'Claude đang điền…' : '') + '</span>';
  if (k === 'w') return '<b>' + esc(w.w) + '</b>';
  if (k === 'd') return fds(w.d) + '/' + w.d.slice(2, 4);
  if (k === 'nx') { if (w.mem) return '—'; const n = dd(t, w.nx); return n < 0 ? '<span class="due">Trễ ' + (-n) + ' ngày</span>' : n === 0 ? '<span class="due">Hôm nay</span>' : fds(w.nx); }
  if (k === 'st') { const s = Math.min(w.st || 0, IV.length); return '<span class="dots" aria-label="Đã ôn ' + s + '/7 lần">' + '●'.repeat(s) + '<i>' + '●'.repeat(IV.length - s) + '</i></span>'; }
  if (k === 'mem') return '<input type="checkbox" data-mem aria-label="Đã thuộc"' + (w.mem ? ' checked' : '') + '>';
  if (k === 'sec') { const n = secName(w.sec); return n ? '<span class="sct">' + esc(n) + '</span>' : ''; }
  return esc(vTxt(w, k));
}
const tdCls = (w, c, i) => (i === 0 ? 'c1' : '') + (c.ro ? ' rdo' : '') + (c.chk ? ' ck' : '') + ((w.ai || []).includes(c.k) ? ' aif' : '');
const vRow = (w, r, t) => '<tr data-id="' + esc(w.id) + '"' + (AF.busy.has(w.id) ? ' class="ld"' : '') + '><td class="rh"><button class="rb" data-more="' + esc(w.id) + '" aria-label="Chi tiết ' + esc(w.w) + '">' + (r + 1) + '</button></td>' + VC.map((c, i) => '<td data-c="' + i + '" class="' + tdCls(w, c, i) + '" title="' + esc(c.ro || c.chk ? '' : ((w.ai || []).includes(c.k) ? 'Claude điền — Enter để xác nhận hoặc sửa. ' : '') + vTxt(w, c.k)) + '">' + vCell(w, c.k, t) + '</td>' + (c.k === IMAFTER ? imCell(w) : '')).join('') + '</tr>';
function vRows() {
  const t = today(), q = norm(VSt.q), f = VSt.filt;
  let L = allW().filter(w => VSt.pin.has(w.id) || (inSec(w, VSt.sec) && (VSt.mon === 'all' || w.d.slice(0, 7) === VSt.mon) && (f === 'all' || (f === 'due' && isDue(w)) || (f === 'learn' && !w.mem) || (f === 'mem' && w.mem) || (f === 'today' && w.d === t) || (f === 'nomean' && !String(w.vi || '').trim())) && (!q || norm(w.w + ' ' + w.vi + ' ' + w.en + ' ' + (w.col || '') + ' ' + (w.note || '')).includes(q))));
  const k = VSt.sort, dir = VSt.dir;
  const key = w => k === 'nx' ? (w.mem ? '9999' : w.nx || '') : k === 'st' ? String(w.st || 0).padStart(3, '0') : k === 'mem' ? (w.mem ? '1' : '0') : vTxt(w, k).toLowerCase();
  const c0 = k === 'd' ? (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.ts || 0) - (b.ts || 0) : (a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : (a.ts || 0) - (b.ts || 0); };
  return L.sort((a, b) => c0(a, b) * dir);
}
function parseTSV(text) {
  const rows = text.replace(/\r/g, '').split('\n').map(l => l.split('\t')).filter(r => r.some(c => c.trim()));
  // thứ tự cột mặc định (giống bảng): Từ · Loại từ · Phiên âm · Nghĩa A–V · Nghĩa A–A · Ví dụ · Collocation · Ghi chú · Phần
  let ord = ['w', 'pos', 'ipa', 'vi', 'en', 'ex', 'col', 'note', 'sec'];
  if (rows.length && /^(từ|word|vocab)/i.test(rows[0][0].trim())) {
    const H = rows.shift().map(h => norm(h)); const M = [['col', /colloc/], ['note', /ghi chu|note/], ['sec', /^phan$|section/], ['pos', /loai|pos|type/], ['ipa', /phien am|ipa|pronun/], ['ex', /vi du|example/], ['en', /anh – anh|anh-anh|anh–anh|english def|definition/], ['vi', /anh – viet|anh-viet|anh–viet|nghia|meaning/], ['w', /^tu|word|vocab/]];
    const o = H.map(h => { const f = M.find(([, re]) => re.test(h)); return f ? f[0] : ''; }); if (o.filter(Boolean).length >= 2) ord = o;
  }
  return rows.map(r => { const g = k => { const i = ord.indexOf(k); return i < 0 ? '' : (r[i] || '').trim(); }; const o = { w: g('w'), pos: g('pos'), ipa: g('ipa'), vi: g('vi'), en: g('en'), ex: g('ex').split(' / ').map(s => s.trim()).filter(Boolean), col: g('col'), note: g('note') }; const sn = norm(g('sec')); const sx = sn && secs().find(s => norm(s.n) === sn); if (sx) o.sec = sx.id; return o; }).filter(r => r.w);
}
function dictDialog(after) {
  const L = dicts().map(x => Object.assign({}, x));
  modal('<h2>Link từ điển</h2><p class="sm mut" style="margin-top:-6px">Thêm trang tra từ bạn hay dùng. Viết <b>{w}</b> ở chỗ đặt từ cần tra để mở thẳng trang của từ đó, ví dụ <code>https://dictionary.cambridge.org/dictionary/english/{w}</code>. Link không có {w} sẽ mở trang chủ.</p><div id="dls"></div><button class="btn sm gh" id="dladd" style="margin-top:8px">+ Thêm link</button><div class="row" style="margin-top:16px"><button class="btn sm gh" id="dlrs">Khôi phục mặc định</button><span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="dlok">Lưu</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const rows = () => { $('#dls', m).innerHTML = L.map((d, i) => '<div class="dlr" data-i="' + i + '"><input data-f="n" placeholder="Tên (vd: Cambridge)" value="' + esc(d.n) + '" aria-label="Tên từ điển"><input data-f="u" placeholder="https://…{w}" value="' + esc(d.u) + '" aria-label="Link"><button class="btn sm gh" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Lên">↑</button><button class="btn sm gh dn" data-rm="' + i + '" aria-label="Xoá">⨯</button></div>').join('') || '<p class="mut sm">Chưa có link nào.</p>';
      $$('.dlr', m).forEach(r => $$('input', r).forEach(inp => inp.oninput = () => { L[+r.dataset.i][inp.dataset.f] = inp.value; }));
      $$('[data-rm]', m).forEach(b => b.onclick = () => { L.splice(+b.dataset.rm, 1); rows(); });
      $$('[data-up]', m).forEach(b => b.onclick = () => { const i = +b.dataset.up; [L[i - 1], L[i]] = [L[i], L[i - 1]]; rows(); }); };
    rows();
    $('#dladd', m).onclick = () => { L.push({ n: '', u: '' }); rows(); const I = $$('.dlr input[data-f="n"]', m); I[I.length - 1].focus(); };
    $('#dlrs', m).onclick = () => { L.splice(0, L.length, ...DICT0.map(x => Object.assign({}, x))); rows(); };
    $('#dlok', m).onclick = () => {
      const out = [];
      for (const d of L) { let u = (d.u || '').trim(), n = (d.n || '').trim(); if (!u && !n) continue; if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; if (!/^https?:\/\/[^\s]+\.[^\s]+/.test(u)) { toast('Link “' + (n || u) + '” chưa đúng'); return; } if (!n) { try { n = new URL(u.replace(/\{w\}/g, 'x')).hostname.replace(/^www\./, ''); } catch (e) { n = 'Từ điển'; } } out.push({ n, u }); }
      S.st.dicts = out; save(); closeModal(); after();
    };
  });
}
let tseq = 0;
function newWord(f) { const k = today(); const w = Object.assign({ w: '', pos: '', ipa: '', vi: '', en: '', ex: [], col: '', note: '', sec: curSec() }, f, { id: uid(), d: k, ts: Date.now() + (tseq++ % 1000) / 1000, st: 0, nx: addD(k, 1), mem: false, h: [] }); (S.voc[k] = S.voc[k] || []).push(w); return w; }
// tự điền bằng Claude khi gõ từ mới
const AF = { q: [], run: 0, busy: new Set(), cb: null, edk: null };
function applyAI(w, r, skip) {
  const got = [];
  for (const k of ['pos', 'ipa', 'vi', 'en', 'note']) if (k !== skip && r[k] && typeof r[k] !== 'object' && !String(w[k] || '').trim()) { w[k] = String(r[k]).trim(); got.push(k); }
  if (skip !== 'ex' && Array.isArray(r.ex) && !(w.ex || []).length) { const ex = r.ex.map(x => String(x).trim()).filter(Boolean).slice(0, 3); if (ex.length) { w.ex = ex; got.push('ex'); } }
  if (got.length) w.ai = [...new Set((w.ai || []).concat(got))];
  return got;
}
function autoFill(w) {
  if (!S.ai || S.st.set.auto === false || !w || !w.w || AF.busy.has(w.id)) return;
  if (AIK.every(k => vTxt(w, k).trim())) return;
  AF.busy.add(w.id); AF.q.push(w.id); afPump();
}
function afPump() {
  while (AF.run < 2 && AF.q.length) {
    const id = AF.q.shift(); AF.run++;
    (async () => {
      try {
        let w = findW(id); if (!w || !S.ai) return;
        const r = await timeout(aiLookup(w.w, w.note), 45000);
        w = findW(id); if (!w || !r || typeof r !== 'object') return;
        const e = AF.edk ? AF.edk() : null, got = applyAI(w, r, e && e[0] === id ? e[1] : null);
        if (got.length) saveDay(w.d);
      } catch (e) { if (e && e.message === 'timeout') toast('Claude tra hơi lâu — bấm “Claude điền dòng đang chọn” để thử lại'); else aiErr(e); if (!S.ai) { AF.q.forEach(x => AF.busy.delete(x)); AF.q = []; } }
      finally { AF.run--; AF.busy.delete(id); if (AF.cb) AF.cb(id); afPump(); }
    })();
    if (AF.cb) AF.cb(id);
  }
}
function delWordAsk(w, after) {
  if (!w) return;
  confirmBox('Xoá “' + (w.w || 'từ này') + '” khỏi Vocabulary?', () => { S.voc[w.d] = (S.voc[w.d] || []).filter(x => x.id !== w.id); VSt.pin.delete(w.id); AF.busy.delete(w.id); saveDay(w.d); toast('Đã xoá “' + w.w + '”'); if (after) after(); }, 'Xoá');
}
function secDialog(sec, after) {
  modal('<h2>' + (sec ? 'Phần “' + esc(sec.n) + '”' : 'Tạo phần mới') + '</h2><label class="fld"><span class="f">Tên phần</span><input id="secn" maxlength="40" autocomplete="off" value="' + esc(sec ? sec.n : '') + '" placeholder="Ví dụ: Từ IELTS, Từ SAT, Unit 3…"></label>' + (sec ? '<p class="sm mut">Xoá phần không xoá từ — các từ trong phần này chuyển về “Chưa xếp phần”.</p>' : '<p class="sm mut">Từ mới gõ khi đang mở phần nào sẽ tự vào phần đó. Đổi phần của từng từ ở cột “Phần”.</p>') + '<div class="row" style="margin-top:14px">' + (sec ? '<button class="btn gh dn" id="secdel">Xoá phần</button>' : '') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="secok">' + (sec ? 'Lưu tên' : 'Tạo phần') + '</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const ok = () => { const n = $('#secn').value.trim(); if (!n) { toast('Đặt tên cho phần'); return; } if (secs().some(x => x !== sec && norm(x.n) === norm(n))) { toast('Đã có phần tên này'); return; } if (sec) sec.n = n; else { sec = { id: uid(), n }; secs().push(sec); } save(); closeModal(); if (after) after(sec.id); };
    $('#secok').onclick = ok; $('#secn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    const del = $('#secdel'); if (del) del.onclick = () => confirmBox('Xoá phần “' + sec.n + '”? Các từ vẫn còn trong sổ.', () => { const days = new Set(); allW().forEach(w => { if (w.sec === sec.id) { w.sec = ''; days.add(w.d); } }); days.forEach(saveDay); S.st.vsec = secs().filter(x => x !== sec); save(); if (VSt.sec === sec.id) VSt.sec = 'all'; if (after) after(null); }, 'Xoá phần');
  });
}
reg('tuvung', v => {
  let ed = null;
  if (VSt.sec !== 'all' && VSt.sec !== '_' && !secs().some(s => s.id === VSt.sec)) VSt.sec = 'all';
  const draw = focus => {
    const ws = allW(), t = today(), due = ws.filter(w => isDue(w) && w.vi), rows = vRows(), shown = rows.slice(0, VSt.lim);
    const old = $('.shw', v), sx = old ? old.scrollLeft : 0, sy = old ? old.scrollTop : 0;
    ed = null;
    const mons = {}; ws.forEach(w => { if (inSec(w, VSt.sec)) { const m = w.d.slice(0, 7); mons[m] = (mons[m] || 0) + 1; } });
    if (VSt.mon !== 'all' && !mons[VSt.mon]) mons[VSt.mon] = 0;
    const ml = Object.keys(mons).sort().reverse(), nIn = ws.filter(w => inSec(w, VSt.sec)).length;
    const sc = {}; let none = 0; ws.forEach(w => { const s = secOf(w); if (s) sc[s] = (sc[s] || 0) + 1; else none++; });
    const grp = VSt.sort === 'd' && VSt.mon === 'all' && ml.length > 1, cs = curSec();
    let body = '', pm = null;
    shown.forEach((w, r) => { const m = w.d.slice(0, 7); if (grp && m !== pm) { body += '<tr class="mh"><td class="rh"></td><td colspan="' + (VC.length + 1) + '"><span>' + monL(m) + ' · ' + (mons[m] || 0) + ' từ</span></td></tr>'; pm = m; } body += vRow(w, r, t); });
    const auto = S.ai && S.st.set.auto !== false;
    v.innerHTML = '<div class="top"><div><h1>Vocabulary</h1><p class="sub">' + ws.length + ' từ · ' + ws.filter(w => w.mem).length + ' đã thuộc · ' + due.length + ' đến hạn ôn. Gõ thẳng vào bảng như Google Sheets; mỗi từ được ôn lại sau 1 – 3 – 7 – 14 – 29 – 59 – 119 ngày kể từ ngày ghi.</p>' +
      '<div class="dbar" aria-label="Từ điển tra nhanh"><span class="xs mut" style="font-weight:800">📖 Tra từ:</span><input id="dq" placeholder="' + esc((findW(VSt.sel.id) || {}).w || 'gõ từ cần tra') + '" aria-label="Từ cần tra" autocomplete="off">' + dicts().map((d, i) => '<a class="dlk" data-dk="' + i + '" href="' + esc(dictUrl(d, (findW(VSt.sel.id) || {}).w || '')) + '" target="_blank" rel="noopener noreferrer">' + esc(d.n) + '</a>').join('') + '<button class="dlk add" id="ded2" title="Thêm / sửa / xoá link từ điển">✎ Sửa link</button></div></div><div class="row"><button class="btn" id="vrev"' + (due.length ? '' : ' disabled') + '>Ôn ' + due.length + ' từ đến hạn</button><a class="btn gh" href="#flashcard">Flashcard</a><a class="btn gh" href="#kiemtra">Vocab check</a></div></div>' +
      '<div class="mchips" aria-label="Lọc theo tháng ghi"><button class="mc' + (VSt.mon === 'all' ? ' on' : '') + '" data-mon="all" aria-pressed="' + (VSt.mon === 'all') + '">Mọi tháng · ' + nIn + '</button>' + ml.map(m => '<button class="mc' + (VSt.mon === m ? ' on' : '') + '" data-mon="' + m + '" aria-pressed="' + (VSt.mon === m) + '">' + monL(m) + ' · ' + mons[m] + '</button>').join('') + '</div>' +
      '<div class="row" style="margin-bottom:10px">' + (S.ai ? '<button class="btn sm ac" id="vai">Claude điền dòng đang chọn</button><label class="tk sm" style="margin:0"><input type="checkbox" id="vauto"' + (auto ? ' checked' : '') + '> Tự điền khi gõ từ mới</label>' : '') + '<button class="btn sm gh" id="vimp">Dán từ Excel / Sheets</button><button class="btn sm gh" id="vcp">Copy bảng</button><span class="vzm" role="group" aria-label="Thu phóng bảng"><button class="btn sm gh" id="vzo" aria-label="Thu nhỏ bảng" title="Thu nhỏ bảng"' + (VZ.z <= .5 ? ' disabled' : '') + '>−</button><button class="btn sm gh" id="vz1" title="Về 100%">' + Math.round(VZ.z * 100) + '%</button><button class="btn sm gh" id="vzi" aria-label="Phóng to bảng" title="Phóng to bảng"' + (VZ.z >= 1.5 ? ' disabled' : '') + '>+</button></span><span class="sp"></span><input id="vq" placeholder="Tìm từ hoặc nghĩa" value="' + esc(VSt.q) + '" style="max-width:220px;min-height:38px;padding:6px 10px"><select id="vf" style="width:auto;min-height:38px;padding:6px 10px" aria-label="Lọc">' + [['all', 'Tất cả'], ['due', 'Đến hạn ôn'], ['learn', 'Đang học'], ['mem', 'Đã thuộc'], ['today', 'Ghi hôm nay'], ['nomean', 'Chưa có nghĩa']].map(o => '<option value="' + o[0] + '"' + (VSt.filt === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
      '<div class="shw tb" tabindex="0" role="grid" aria-label="Bảng từ vựng"><table class="sh" style="zoom:' + VZ.z + '"><colgroup><col style="width:46px">' + VC.map(c => '<col style="width:' + c.w + 'px">' + (c.k === IMAFTER ? '<col style="width:' + IMW + 'px">' : '')).join('') + '</colgroup><thead><tr><th class="rh">#</th>' + VC.map((c, i) => '<th data-sort="' + c.k + '"' + (i === 0 ? ' class="c1"' : '') + ' scope="col">' + c.t + (VSt.sort === c.k ? (VSt.dir > 0 ? ' ↑' : ' ↓') : '') + '</th>' + (c.k === IMAFTER ? '<th class="im" scope="col">Ảnh</th>' : '')).join('') + '</tr></thead><tbody>' + body +
      '<tr class="new" data-id="new"><td class="rh">+</td><td data-c="0" class="c1">Gõ từ mới…</td>' + VC.slice(1).map((c, i) => '<td data-c="' + (i + 1) + '" class="rdo">' + (c.k === 'sec' && cs ? '<span class="sct">' + esc(secName(cs)) + '</span>' : c.k === 'vi' && auto ? '<span class="xs">Enter → Claude tự điền</span>' : '') + '</td>' + (c.k === IMAFTER ? '<td class="im"></td>' : '')).join('') + '</tr></tbody></table></div>' +
      '<div class="stabs" role="tablist" aria-label="Phần"><button class="stab' + (VSt.sec === 'all' ? ' on' : '') + '" data-sec="all" role="tab" aria-selected="' + (VSt.sec === 'all') + '">Tất cả <small>' + ws.length + '</small></button>' + secs().map(s => '<button class="stab' + (VSt.sec === s.id ? ' on' : '') + '" data-sec="' + esc(s.id) + '" role="tab" aria-selected="' + (VSt.sec === s.id) + '">' + esc(s.n) + ' <small>' + (sc[s.id] || 0) + '</small>' + (VSt.sec === s.id ? '<span class="stm" title="Đổi tên / xoá phần">▾</span>' : '') + '</button>').join('') + (secs().length && none ? '<button class="stab' + (VSt.sec === '_' ? ' on' : '') + '" data-sec="_" role="tab" aria-selected="' + (VSt.sec === '_') + '">Chưa xếp phần <small>' + none + '</small></button>' : '') + '<button class="stab add" id="secadd">+ Phần mới</button></div>' +
      (rows.length > VSt.lim ? '<button class="btn gh sm" id="vmore" style="margin-top:10px">Hiện thêm ' + (rows.length - VSt.lim) + ' dòng</button>' : '') +
      '<p class="xs mut" style="margin-top:10px">' + (auto ? 'Gõ từ ở dòng cuối rồi Enter: Claude tự điền loại từ, phiên âm, 2 nghĩa, ví dụ, ghi chú vào các ô còn trống. Ô tô tím nhạt là ô Claude vừa điền — bấm vào rồi Enter để xác nhận hoặc sửa lại. ' : '') + 'Bấm 1 lần để chọn ô, bấm lần nữa (hoặc gõ luôn, Enter, F2) để sửa. Enter: lưu và xuống dòng · Tab: sang phải · Shift + Enter trong cột Ví dụ: xuống dòng · Esc: huỷ · Delete: xoá ô (Delete ở cột Từ: xoá cả từ) · Ctrl + C / Ctrl + V như bảng tính. Bấm số thứ tự để xem lịch ôn, nghe phát âm hoặc xoá từ. Các phần (tab dưới bảng) do bạn tự tạo; bấm lại tab đang mở để đổi tên hoặc xoá.</p>';
    const W = $('.shw', v); W.scrollLeft = sx; W.scrollTop = sy;
    mark(); if (focus) W.focus({ preventScroll: true });
    bind();
  };
  const ids = () => [...$$('tbody tr[data-id]', v)].map(tr => tr.dataset.id);
  const tdOf = s => { const tr = $('tbody tr[data-id="' + cssq(s.id) + '"]', v); return tr ? tr.querySelector('td[data-c="' + s.c + '"]') : null; };
  const ensure = td => { const W = $('.shw', v); if (!W) return; const r = td.getBoundingClientRect(), b = W.getBoundingClientRect(), top = b.top + 38, left = b.left + (46 + VC[0].w) * VZ.z; if (r.top < top) W.scrollTop -= top - r.top; else if (r.bottom > b.bottom - 2) W.scrollTop += r.bottom - b.bottom + 2; if (td.dataset.c !== '0') { if (r.left < left) W.scrollLeft -= left - r.left; else if (r.right > b.right - 2) W.scrollLeft += r.right - b.right + 2; } };
  const mark = () => { if (VSt.dUpd) try { VSt.dUpd(); } catch (e) {} $$('td.sel', v).forEach(x => x.classList.remove('sel')); let td = tdOf(VSt.sel); if (!td) { VSt.sel = { id: 'new', c: 0 }; td = tdOf(VSt.sel); } if (td) { td.classList.add('sel'); ensure(td); } };
  const move = (dr, dc) => { const L = ids(); let r = L.indexOf(VSt.sel.id); if (r < 0) r = L.length - 1; r = Math.max(0, Math.min(L.length - 1, r + dr)); let c = Math.max(0, Math.min(VC.length - 1, VSt.sel.c + dc)); if (L[r] === 'new') c = 0; VSt.sel = { id: L[r], c }; mark(); };
  const refreshRow = id => {
    const tr = $('tbody tr[data-id="' + cssq(id) + '"]', v), w = findW(id); if (!tr || !w) return;
    tr.classList.toggle('ld', AF.busy.has(id));
    $$('td[data-c]', tr).forEach(td => { if (td.classList.contains('ed')) return; const i = +td.dataset.c, c = VC[i]; td.className = tdCls(w, c, i) + (VSt.sel.id === id && VSt.sel.c === i ? ' sel' : ''); td.innerHTML = vCell(w, c.k, today()); td.title = c.ro || c.chk ? '' : ((w.ai || []).includes(c.k) ? 'Claude điền — Enter để xác nhận hoặc sửa. ' : '') + vTxt(w, c.k); });
  };
  AF.cb = refreshRow; AF.edk = () => ed ? [ed.id, VC[ed.c].k] : null;
  const unAI = (w, k) => { if (w.ai && w.ai.includes(k)) { w.ai = w.ai.filter(x => x !== k); if (!w.ai.length) delete w.ai; return true; } return false; };
  const commit = () => {
    if (!ed) return null; const { id, c, el } = ed; ed = null; const k = VC[c].k, val = el.value; let nid = null;
    if (VC[c].sel) { const w = findW(id); if (w && val !== '__new' && (w.sec || '') !== val) { w.sec = val; saveDay(w.d); } return id; }
    if (id === 'new') { if (k === 'w' && val.trim()) { const w = newWord({ w: val.trim() }); VSt.pin.add(w.id); saveDay(w.d); nid = w.id; autoFill(w); } }
    else { const w = findW(id); if (w) { if (k === 'w' && !val.trim()) setTimeout(() => delWordAsk(w, () => draw(true)), 0); else { const nv = k === 'ex' ? val.split('\n').map(s => s.trim()).filter(Boolean) : val.trim(); let ch = false; if (JSON.stringify(nv) !== JSON.stringify(w[k] || (k === 'ex' ? [] : ''))) { w[k] = nv; ch = true; } if (unAI(w, k)) ch = true; if (ch) saveDay(w.d); } } }
    return nid || id;
  };
  const startEdit = init => {
    const s = VSt.sel; if (s.id === 'new' && s.c !== 0) { s.c = 0; mark(); }
    const col = VC[s.c], td = tdOf(s); if (!td) return;
    if (col.chk) { const w = findW(s.id); if (w) { w.mem = !w.mem; saveDay(w.d); draw(true); } return; }
    if (col.ro) return;
    if (col.sel) {
      const w = findW(s.id); if (!w) return;
      const el = document.createElement('select'); el.setAttribute('aria-label', 'Phần');
      el.innerHTML = '<option value="">— Chưa xếp phần</option>' + secs().map(x => '<option value="' + esc(x.id) + '"' + (secOf(w) === x.id ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('') + '<option value="__new">+ Tạo phần mới…</option>';
      td.classList.add('ed'); td.textContent = ''; td.append(el); ed = { id: s.id, c: s.c, el };
      const done = tab => { if (!(ed && ed.el === el)) return; const val = el.value; commit(); if (val === '__new') { draw(false); secDialog(null, nid => { if (nid) { w.sec = nid; saveDay(w.d); } draw(true); }); return; } draw(true); if (tab) move(0, tab); };
      el.addEventListener('change', () => done(0));
      el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); ed = null; draw(true); } else if (e.key === 'Enter') { e.preventDefault(); done(0); } else if (e.key === 'Tab') { e.preventDefault(); done(e.shiftKey ? -1 : 1); } });
      el.addEventListener('blur', () => done(0));
      el.focus(); return;
    }
    const w = s.id === 'new' ? null : findW(s.id), cur = w ? (col.k === 'ex' ? (w.ex || []).join('\n') : String(w[col.k] || '')) : '';
    const el = document.createElement(col.k === 'ex' ? 'textarea' : 'input'); el.value = init != null ? init : cur; el.setAttribute('aria-label', col.t); el.spellcheck = false;
    if (s.id === 'new') { el.placeholder = S.ai && S.st.set.auto !== false ? 'Gõ từ rồi Enter — Claude tự điền' : 'Gõ từ rồi Enter'; el.autocomplete = 'off'; }
    td.classList.add('ed'); td.textContent = ''; td.append(el); ed = { id: s.id, c: s.c, el };
    el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) {}
    el.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); ed = null; draw(true); return; }
      if (e.key === 'Enter' && !(col.k === 'ex' && e.shiftKey)) { e.preventDefault(); const was = s.id, nid = commit(); if (was === 'new') VSt.sel = { id: 'new', c: 0 }; else VSt.sel = { id: nid, c: s.c }; draw(true); if (was !== 'new') move(1, 0); return; }
      if (e.key === 'Tab') { e.preventDefault(); const nid = commit(); VSt.sel = { id: nid, c: s.c }; draw(true); move(0, e.shiftKey ? -1 : 1); }
    });
    el.addEventListener('blur', () => {
      if (!(ed && ed.el === el)) return; const was = s.id, nid = commit();
      if (was === 'new' && nid !== 'new') { VSt.sel = { id: nid, c: s.c }; draw(false); return; }
      const w = findW(nid); td.classList.remove('ed'); if (w) { const i = s.c; td.className = tdCls(w, col, i) + (VSt.sel.id === nid && VSt.sel.c === i ? ' sel' : ''); td.innerHTML = vCell(w, col.k, today()); td.title = vTxt(w, col.k); } else td.innerHTML = 'Gõ từ mới…';
    });
  };
  const bind = () => {
    const W = $('.shw', v);
    $('#vrev').onclick = reviewDue;
    const ai = $('#vai'); if (ai) ai.onclick = () => aiFillWord(findW(VSt.sel.id), () => draw(true));
    const au = $('#vauto'); if (au) au.onchange = () => { S.st.set.auto = au.checked; save(); toast(au.checked ? 'Đã bật tự điền khi gõ từ mới' : 'Đã tắt tự điền'); draw(); };
    $('#vimp').onclick = () => importDlg('');
    window.LVIMG.hydrate(W);
    const setZ = z => { VZ.z = Math.round(Math.max(.5, Math.min(1.5, z)) * 10) / 10; try { localStorage.setItem('lv_vzoom', VZ.z); } catch (e) {} draw(); };
    $('#vzo').onclick = () => setZ(VZ.z - .1); $('#vzi').onclick = () => setZ(VZ.z + .1); $('#vz1').onclick = () => setZ(1);
    // từ điển: link luôn theo từ trong ô tra, nếu trống thì theo từ đang chọn
    const dq = $('#dq'), dUpd = () => { const w = dq.value.trim() || (findW(VSt.sel.id) || {}).w || ''; dq.placeholder = (findW(VSt.sel.id) || {}).w || 'gõ từ cần tra'; $$('[data-dk]', v).forEach(a => { const d = dicts()[+a.dataset.dk]; if (d) a.href = dictUrl(d, w); }); };
    dq.oninput = dUpd; dq.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const a = $('[data-dk]', v); if (a) { dUpd(); a.click(); } } });
    VSt.dUpd = dUpd;
    $('#ded2').onclick = () => dictDialog(() => draw());
    // cột ảnh
    const imgFor = async (w, files) => { const f = files.find(x => /^image\//.test(x.type)); if (!f) return; try { toast('Đang lưu ảnh…'); const r = await window.LVIMG.put(f, 640, .8); const old = w.img; w.img = r.id; saveDay(w.d); draw(true); if (old) window.LVIMG.del(old); } catch (e) { toast((e && e.msg) || 'Chưa lưu được ảnh'); } };
    $$('td.im[data-im]', W).forEach(td => {
      td.addEventListener('dragover', e => { e.preventDefault(); td.classList.add('dz'); });
      td.addEventListener('dragleave', () => td.classList.remove('dz'));
      td.addEventListener('drop', e => { e.preventDefault(); td.classList.remove('dz'); const w = findW(td.dataset.im); if (w) imgFor(w, [...(e.dataTransfer.files || [])]); });
      td.onclick = async e => {
        e.stopPropagation(); const w = findW(td.dataset.im); if (!w) return;
        if (!w.img) { const fs = await window.LVIMG.pick(false); if (fs.length) imgFor(w, fs); return; }
        const u = await window.LVIMG.url(w.img);
        modal('<div class="row"><h2 style="margin:0;flex:1">' + esc(w.w) + '</h2><button class="btn sm gh" data-x>Đóng</button></div>' + (u ? '<img src="' + esc(u) + '" alt="" style="display:block;max-width:100%;max-height:60vh;margin:12px auto;border-radius:12px">' : '<p class="mut">Không tải được ảnh.</p>') + '<div class="row" style="justify-content:flex-end"><button class="btn gh dn sm" id="imdel">Xoá ảnh</button><button class="btn sm" id="imchg">Đổi ảnh khác</button></div>', m => {
          m.querySelector('[data-x]').onclick = closeModal;
          $('#imdel').onclick = () => { const old = w.img; delete w.img; saveDay(w.d); closeModal(); draw(true); window.LVIMG.del(old); };
          $('#imchg').onclick = async () => { closeModal(); const fs = await window.LVIMG.pick(false); if (fs.length) imgFor(w, fs); };
        });
      };
    });
    $('#vcp').onclick = async () => { const rows = vRows(), txt = VC.map(c => c.k === 'st' ? 'Số lần đã ôn' : c.t).join('\t') + '\n' + rows.map(w => VC.map(c => vTxt(w, c.k).replace(/[\t\n]/g, ' ')).join('\t')).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Đã copy ' + rows.length + ' dòng — dán vào Excel hoặc Google Sheets'); } catch (e) { modal('<h2>Copy bảng</h2><textarea rows="10" readonly>' + esc(txt) + '</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-x>Đóng</button></div>', m => { m.querySelector('[data-x]').onclick = closeModal; m.querySelector('textarea').select(); }); } };
    $('#vf').onchange = e => { VSt.filt = e.target.value; VSt.pin.clear(); draw(); };
    $('#vq').oninput = e => { VSt.q = e.target.value; clearTimeout(window.__vqt); window.__vqt = setTimeout(() => { VSt.pin.clear(); draw(); const i = $('#vq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    const mb = $('#vmore'); if (mb) mb.onclick = () => { VSt.lim += 400; draw(); };
    $$('[data-mon]', v).forEach(b => b.onclick = () => { VSt.mon = b.dataset.mon; VSt.pin.clear(); draw(true); });
    $$('[data-sec]', v).forEach(b => b.onclick = e => {
      const id = b.dataset.sec;
      if (id !== 'all' && id !== '_' && (VSt.sec === id || e.target.closest('.stm'))) { secDialog(secs().find(x => x.id === id), () => draw(true)); return; }
      VSt.sec = id; VSt.pin.clear(); draw(true);
    });
    $('#secadd').onclick = () => secDialog(null, id => { if (id) { VSt.sec = id; VSt.pin.clear(); } draw(true); });
    $$('th[data-sort]', v).forEach(th => th.onclick = () => { const k = th.dataset.sort; if (VSt.sort === k) VSt.dir *= -1; else { VSt.sort = k; VSt.dir = 1; } VSt.pin.clear(); draw(); });
    W.addEventListener('click', e => {
      const more = e.target.closest('[data-more]'); if (more) { wordDetails(findW(more.dataset.more), () => draw(true)); return; }
      if (e.target.matches('input[data-mem]')) return;
      const td = e.target.closest('td[data-c]'); if (!td || td.classList.contains('ed')) return;
      const s = { id: td.parentElement.dataset.id, c: +td.dataset.c };
      if (VSt.sel.id === s.id && VSt.sel.c === s.c && !VC[s.c].ro && !VC[s.c].chk) startEdit(null); else { VSt.sel = s; mark(); W.focus({ preventScroll: true }); }
    });
    W.addEventListener('dblclick', e => { const td = e.target.closest('td[data-c]'); if (td && !td.classList.contains('ed')) { VSt.sel = { id: td.parentElement.dataset.id, c: +td.dataset.c }; startEdit(null); } });
    W.addEventListener('change', e => { if (!e.target.matches('input[data-mem]')) return; const w = findW(e.target.closest('tr').dataset.id); if (w) { w.mem = e.target.checked; saveDay(w.d); VSt.sel = { id: w.id, c: VC.length - 1 }; draw(true); } });
    W.addEventListener('keydown', e => {
      if (ed) return; const k = e.key;
      const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (mv) { e.preventDefault(); move(...mv); return; }
      if (k === 'Tab') { e.preventDefault(); move(0, e.shiftKey ? -1 : 1); return; }
      if (k === 'Enter' || k === 'F2') { e.preventDefault(); startEdit(null); return; }
      if (k === ' ' && VC[VSt.sel.c].chk) { e.preventDefault(); startEdit(null); return; }
      if ((k === 'Delete' || k === 'Backspace') && VSt.sel.id !== 'new') { const c = VC[VSt.sel.c]; if (c.ro || c.chk) return; if (c.k === 'w') { e.preventDefault(); delWordAsk(findW(VSt.sel.id), () => draw(true)); return; } e.preventDefault(); const w = findW(VSt.sel.id); if (w) { w[c.k] = c.k === 'ex' ? [] : ''; unAI(w, c.k); saveDay(w.d); draw(true); } return; }
      if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { const c = VC[VSt.sel.c]; if (c.ro || c.chk) return; e.preventDefault(); startEdit(c.sel ? null : k); }
    });
    W.addEventListener('copy', e => { if (ed) return; const w = findW(VSt.sel.id); if (!w) return; e.clipboardData.setData('text/plain', vTxt(w, VC[VSt.sel.c].k)); e.preventDefault(); });
    W.addEventListener('paste', e => {
      if (ed) return; const txt = (e.clipboardData || window.clipboardData).getData('text/plain') || ''; if (!txt.trim()) return; e.preventDefault();
      if (/[\t\n]/.test(txt.trim())) { importDlg(txt); return; }
      const s = VSt.sel, c = VC[s.c]; if (c.ro || c.chk) return;
      if (s.id === 'new') { const w = newWord({ w: txt.trim() }); VSt.pin.add(w.id); saveDay(w.d); autoFill(w); draw(true); return; }
      const w = findW(s.id); if (!w) return;
      if (c.sel) { const sx = secs().find(x => norm(x.n) === norm(txt)); if (!sx) { toast('Chưa có phần tên “' + txt.trim() + '”'); return; } w.sec = sx.id; }
      else { w[c.k] = c.k === 'ex' ? txt.split(' / ').map(x => x.trim()).filter(Boolean) : txt.trim(); unAI(w, c.k); }
      saveDay(w.d); draw(true);
    });
  };
  const importDlg = txt => modal('<h2>Dán từ Excel / Google Sheets</h2><p class="sm mut" style="margin-top:-4px">Mỗi dòng một từ, các cột theo thứ tự: <b>Từ · Loại từ · Phiên âm · Nghĩa Anh–Việt · Nghĩa Anh–Anh · Ví dụ · Ghi chú · Phần</b> (chỉ cột Từ là bắt buộc; nhiều ví dụ ngăn bằng “ / ”). Dòng tiêu đề sẽ tự bỏ qua.' + (curSec() ? ' Từ không ghi phần sẽ vào phần <b>' + esc(secName(curSec())) + '</b>.' : '') + '</p><textarea id="imtx" rows="8" placeholder="mitigate&#9;v&#9;/ˈmɪtɪɡeɪt/&#9;làm giảm nhẹ">' + esc(txt) + '</textarea><p class="sm" id="imn"></p><div class="row" style="justify-content:flex-end"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="imok">Thêm vào sổ</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const cnt = () => { const n = parseTSV($('#imtx').value).length; $('#imn').textContent = n ? 'Sẽ thêm ' + n + ' từ, ngày ghi hôm nay.' : 'Chưa có dòng nào hợp lệ.'; return n; };
    $('#imtx').oninput = cnt; cnt();
    $('#imok').onclick = () => { const L = parseTSV($('#imtx').value); if (!L.length) return; const ex = new Set(allW().map(w => norm(w.w))); let dup = 0; for (const f of L) { if (ex.has(norm(f.w))) dup++; const w = newWord(f); VSt.pin.add(w.id); } saveDay(today()); closeModal(); toast('Đã thêm ' + L.length + ' từ' + (dup ? ' (' + dup + ' từ đã có sẵn trong sổ)' : '')); draw(true); };
  });
  draw(true);
  return () => { if (ed) commit(); VSt.pin.clear(); AF.cb = null; AF.edk = null; };
});
function wordDetails(w, redraw) {
  if (!w) return;
  modal('<div class="row"><div class="word" style="font-size:30px;flex:1;min-width:0;overflow-wrap:anywhere">' + esc(w.w) + '</div><button class="btn sm gh" data-x>Đóng</button></div><div class="ipa">' + esc([w.pos, w.ipa].filter(Boolean).join(' · ')) + ' <button class="btn sm gh" id="dsay">Nghe</button></div>' +
    (w.vi ? '<p style="margin:10px 0 0;font-size:18px"><b>' + esc(w.vi) + '</b></p>' : '<p class="mut">Chưa có nghĩa tiếng Việt — từ này chưa được đưa vào kiểm tra.</p>') + (w.en ? '<p class="mut" style="margin:4px 0 0">' + esc(w.en) + '</p>' : '') +
    ((w.ex || []).length ? '<ul class="sm" style="padding-left:18px">' + w.ex.map(x => '<li><i>' + esc(x) + '</i></li>').join('') + '</ul>' : '') + (w.col ? '<p class="sm"><b>Collocation:</b> ' + esc(w.col) + '</p>' : '') + (w.note ? '<p class="sm mut">' + esc(w.note) + '</p>' : '') +
    (w.img ? '<img data-img="' + esc(w.img) + '" alt="" style="display:block;max-width:100%;max-height:240px;border-radius:12px;margin-top:10px">' : '') +
    '<h3 style="margin-top:14px">Lịch học thuộc (ghi ngày ' + fd(w.d) + ')</h3><div class="srs">' + chips(w) + '</div>' +
    ((w.h || []).length ? '<p class="xs mut" style="margin-top:8px">Lịch sử: ' + w.h.map(x => fds(x[0]) + (x[1] ? ' ✓' : ' ✗')).join(' · ') + '</p>' : '') +
    '<div class="row" style="margin-top:16px">' + (S.ai ? '<button class="btn sm ac" id="dai">Claude điền ô trống</button>' : '') + '<button class="btn sm gh" id="ded">Sửa đầy đủ</button><span class="sp"></span><button class="btn sm gh dn" id="ddel">Xoá từ</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal; window.LVIMG.hydrate(m);
    $('#dsay').onclick = () => speak(w.w);
    const ai = $('#dai'); if (ai) ai.onclick = () => { closeModal(); aiFillWord(w, redraw); };
    $('#ddel').onclick = () => delWordAsk(w, redraw);
    $('#ded').onclick = () => modal('<h2>Sửa từ</h2>' + wordForm(w) + '<div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="vok">Lưu</button></div>', m2 => {
      m2.querySelector('[data-x]').onclick = closeModal;
      $('#vok').onclick = () => { const f = readForm(); if (!f.w) { toast('Cần có từ'); return; } Object.assign(w, f); saveDay(w.d); closeModal(); redraw(); };
    });
  });
}
function reviewDue() {
  const list = shuffle(allW().filter(w => isDue(w) && w.vi)); if (!list.length) { toast('Không có từ nào đến hạn'); return; }
  let i = 0, ok = 0;
  const step = () => {
    if (i >= list.length) { modal('<h2>Xong buổi ôn</h2><p>Bạn nhớ <b>' + ok + '/' + list.length + '</b> từ. Các từ quên sẽ được hỏi lại vào ngày mai.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x>Đóng</button></div>', m => m.querySelector('[data-x]').onclick = () => { closeModal(); route(true); }); return; }
    const w = list[i];
    modal('<div class="row"><span class="chip">Ôn từ đến hạn · ' + (i + 1) + '/' + list.length + '</span><span class="sp"></span><button class="btn sm gh" data-x>Dừng</button></div><div class="word" style="margin-top:14px">' + esc(w.w) + '</div><div class="ipa">' + esc([w.pos, w.ipa].filter(Boolean).join(' · ')) + ' <button class="btn sm gh" data-say>Nghe</button></div><div id="ans" hidden style="margin-top:14px"><p style="margin:0;font-size:19px"><b>' + esc(w.vi) + '</b></p>' + (w.en ? '<p class="mut" style="margin:4px 0 0">' + esc(w.en) + '</p>' : '') + (w.ex && w.ex[0] ? '<p class="sm" style="margin:8px 0 0"><i>' + esc(w.ex[0]) + '</i></p>' : '') + '</div><div class="row" style="margin-top:18px" id="rb"><button class="btn" id="show">Xem nghĩa</button></div>', m => {
      m.querySelector('[data-x]').onclick = () => { closeModal(); route(true); };
      m.querySelector('[data-say]').onclick = () => speak(w.w);
      $('#show').onclick = () => { $('#ans').hidden = false; $('#rb').innerHTML = '<button class="btn" id="y">Mình nhớ</button><button class="btn gh" id="n">Chưa nhớ</button>'; $('#y').onclick = () => { review(w, true); ok++; i++; step(); }; $('#n').onclick = () => { review(w, false); i++; step(); }; $('#y').focus(); };
    });
  };
  step();
}

// ---------- phản xạ (popup)
let lastPop = Date.now();
// Xáo kiểu rút bài: mỗi vòng hỏi lần lượt mọi từ CHƯA THUỘC theo thứ tự ngẫu nhiên, không lặp, hết vòng mới xáo lại.
// Từ đã tick "Đã thuộc" không bao giờ được hỏi; tick giữa vòng thì từ đó bị bỏ khỏi vòng ngay.
let popQ = LS.get('lv_popq') || [], popLast = LS.get('lv_poplast') || '';
function pickWord() {
  const by = new Map(allW().map(w => [w.id, w]));
  const ok = w => w && !w.mem && String(w.w || '').trim() && String(w.vi || '').trim();
  popQ = (Array.isArray(popQ) ? popQ : []).filter(id => ok(by.get(id)));
  if (!popQ.length) {
    const ids = [...by.values()].filter(ok).map(w => w.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    if (ids.length > 1 && ids[0] === popLast) ids.push(ids.shift()); // không hỏi lại đúng từ vừa hỏi khi sang vòng mới
    popQ = ids;
  }
  const id = popQ.shift(); if (!id) return null;
  popLast = id; LS.set('lv_popq', popQ); LS.set('lv_poplast', popLast);
  return by.get(id);
}
function popWord(auto) {
  if (modalEl || $('.lock')) return;
  if (auto && (S.busy || (P.run && P.mode === 'focus'))) { if (P.run && P.mode === 'focus') pendPop = true; return; }
  const w = pickWord(); if (!w) { if (!auto) toast('Không còn từ chưa thuộc nào để hỏi'); return; } lastPop = Date.now();
  const ev = Math.random() < .5;
  const head = '<div class="row"><span class="chip">Phản xạ từ vựng</span><span class="sp"></span><button class="btn sm gh" data-x>Để sau</button></div>';
  const ans = '<div id="ans" hidden style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px"><div class="word" style="font-size:26px">' + esc(w.w) + ' <span class="ipa">' + esc(w.ipa) + '</span></div><p style="margin:4px 0 0;font-size:18px"><b>' + esc(w.vi) + '</b></p>' + (w.en ? '<p class="mut" style="margin:4px 0 0">' + esc(w.en) + '</p>' : '') + (w.ex && w.ex[0] ? '<p class="sm" style="margin:8px 0 0"><i>' + esc(w.ex[0]) + '</i></p>' : '') + '</div>';
  if (ev) {
    modal(head + '<div class="word" style="margin-top:14px">' + esc(w.w) + '</div><div class="ipa">' + esc([w.pos, w.ipa].filter(Boolean).join(' · ')) + ' <button class="btn sm gh" data-say>Nghe</button></div><p class="mut">Từ này nghĩa là gì? Nghĩ trong đầu rồi bấm xem.</p>' + ans.replace('<div class="word" style="font-size:26px">' + esc(w.w) + ' <span class="ipa">' + esc(w.ipa) + '</span></div>', '') + '<div class="row" style="margin-top:14px" id="rb"><button class="btn" id="show">Xem nghĩa</button></div>', m => {
      m.querySelector('[data-x]').onclick = closeModal; m.querySelector('[data-say]').onclick = () => speak(w.w);
      $('#show').onclick = () => { $('#ans').hidden = false; $('#rb').innerHTML = '<button class="btn" id="y">Mình nhớ</button><button class="btn gh" id="n">Chưa nhớ</button>'; $('#y').onclick = () => { review(w, true); closeModal(); toast('Tốt lắm!'); }; $('#n').onclick = () => { review(w, false); closeModal(); toast('Sẽ hỏi lại từ này vào ngày mai'); }; };
    });
  } else {
    modal(head + '<p class="mut" style="margin:14px 0 4px">Từ tiếng Anh nào có nghĩa:</p><div class="word" style="font-size:28px">' + esc(w.vi) + '</div>' + (w.pos ? '<div class="ipa">(' + esc(w.pos) + ')</div>' : '') + '<input id="pin" style="margin-top:12px" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ tiếng Anh">' + ans + '<div class="row" style="margin-top:14px" id="rb"><button class="btn" id="chk">Kiểm tra</button><button class="btn gh" id="giv">Chịu, xem đáp án</button></div>', m => {
      m.querySelector('[data-x]').onclick = closeModal;
      const fin = good => { const snap = clone(w); $('#ans').hidden = false; $('#pin').disabled = true; $('#rb').innerHTML = good ? '<span class="chip" style="color:var(--ok)">Chính xác!</span><span class="sp"></span><button class="btn" id="cl">Đóng</button>' : '<span class="chip" style="color:var(--bad)">Chưa đúng</span><span class="sp"></span><button class="btn gh" id="ov">Mình gõ sai chính tả thôi</button><button class="btn" id="cl">Đóng</button>'; review(w, good); $('#cl').onclick = closeModal; const o = $('#ov'); if (o) o.onclick = () => { Object.assign(w, snap); review(w, true); closeModal(); }; };
      $('#chk').onclick = () => fin(norm($('#pin').value) === norm(w.w));
      $('#giv').onclick = () => fin(false);
      $('#pin').addEventListener('keydown', e => { if (e.key === 'Enter') $('#chk').click(); });
    });
  }
}
setInterval(() => { const iv = +S.st.set.pop; if (!iv || S.mode === 'init') return; if (document.visibilityState === 'visible' && Date.now() - lastPop >= iv * 60000) popWord(true); }, 30000);

// ---------- TRANG: Flashcard (tự lấy từ Vocabulary)
const FC = { deck: [], i: 0, flip: false, ok: new Set(), bad: new Set(), o: { sec: 'all', mon: 'all', grp: 'learn', ord: 'rand', side: 'en', srs: true }, on: false };
function fcPool(o) {
  const t = today();
  return allW().filter(w => String(w.w || '').trim() && (String(w.vi || '').trim() || String(w.en || '').trim()) && inSec(w, o.sec) && (o.mon === 'all' || w.d.slice(0, 7) === o.mon) && (o.grp === 'all' || (o.grp === 'learn' && !w.mem) || (o.grp === 'due' && isDue(w)) || (o.grp === 'today' && w.d === t) || (o.grp === 'mem' && w.mem)));
}
reg('flashcard', v => {
  let kd = null, px = null;
  const setup = () => {
    const ws = allW().filter(w => String(w.w || '').trim()), o = FC.o, n = fcPool(o).length, mons = [...new Set(ws.map(w => w.d.slice(0, 7)))].sort().reverse();
    if (o.sec !== 'all' && o.sec !== '_' && !secs().some(x => x.id === o.sec)) o.sec = 'all';
    const sel = (id, lab, opts, cur) => '<label class="fld"><span class="f">' + lab + '</span><select id="' + id + '">' + opts.map(([a, b]) => '<option value="' + esc(a) + '"' + (cur === a ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select></label>';
    v.innerHTML = '<div class="top"><div><h1>Flashcard</h1><p class="sub">Thẻ lấy tự động từ <a href="#tuvung">Vocabulary</a> — thêm hay sửa từ ở đó là thẻ cập nhật theo. ' + ws.length + ' từ trong sổ.</p></div></div>' +
      (ws.length ? '<section class="card" style="max-width:720px"><div class="grid g2">' +
        sel('fsec', 'Phần', [['all', 'Mọi phần']].concat(secs().map(x => [x.id, x.n])).concat(secs().length ? [['_', 'Chưa xếp phần']] : []), o.sec) +
        sel('fmon', 'Tháng ghi', [['all', 'Mọi tháng']].concat(mons.map(m => [m, monL(m)])), o.mon) +
        sel('fgrp', 'Lấy những từ', [['learn', 'Chưa thuộc'], ['due', 'Đến hạn ôn hôm nay'], ['today', 'Ghi hôm nay'], ['mem', 'Đã thuộc'], ['all', 'Tất cả']], o.grp) +
        sel('ford', 'Thứ tự', [['rand', 'Xáo trộn'], ['new', 'Mới ghi trước'], ['old', 'Ghi lâu nhất trước'], ['az', 'A → Z']], o.ord) +
        sel('fside', 'Mặt trước', [['en', 'Từ tiếng Anh → đoán nghĩa'], ['vi', 'Nghĩa → đoán từ tiếng Anh']], o.side) +
        '</div><label class="tk" style="margin-top:12px"><input type="checkbox" id="fsrs"' + (o.srs ? ' checked' : '') + '> Từ nào đang đến hạn ôn thì tính “Nhớ / Chưa nhớ” vào lịch ôn</label>' +
        '<div class="row" style="margin-top:14px"><button class="btn" id="fgo"' + (n ? '' : ' disabled') + '>Học ' + n + ' thẻ</button>' + (n ? '' : '<span class="sm mut">Không có từ nào khớp bộ lọc.</span>') + '</div></section>' :
        '<div class="empty">Chưa có từ nào. <a href="#tuvung">Ghi từ vào Vocabulary</a> rồi quay lại đây.</div>');
    const g = $('#fgo'); if (!g) return;
    const rd = () => { Object.assign(o, { sec: $('#fsec').value, mon: $('#fmon').value, grp: $('#fgrp').value, ord: $('#ford').value, side: $('#fside').value, srs: $('#fsrs').checked }); setup(); };
    $$('#fsec,#fmon,#fgrp,#ford,#fside,#fsrs', v).forEach(x => x.onchange = rd);
    g.onclick = () => start(fcPool(o));
  };
  const start = L => {
    const o = FC.o;
    L = o.ord === 'rand' ? shuffle(L.slice()) : L.slice().sort((a, b) => o.ord === 'az' ? norm(a.w).localeCompare(norm(b.w)) : o.ord === 'new' ? (b.d < a.d ? -1 : b.d > a.d ? 1 : (b.ts || 0) - (a.ts || 0)) : (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.ts || 0) - (b.ts || 0)));
    Object.assign(FC, { deck: L.map(w => w.id), i: 0, flip: false, ok: new Set(), bad: new Set(), on: true }); card();
  };
  const face = (w, back) => {
    const o = FC.o, pos = w.pos ? '<span class="pill">' + esc(w.pos) + '</span>' : '', ipa = w.ipa ? '<span class="fcipa">' + esc(w.ipa) + '</span>' : '';
    const word = '<div class="word">' + esc(w.w) + '</div><div class="row" style="justify-content:center;gap:8px;margin-top:6px">' + pos + ipa + '<button class="btn gh sm" data-say aria-label="Nghe phát âm">🔊 Nghe</button></div>';
    const mean = (w.vi ? '<div class="fcvi">' + esc(w.vi) + '</div>' : '') + (w.en ? '<div class="fcen">' + esc(w.en) + '</div>' : '');
    const more = ((w.ex || []).length ? '<ul class="fcex">' + w.ex.slice(0, 3).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + (w.col ? '<p class="xs" style="margin:8px 0 0"><b>Collocation:</b> ' + esc(w.col) + '</p>' : '') + (w.note ? '<p class="xs mut" style="margin:8px 0 0">' + esc(w.note) + '</p>' : '');
    const pic = w.img ? '<img class="fcimg" data-img="' + esc(w.img) + '" alt="">' : '';
    if (o.side === 'en') return back ? pic + word + '<hr>' + mean + more : word + '<p class="xs mut" style="margin-top:18px">Nghĩa là gì? Bấm thẻ hoặc phím cách để lật.</p>';
    return back ? mean + '<hr>' + pic + word + more : pic + mean + '<p class="xs mut" style="margin-top:18px">Từ tiếng Anh là gì? Bấm thẻ hoặc phím cách để lật.</p>';
  };
  const card = () => {
    if (FC.i >= FC.deck.length) return done();
    const w = findW(FC.deck[FC.i]); if (!w) { FC.deck.splice(FC.i, 1); return card(); }
    const N = FC.deck.length, mk = FC.ok.has(w.id) ? 'ok' : FC.bad.has(w.id) ? 'bad' : '';
    v.innerHTML = '<div class="top"><div><h1>Flashcard</h1><p class="sub">Thẻ ' + (FC.i + 1) + '/' + N + ' · nhớ ' + FC.ok.size + ' · chưa nhớ ' + FC.bad.size + (isDue(w) ? ' · <b>từ đến hạn ôn</b>' : '') + '</p></div><div class="row"><button class="btn gh sm" id="fend">Kết thúc</button></div></div>' +
      '<div class="meter" style="max-width:720px;margin:0 auto 14px" aria-hidden="true"><i style="width:' + ((FC.i) / N * 100).toFixed(1) + '%"></i></div>' +
      '<div class="fcw"><div class="fc' + (FC.flip ? ' fl' : '') + (mk ? ' ' + mk : '') + '" id="fcard" tabindex="0" role="button" aria-label="Thẻ ' + esc(FC.o.side === 'en' ? w.w : (w.vi || w.en)) + ', bấm để lật"><div class="fcf">' + face(w, false) + '</div><div class="fcb">' + face(w, true) + '</div></div></div>' +
      '<div class="row fcbtn"><button class="btn gh" id="fprev"' + (FC.i ? '' : ' disabled') + ' aria-label="Thẻ trước">←</button><button class="btn gh" id="fflip">Lật thẻ</button><button class="btn gh" id="fnext" aria-label="Thẻ sau">→</button></div>' +
      '<div class="row fcbtn"><button class="btn dn2" id="fbad">Chưa nhớ <kbd>1</kbd></button><button class="btn ok2" id="fok">Nhớ rồi <kbd>2</kbd></button></div>' +
      '<p class="xs mut" style="text-align:center">Phím: cách = lật · ← → = chuyển thẻ · 1 = chưa nhớ · 2 = nhớ rồi. Trên điện thoại: chạm để lật, vuốt trái/phải để chuyển thẻ.</p>';
    const el = $('#fcard'), flip = () => { FC.flip = !FC.flip; el.classList.toggle('fl', FC.flip); };
    window.LVIMG.hydrate(el);
    el.onclick = e => { if (e.target.closest('[data-say]')) { speak(w.w); return; } flip(); };
    el.addEventListener('pointerdown', e => { px = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (!px) return; const dx = e.clientX - px[0], dy = e.clientY - px[1]; px = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { e.preventDefault(); go(dx < 0 ? 1 : -1); el.dataset.sw = 1; } });
    el.addEventListener('click', e => { if (el.dataset.sw) { e.stopImmediatePropagation(); delete el.dataset.sw; } }, true);
    $('#fflip').onclick = flip; $('#fprev').onclick = () => go(-1); $('#fnext').onclick = () => go(1);
    $('#fok').onclick = () => mark(w, true); $('#fbad').onclick = () => mark(w, false);
    $('#fend').onclick = done;
  };
  const go = d => { FC.i = Math.max(0, Math.min(FC.deck.length, FC.i + d)); FC.flip = false; card(); };
  const mark = (w, ok) => {
    const first = !FC.ok.has(w.id) && !FC.bad.has(w.id);
    if (FC.o.srs && first && isDue(w) && String(w.vi || '').trim()) review(w, ok);
    FC.ok.delete(w.id); FC.bad.delete(w.id); (ok ? FC.ok : FC.bad).add(w.id);
    go(1);
  };
  const done = () => {
    FC.on = false; const bad = FC.deck.filter(id => FC.bad.has(id)), seen = FC.ok.size + FC.bad.size;
    v.innerHTML = '<div class="top"><div><h1>Flashcard</h1><p class="sub">Xong lượt này.</p></div></div><section class="card" style="max-width:720px"><div class="grid g3" style="text-align:center"><div><div class="score" style="font-size:36px">' + FC.deck.length + '</div><div class="xs mut">thẻ</div></div><div><div class="score" style="font-size:36px;color:var(--ok)">' + FC.ok.size + '</div><div class="xs mut">nhớ rồi</div></div><div><div class="score" style="font-size:36px;color:var(--bad)">' + FC.bad.size + '</div><div class="xs mut">chưa nhớ</div></div></div>' +
      (seen < FC.deck.length ? '<p class="sm mut" style="text-align:center">' + (FC.deck.length - seen) + ' thẻ chưa đánh dấu.</p>' : '') +
      '<div class="row" style="justify-content:center;margin-top:16px">' + (bad.length ? '<button class="btn" id="fagain">Học lại ' + bad.length + ' từ chưa nhớ</button>' : '') + '<button class="btn gh" id="fnew">Chọn bộ thẻ khác</button><a class="btn gh" href="#kiemtra">Sang Vocab check</a></div></section>';
    const a = $('#fagain'); if (a) a.onclick = () => start(bad.map(findW).filter(Boolean));
    $('#fnew').onclick = setup;
  };
  kd = e => {
    if (!FC.on || modalEl || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
    const w = findW(FC.deck[FC.i]); if (!w) return;
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest && e.target.closest('button:not(#fcard)')) return; e.preventDefault(); FC.flip = !FC.flip; const el = $('#fcard'); if (el) el.classList.toggle('fl', FC.flip); }
    else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === '1') mark(w, false); else if (e.key === '2') mark(w, true);
  };
  document.addEventListener('keydown', kd);
  if (FC.on && FC.i < FC.deck.length) card(); else setup();
  return () => { document.removeEventListener('keydown', kd); };
});

// ---------- TRANG: Kiểm tra từ vựng
let QZ = null;
reg('kiemtra', v => {
  const ws = allW().filter(w => w.w && w.vi);
  const setup = () => {
    QZ = null; S.busy = false;
    const hist = (S.st.vq || []).slice(-8).reverse();
    v.innerHTML = '<div class="top"><div><h1>Vocab check</h1><p class="sub">Mỗi lượt 10 từ lấy từ sổ của bạn, ưu tiên từ đến hạn ôn. Trả lời sai sẽ được đưa lại lịch ôn từ đầu.</p></div></div>' +
      (ws.length < 2 ? '<div class="empty">Cần ít nhất 2 từ có nghĩa tiếng Việt trong Vocabulary để kiểm tra. <a href="#tuvung">Ghi từ mới</a></div>' :
        '<div class="grid g2"><section class="card"><h2>Kiểu kiểm tra</h2><div class="opts"><label class="opt sel"><input type="radio" name="qt" value="ev" checked><span><b>Anh → Việt</b><br><span class="sm mut">Cho từ tiếng Anh, chọn nghĩa đúng trong 4 đáp án.</span></span></label><label class="opt"><input type="radio" name="qt" value="ve"><span><b>Việt → Anh</b><br><span class="sm mut">Cho nghĩa tiếng Việt, gõ lại từ tiếng Anh.</span></span></label></div>' +
        '<label class="fld" style="margin-top:14px"><span class="f">Lấy từ</span><select id="qs"><option value="all">Toàn bộ Vocabulary</option><option value="learn">Chỉ từ chưa thuộc</option><option value="due">Từ đến hạn ôn</option><option value="week">Ghi trong 7 ngày qua</option></select></label>' +
        '<div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Phần</span><select id="qsec"><option value="all">Mọi phần</option>' + secs().map(x => '<option value="' + esc(x.id) + '">' + esc(x.n) + ' (' + ws.filter(w => secOf(w) === x.id).length + ')</option>').join('') + (secs().length ? '<option value="_">Chưa xếp phần</option>' : '') + '</select></label><label class="fld"><span class="f">Tháng ghi</span><select id="qmon"><option value="all">Mọi tháng</option>' + [...new Set(ws.map(w => w.d.slice(0, 7)))].sort().reverse().map(m => '<option value="' + m + '">' + monL(m) + '</option>').join('') + '</select></label></div>' +
        '<button class="btn" id="qgo" style="margin-top:14px">Bắt đầu 10 câu</button></section>' +
        '<section class="card"><h2>Kết quả gần đây</h2>' + (hist.length ? '<table><tbody>' + hist.map(h => '<tr><td>' + fd(h.d) + '</td><td>' + (h.t === 'ev' ? 'Anh → Việt' : 'Việt → Anh') + '</td><td style="text-align:right"><b>' + h.s + '/' + h.n + '</b></td></tr>').join('') + '</tbody></table>' : '<p class="mut">Chưa có lượt nào.</p>') + '</section></div>');
    $$('.opt input', v).forEach(r => r.onchange = () => $$('.opt', v).forEach(o => o.classList.toggle('sel', o.querySelector('input').checked)));
    const go = $('#qgo'); if (go) go.onclick = () => {
      const type = $('input[name=qt]:checked').value, sc = $('#qs').value, t = today();
      let pool = ws.slice(); if (sc === 'learn') pool = pool.filter(w => !w.mem); if (sc === 'due') pool = pool.filter(isDue); if (sc === 'week') pool = pool.filter(w => dd(w.d, t) <= 7); const qsec = $('#qsec').value, qmon = $('#qmon').value; if (qsec !== 'all') pool = pool.filter(w => inSec(w, qsec)); if (qmon !== 'all') pool = pool.filter(w => w.d.slice(0, 7) === qmon);
      if (!pool.length) { toast('Không có từ nào trong phạm vi này'); return; }
      const dueF = shuffle(pool.filter(isDue)), rest = shuffle(pool.filter(w => !isDue(w)));
      const items = dueF.concat(rest).slice(0, 10).map(w => {
        if (type === 'ev') { const others = shuffle([...new Set(ws.filter(x => x.id !== w.id && norm(x.vi) !== norm(w.vi)).map(x => x.vi))]).slice(0, 3); const opts = shuffle([w.vi, ...others]); return { w, opts, a: opts.indexOf(w.vi) }; }
        return { w };
      });
      QZ = { type, items, i: 0, res: [] }; S.busy = true; ask();
    };
  };
  const ask = () => {
    const it = QZ.items[QZ.i], w = it.w, n = QZ.items.length;
    v.innerHTML = '<div class="top"><div><h1>Câu ' + (QZ.i + 1) + '/' + n + '</h1><p class="sub">' + (QZ.type === 'ev' ? 'Chọn nghĩa đúng' : 'Gõ từ tiếng Anh') + '</p></div><button class="btn gh" id="qx">Dừng</button></div><section class="card" style="max-width:720px">' +
      (QZ.type === 'ev' ? '<div class="word">' + esc(w.w) + '</div><div class="ipa">' + esc([w.pos, w.ipa].filter(Boolean).join(' · ')) + '</div><div class="opts" style="margin-top:16px">' + it.opts.map((o, i) => '<button class="opt" data-o="' + i + '" style="text-align:left;width:100%"><b class="k">' + 'ABCD'[i] + '</b><span>' + esc(o) + '</span></button>').join('') + '</div>' :
        '<p class="mut" style="margin:0">Từ tiếng Anh có nghĩa:</p><div class="word" style="font-size:30px">' + esc(w.vi) + '</div>' + (w.pos ? '<div class="ipa">(' + esc(w.pos) + ')</div>' : '') + '<div class="row" style="margin-top:14px;flex-wrap:nowrap"><input id="qa" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ…"><button class="btn" id="qok">Trả lời</button></div><button class="btn sm gh" id="qh" style="margin-top:10px">Gợi ý chữ cái đầu</button>') +
      '<div id="qfb" style="margin-top:14px"></div></section>';
    $('#qx').onclick = () => { if (QZ.res.length) finish(); else setup(); };
    const next = good => {
      QZ.res.push({ w, good }); review(w, good);
      $('#qfb').innerHTML = '<p style="margin:0"><b style="color:' + (good ? 'var(--ok)' : 'var(--bad)') + '">' + (good ? 'Đúng!' : 'Chưa đúng.') + '</b> ' + esc(w.w) + ' — ' + esc(w.vi) + '</p><button class="btn" id="qn" style="margin-top:12px">' + (QZ.i + 1 < n ? 'Câu tiếp' : 'Xem kết quả') + '</button>';
      $('#qn').onclick = () => { QZ.i++; QZ.i < n ? ask() : finish(); }; $('#qn').focus();
    };
    if (QZ.type === 'ev') $$('[data-o]', v).forEach(b => b.onclick = () => { const i = +b.dataset.o, good = i === it.a; $$('[data-o]', v).forEach(x => { x.disabled = true; if (+x.dataset.o === it.a) x.classList.add('good'); }); if (!good) b.classList.add('badd'); next(good); });
    else {
      $('#qa').focus();
      const sub = () => { const a = $('#qa').value; if (!a.trim()) return; $('#qa').disabled = true; $('#qok').disabled = true; next(norm(a) === norm(w.w)); };
      $('#qok').onclick = sub; $('#qa').addEventListener('keydown', e => { if (e.key === 'Enter') sub(); });
      $('#qh').onclick = () => { $('#qa').placeholder = w.w[0] + '… (' + w.w.length + ' ký tự)'; $('#qa').focus(); };
    }
  };
  const finish = () => {
    S.busy = false; const s = QZ.res.filter(r => r.good).length, n = QZ.res.length;
    S.st.vq = (S.st.vq || []).concat([{ d: today(), t: QZ.type, s, n }]).slice(-60); save();
    const wrong = QZ.res.filter(r => !r.good);
    v.innerHTML = '<div class="top"><div><h1>Kết quả</h1><p class="sub">' + (QZ.type === 'ev' ? 'Anh → Việt' : 'Việt → Anh') + '</p></div></div><section class="card" style="max-width:720px"><div class="score">' + s + '/' + n + '</div><p>' + (s === n ? 'Tuyệt vời — đúng hết!' : wrong.length + ' từ sai đã được đặt lại lịch ôn từ ngày mai.') + '</p>' +
      (wrong.length ? '<table><tbody>' + wrong.map(r => '<tr><td><b>' + esc(r.w.w) + '</b></td><td>' + esc(r.w.vi) + '</td></tr>').join('') + '</tbody></table>' : '') + '<div class="row" style="margin-top:14px"><button class="btn" id="qa2">Làm lượt mới</button>' + (wrong.length ? '<button class="btn gh" id="qw">Làm lại các từ sai</button>' : '') + '</div></section>';
    $('#qa2').onclick = setup;
    const qw = $('#qw'); if (qw) qw.onclick = () => { QZ = { type: QZ.type, items: wrong.map(r => { if (QZ.type === 'ev') { const others = shuffle([...new Set(ws.filter(x => x.id !== r.w.id && norm(x.vi) !== norm(r.w.vi)).map(x => x.vi))]).slice(0, 3); const opts = shuffle([r.w.vi, ...others]); return { w: r.w, opts, a: opts.indexOf(r.w.vi) }; } return { w: r.w }; }), i: 0, res: [] }; S.busy = true; ask(); };
  };
  setup();
  return () => { S.busy = false; };
});

// ---------- TRANG: Web học tiếng Anh
const TAGS = ['Listening', 'Reading', 'Writing', 'Speaking', 'Vocabulary', 'Grammar', 'SAT', 'Tổng hợp'];
const BL = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4]];
const BR = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4]];
const band = (tb, n) => { for (const [s, b] of tb) if (n >= s) return b; return null; };
function ruleSug(s) {
  const last = s.logs && s.logs[0] ? s.logs[0].x : '', L = last.toLowerCase(), out = [];
  const skill = /listen|nghe/.test(L) ? 'Listening' : /read|đọc/.test(L) ? 'Reading' : /writ|viết/.test(L) ? 'Writing' : /speak|nói/.test(L) ? 'Speaking' : (['Listening', 'Reading', 'Writing', 'Speaking'].includes(s.tag) ? s.tag : '');
  const m = L.match(/cam(?:bridge)?\s*(?:ielts\s*)?(\d{1,2})\D{0,12}?(?:test|t)\s*(\d)/);
  if (m) { let b = +m[1], t = +m[2] + 1; if (t > 4) { b++; t = 1; } out.push('Làm tiếp Cam ' + b + ' Test ' + t + (skill ? ' – ' + skill : '') + ' trong điều kiện bấm giờ như thi thật.'); }
  const sc = L.match(/(\d{1,2})\s*\/\s*40/);
  if (sc && (skill === 'Listening' || skill === 'Reading')) {
    const n = +sc[1], bd = band(skill === 'Listening' ? BL : BR, n);
    if (bd) out.push(n + '/40 ' + skill + ' ≈ band ' + bd + ' (ước tính theo bảng quy đổi phổ biến). ' + (n >= 37 ? 'Đã chạm mức 8.5 — giữ phong độ bằng đề mới và luyện tốc độ.' : 'Để 8.5 cần khoảng 37/40 trở lên: chữa từng câu sai và ghi lý do (paraphrase, bẫy, chính tả).'));
  }
  const sat = L.match(/\b(1[0-6]\d0|[4-9]\d0)\b/);
  if (sat && (s.tag === 'SAT' || /sat|bluebook/.test(L))) { const n = +sat[1]; out.push('Bài thử ' + n + '/1600. ' + (n >= 1500 ? 'Đã đạt mục tiêu — giữ nhịp 1 bài thử mỗi 2 tuần.' : 'Còn thiếu ' + (1500 - n) + ' điểm tới 1500: làm lại toàn bộ câu sai rồi luyện domain sai nhiều nhất trên Khan Academy.')); }
  if (!out.length) {
    const G = { Listening: 'Làm 1 section mới, sau đó nghe lại với transcript và chép chính tả 5 câu sai.', Reading: 'Làm 1 passage bấm giờ 20 phút; gạch các cặp paraphrase và ghi 10 từ mới vào sổ từ.', Writing: 'Viết 1 bài Task 2 trong 40 phút rồi tự chấm theo 4 tiêu chí: Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy.', Speaking: 'Trả lời 3 câu Part 1 và 1 cue card Part 2, ghi âm rồi nghe lại theo 4 tiêu chí: Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation.', Vocabulary: 'Học 15 từ theo chủ đề, nhập vào sổ từ và dùng chúng trong 5 câu.', Grammar: 'Làm 1 bài về điểm ngữ pháp bạn hay sai nhất và ghi lại 3 lỗi điển hình.', SAT: 'Làm 1 module Bluebook bấm giờ rồi phân loại câu sai theo domain.' };
    out.push(G[s.tag] || 'Sau mỗi lần vào, ghi lại bạn đã làm gì (ví dụ “Cam 19 Test 2 Reading 36/40”) để LvgnStu gợi ý cụ thể hơn.');
  }
  return out.join(' ');
}
async function aiSug(site, btn) {
  if (!S.ai) { toast('Tính năng hỏi Claude chưa bật ở chế độ xem này'); return; }
  btn.disabled = true; btn.textContent = 'Claude đang nghĩ…';
  try {
    const logs = (site.logs || []).slice(0, 6).map(l => '- ' + new Date(l.t).toLocaleDateString('vi-VN') + ': ' + l.x).join('\n') || '(chưa có ghi chép)';
    const r = await S.ai('Học sinh lớp 11 ở Việt Nam, mục tiêu IELTS 8.5+ và SAT 1500+, lưu trang web học tiếng Anh sau:\nTên: ' + site.name + '\nLink: ' + site.url + '\nDùng để: ' + site.tag + '\nCác lần truy cập gần nhất:\n' + logs + '\n\nViết 2–3 câu tiếng Việt, xưng "bạn", gợi ý CỤ THỂ việc nên làm tiếp theo trên chính trang web này để tiến bộ nhanh nhất (bài/test/phần nào, làm thế nào, chữa ra sao). Không chào hỏi, không gạch đầu dòng, không bịa ra tính năng mà trang có thể không có.', { modelTier: 'quick' });
    const tx = String(r && r.text || '').trim(); if (!tx) throw new Error('empty');
    site.sug = { t: Date.now(), x: tx.slice(0, 900) }; save(); route(true);
  } catch (e) { if (e && e.code === 'not_granted') { S.ai = null; toast('Bạn chưa cho phép trang hỏi Claude'); } else toast('Chưa lấy được gợi ý, thử lại sau'); btn.disabled = false; btn.textContent = 'Gợi ý kỹ hơn (Claude)'; }
}
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
const wtags = () => Array.isArray(S.st.wtags) ? S.st.wtags : TAGS.slice();
const wfold = () => Array.isArray(S.st.wfold) ? S.st.wfold : (S.st.wfold = []);
const WB = { f: 'all', tag: 'all' };
const pickHTML = (id, list, cur, none, newLabel) => '<select id="' + id + '">' + (none ? '<option value="">' + esc(none) + '</option>' : '') + list.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '<option value="__new">' + esc(newLabel) + '</option></select><input id="' + id + 'n" hidden maxlength="40" autocomplete="off" placeholder="Tên mới…" style="margin-top:6px">';
function pickBind(id) { const s = $('#' + id), i = $('#' + id + 'n'); if (!s) return; s.onchange = () => { i.hidden = s.value !== '__new'; if (!i.hidden) i.focus(); }; }
function pickVal(id, kind) {
  const s = $('#' + id); if (s.value !== '__new') return s.value;
  const n = $('#' + id + 'n').value.trim(); if (!n) return null;
  if (kind === 'tag') { const L = wtags(); const ex = L.find(t => norm(t) === norm(n)); if (ex) return ex; S.st.wtags = L.concat([n]); return n; }
  const ex = wfold().find(f => norm(f.n) === norm(n)); if (ex) return ex.id; const f = { id: uid(), n }; wfold().push(f); return f.id;
}
function tagsDialog(after) {
  const draw = () => modal('<h2>Các loại “Dùng để”</h2><p class="sm mut" style="margin-top:-4px">Thêm, đổi tên hoặc xoá tuỳ ý. Đổi tên sẽ cập nhật mọi web đang dùng loại đó.</p><div id="tgl">' + wtags().map((t, i) => '<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input data-tg="' + i + '" value="' + esc(t) + '" maxlength="40"><span class="xs mut" style="white-space:nowrap">' + S.st.sites.filter(s => s.tag === t).length + ' web</span><button class="btn sm gh dn" data-tdel="' + i + '" aria-label="Xoá ' + esc(t) + '">Xoá</button></div>').join('') + '</div><div class="row" style="flex-wrap:nowrap;margin-top:10px"><input id="tgnew" maxlength="40" placeholder="Loại mới, ví dụ: Đề thi thử"><button class="btn sm" id="tgadd">Thêm</button></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-x>Xong</button></div>', m => {
    m.querySelector('[data-x]').onclick = () => { closeModal(); after(); };
    $$('[data-tg]', m).forEach(inp => inp.onchange = () => { const L = wtags().slice(), i = +inp.dataset.tg, old = L[i], n = inp.value.trim(); if (!n || L.some((t, j) => j !== i && norm(t) === norm(n))) { toast(n ? 'Đã có loại này' : 'Tên không được trống'); inp.value = old; return; } L[i] = n; S.st.wtags = L; S.st.sites.forEach(s => { if (s.tag === old) s.tag = n; }); save(); });
    $$('[data-tdel]', m).forEach(b => b.onclick = () => { const L = wtags().slice(), t = L[+b.dataset.tdel]; L.splice(+b.dataset.tdel, 1); S.st.wtags = L; S.st.sites.forEach(s => { if (s.tag === t) s.tag = ''; }); if (WB.tag === t) WB.tag = 'all'; save(); draw(); });
    const add = () => { const n = $('#tgnew').value.trim(); if (!n) return; if (wtags().some(t => norm(t) === norm(n))) { toast('Đã có loại này'); return; } S.st.wtags = wtags().concat([n]); save(); draw(); };
    $('#tgadd').onclick = add; $('#tgnew').addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  });
  draw();
}
function wfDialog(f, after) {
  modal('<h2>' + (f ? 'Thư mục “' + esc(f.n) + '”' : 'Thư mục mới') + '</h2><label class="fld"><span class="f">Tên thư mục</span><input id="wfn" maxlength="40" value="' + esc(f ? f.n : '') + '" placeholder="Ví dụ: Luyện đề, Từ điển, Podcast"></label>' + (f ? '<p class="sm mut">Xoá thư mục không xoá web — web bên trong chuyển về “Chưa xếp thư mục”.</p>' : '') + '<div class="row" style="margin-top:14px">' + (f ? '<button class="btn gh dn" id="wfdel">Xoá thư mục</button>' : '') + '<span class="sp"></span><button class="btn gh" data-x>Huỷ</button><button class="btn" id="wfok">' + (f ? 'Lưu' : 'Tạo') + '</button></div>', m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const ok = () => { const n = $('#wfn').value.trim(); if (!n) { toast('Đặt tên thư mục'); return; } if (wfold().some(x => x !== f && norm(x.n) === norm(n))) { toast('Đã có thư mục này'); return; } if (f) f.n = n; else { f = { id: uid(), n }; wfold().push(f); } save(); closeModal(); after(f.id); };
    $('#wfok').onclick = ok; $('#wfn').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    const d = $('#wfdel'); if (d) d.onclick = () => confirmBox('Xoá thư mục “' + f.n + '”? Web bên trong vẫn được giữ.', () => { S.st.sites.forEach(s => { if (s.f === f.id) s.f = ''; }); S.st.wfold = wfold().filter(x => x !== f); if (WB.f === f.id) WB.f = 'all'; save(); after(null); }, 'Xoá');
  });
}
reg('webhoc', v => {
  if (WB.f !== 'all' && WB.f !== '_' && !wfold().some(f => f.id === WB.f)) WB.f = 'all';
  const draw = () => {
    const all = S.st.sites, fo = wfold(), fn = id => (fo.find(f => f.id === id) || {}).n || '';
    const inF = s => WB.f === 'all' || (WB.f === '_' ? !fn(s.f) : s.f === WB.f);
    const L = all.filter(s => inF(s) && (WB.tag === 'all' || (WB.tag === '_' ? !s.tag : s.tag === WB.tag)));
    const tagsHere = [...new Set(all.filter(inF).map(s => s.tag || ''))];
    const noneF = all.filter(s => !fn(s.f)).length;
    const curF = WB.f !== 'all' && WB.f !== '_' ? WB.f : '';
    v.innerHTML = '<div class="top"><div><h1>Webby</h1><p class="sub">Chỉ những trang bạn tự lưu, chia theo thư mục bạn tự tạo. Mở web từ đây để LvgnStu nhớ lần cuối bạn vào và gợi ý bước tiếp theo.</p></div></div>' +
      '<div class="mchips" aria-label="Thư mục"><button class="mc' + (WB.f === 'all' ? ' on' : '') + '" data-wf="all">Tất cả · ' + all.length + '</button>' + fo.map(f => '<button class="mc' + (WB.f === f.id ? ' on' : '') + '" data-wf="' + esc(f.id) + '">📁 ' + esc(f.n) + ' · ' + all.filter(s => s.f === f.id).length + (WB.f === f.id ? ' ▾' : '') + '</button>').join('') + (fo.length && noneF ? '<button class="mc' + (WB.f === '_' ? ' on' : '') + '" data-wf="_">Chưa xếp thư mục · ' + noneF + '</button>' : '') + '<button class="mc" id="wfadd" style="color:var(--acc);border-style:dashed">+ Thư mục</button></div>' +
      (tagsHere.length > 1 ? '<div class="mchips" aria-label="Lọc theo loại"><button class="mc' + (WB.tag === 'all' ? ' on' : '') + '" data-wt="all">Mọi loại</button>' + tagsHere.map(t => '<button class="mc' + (WB.tag === (t || '_') ? ' on' : '') + '" data-wt="' + esc(t || '_') + '">' + esc(t || 'Chưa phân loại') + '</button>').join('') + '</div>' : '') +
      '<section class="card"><h2>Lưu web mới</h2><div class="grid g2"><label class="fld"><span class="f">Tên web</span><input id="sn" placeholder="Ví dụ: IELTS Online Tests"></label><label class="fld"><span class="f">Link (https://…)</span><input id="su" type="url" inputmode="url" placeholder="https://"></label><label class="fld"><span class="f">Dùng để</span>' + pickHTML('st', wtags().map(t => [t, t]), WB.tag !== 'all' && WB.tag !== '_' ? WB.tag : wtags()[0], '', '+ Loại mới…') + '</label><label class="fld"><span class="f">Thư mục</span>' + pickHTML('sf', fo.map(f => [f.id, f.n]), curF, 'Chưa xếp thư mục', '+ Thư mục mới…') + '</label></div><div class="row" style="margin-top:12px"><button class="btn" id="sadd">Lưu web</button><button class="btn sm gh" id="stags">Sửa các loại “Dùng để”</button></div></section>' +
      (L.length ? '<div class="grid g2" style="margin-top:16px">' + L.map(s => '<section class="card site" data-s="' + esc(s.id) + '" style="margin:0"><div class="row"><h2 style="margin:0">' + esc(s.name) + '</h2><span class="chip">' + esc(s.tag || 'Chưa phân loại') + '</span>' + (fn(s.f) ? '<span class="chip" style="background:none;border:1px solid var(--line)">📁 ' + esc(fn(s.f)) + '</span>' : '') + '<span class="sp"></span><a class="btn sm" data-open href="' + esc(s.url) + '" target="_blank" rel="noopener">Mở web</a></div><div class="meta">' + esc(host(s.url)) + ' · đã mở ' + (s.n || 0) + ' lần</div>' +
        '<div class="last">' + (s.last ? 'Lần cuối bạn đã truy cập vào <b>' + fdt(s.last) + '</b>' + (s.logs && s.logs[0] && s.logs[0].t >= s.last - 6 * 3600e3 ? ' — ' + esc(s.logs[0].x) : '') : 'Bạn chưa mở web này lần nào qua LvgnStu.') + '</div>' +
        (s.pend ? '<div style="margin-top:10px"><label class="fld"><span class="f">Lần này bạn đã làm gì?</span><input data-log placeholder="Ví dụ: Cam 19 Test 2 Reading – 36/40"></label><div class="row" style="margin-top:8px"><button class="btn sm" data-logok>Lưu ghi chép</button><button class="btn sm gh" data-logno>Bỏ qua</button></div></div>' : '') +
        '<div class="sug"><b>Gợi ý tiếp theo:</b> ' + esc(ruleSug(s)) + (s.sug ? '<div style="margin-top:6px"><b>Claude gợi ý</b> <span class="xs mut">(' + fdt(s.sug.t) + ')</span>: ' + esc(s.sug.x) + '</div>' : '') + '</div>' +
        '<div class="row" style="margin-top:10px">' + (S.ai ? '<button class="btn sm gh" data-ai>Gợi ý kỹ hơn (Claude)</button>' : '') + '<button class="btn sm gh" data-addlog>Ghi chép</button><button class="btn sm gh" data-ed>Sửa</button><button class="btn sm gh dn" data-del>Xoá</button></div>' +
        (s.logs && s.logs.length ? '<details style="margin-top:8px"><summary class="sm" style="cursor:pointer;font-weight:700">Lịch sử (' + s.logs.length + ')</summary><ul class="sm" style="padding-left:18px">' + s.logs.map(l => '<li>' + fdt(l.t) + ': ' + esc(l.x) + '</li>').join('') + '</ul></details>' : '') + '</section>').join('') + '</div>' : '<div class="empty" style="margin-top:16px">' + (all.length ? 'Không có web nào trong mục này.' : 'Chưa lưu web nào.') + '</div>');
    pickBind('st'); pickBind('sf');
    $$('[data-wf]', v).forEach(b => b.onclick = () => { const id = b.dataset.wf; if (id !== 'all' && id !== '_' && WB.f === id) { wfDialog(wfold().find(f => f.id === id), () => draw()); return; } WB.f = id; WB.tag = 'all'; draw(); });
    $('#wfadd').onclick = () => wfDialog(null, id => { if (id) WB.f = id; draw(); });
    $$('[data-wt]', v).forEach(b => b.onclick = () => { WB.tag = b.dataset.wt; draw(); });
    $('#stags').onclick = () => tagsDialog(draw);
    $('#sadd').onclick = () => {
      const name = $('#sn').value.trim(); let url = $('#su').value.trim();
      if (!/^https?:\/\//i.test(url) && url) url = 'https://' + url;
      if (!name || !/^https:\/\/[^\s]+\.[^\s]+/i.test(url)) { toast('Cần tên và link bắt đầu bằng https://'); return; }
      const tag = pickVal('st', 'tag'), f = pickVal('sf', 'fold'); if (tag == null || f == null) { toast('Gõ tên cho loại / thư mục mới'); return; }
      S.st.sites.unshift({ id: uid(), name, url, tag, f, n: 0, last: null, logs: [], sug: null, pend: false }); save(); draw();
    };
    $$('.site', v).forEach(el => {
      const s = S.st.sites.find(x => x.id === el.dataset.s); if (!s) return;
      el.querySelector('[data-open]').addEventListener('click', () => { s.n = (s.n || 0) + 1; s.last = Date.now(); s.pend = true; save(); setTimeout(draw, 300); });
      const lg = el.querySelector('[data-log]');
      if (lg) { const ok = () => { const x = lg.value.trim(); if (!x) { toast('Ghi ngắn bạn đã làm gì'); return; } s.logs = [{ t: Date.now(), x }].concat(s.logs || []).slice(0, 30); s.pend = false; save(); draw(); }; el.querySelector('[data-logok]').onclick = ok; lg.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); }); el.querySelector('[data-logno]').onclick = () => { s.pend = false; save(); draw(); }; }
      el.querySelector('[data-addlog]').onclick = () => { s.pend = true; draw(); const i = $('[data-s="' + s.id + '"] [data-log]'); if (i) i.focus(); };
      const ai = el.querySelector('[data-ai]'); if (ai) ai.onclick = () => aiSug(s, ai);
      el.querySelector('[data-del]').onclick = () => confirmBox('Xoá “' + s.name + '” khỏi danh sách?', () => { S.st.sites = S.st.sites.filter(x => x.id !== s.id); save(); draw(); }, 'Xoá');
      el.querySelector('[data-ed]').onclick = () => modal('<h2>Sửa web</h2><label class="fld"><span class="f">Tên</span><input id="en" value="' + esc(s.name) + '"></label><label class="fld" style="margin-top:12px"><span class="f">Link</span><input id="eu" value="' + esc(s.url) + '"></label><div class="grid g2" style="margin-top:12px"><label class="fld"><span class="f">Dùng để</span>' + pickHTML('et', wtags().map(t => [t, t]), s.tag, 'Chưa phân loại', '+ Loại mới…') + '</label><label class="fld"><span class="f">Thư mục</span>' + pickHTML('ef', wfold().map(f => [f.id, f.n]), s.f || '', 'Chưa xếp thư mục', '+ Thư mục mới…') + '</label></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="eok">Lưu</button></div>', m => {
        m.querySelector('[data-x]').onclick = closeModal; pickBind('et'); pickBind('ef');
        $('#eok').onclick = () => { const u = $('#eu').value.trim(); if (!/^https:\/\//i.test(u)) { toast('Link cần bắt đầu bằng https://'); return; } const tag = pickVal('et', 'tag'), f = pickVal('ef', 'fold'); if (tag == null || f == null) { toast('Gõ tên cho loại / thư mục mới'); return; } s.name = $('#en').value.trim() || s.name; s.url = u; s.tag = tag; s.f = f; save(); closeModal(); draw(); };
      });
    });
  };
  draw();
});

// ---------- TRANG: Cài đặt
async function sha(s) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lvgnstu:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'p' + s.length + s.split('').reverse().join(''); } }
reg('caidat', v => {
  const draw = () => {
    v.innerHTML = '<div class="top"><div><h1>Cài đặt</h1><p class="sub">' + (S.mode === 'db' ? 'Dữ liệu đang được lưu riêng cho tài khoản của bạn và đồng bộ giữa các thiết bị.' : 'Dữ liệu đang lưu trên trình duyệt này' + (S.why ? ' (' + esc(S.why) + ')' : '') + '.') + '</p></div></div>' +
      '<div class="grid g2"><section class="card"><h2>Phản xạ từ vựng</h2><p class="sm mut" style="margin-top:-4px">Mỗi lần mở LvgnStu sẽ hỏi 1 từ; sau đó cứ cách một khoảng lại hỏi thêm (tạm hoãn khi đang trong phiên Pomodoro tập trung).</p><label class="fld"><span class="f">Hỏi lại sau mỗi</span><select id="pop">' + [[20, '20 phút'], [30, '30 phút'], [45, '45 phút'], [60, '1 giờ'], [90, '1 giờ 30 phút'], [0, 'Tắt hỏi định kỳ']].map(o => '<option value="' + o[0] + '"' + (+S.st.set.pop === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label></section>' +
      (S.fb ? '<section class="card"><h2>Tài khoản đồng bộ</h2><p class="sm mut" style="margin-top:-4px">Đang đồng bộ qua Firebase bằng tài khoản <b>' + esc(S.fb.email || '') + '</b> — mở LvgnStu trên máy khác và đăng nhập cùng tài khoản là thấy cùng dữ liệu.</p><button class="btn gh" id="fbout">Đăng xuất Google</button></section>' : '') +
      '<section class="card"><h2>Mật khẩu</h2><p class="sm mut" style="margin-top:-4px">Mỗi lần mở LvgnStu đều phải nhập mật khẩu. LvgnStu chỉ lưu mã băm của mật khẩu, không lưu chữ gốc — ' + (S.fb ? 'quên mật khẩu thì bấm “Quên mật khẩu?” ở màn hình khoá và xác minh bằng tài khoản Google.' : 'quên mật khẩu mới thì chỉ đặt lại được khi sửa code của trang.') + '</p>' + (PWG.reset ? '<p class="note ok" style="margin-top:0">Đã xác minh bằng Google — nhập mật khẩu mới, không cần mật khẩu cũ.</p>' : '<label class="fld"><span class="f">Mật khẩu hiện tại</span><input id="pw0" type="password" autocomplete="current-password"></label>') + '<div class="grid g2" style="margin-top:10px"><label class="fld"><span class="f">Mật khẩu mới</span><input id="pw1" type="password" autocomplete="new-password" placeholder="Ít nhất 6 ký tự"></label><label class="fld"><span class="f">Nhập lại</span><input id="pw2" type="password" autocomplete="new-password"></label></div><div class="row" style="margin-top:12px"><button class="btn" id="pwok">Đổi mật khẩu</button><button class="btn gh" id="pwlock">Khoá ngay</button></div></section>' +
      '<section class="card"><h2>Sao lưu dữ liệu</h2><p class="sm mut" style="margin-top:-4px">Lưu toàn bộ dữ liệu — thời khóa biểu, lộ trình, từ vựng, Tasks, Process, Skul score, web đã lưu và tất cả Note — thành 1 file để cất giữ, rồi khôi phục vào LvgnStu (cả bản offline) khi cần. Tệp trong Tài liệu không nằm trong bản sao lưu: tải riêng từng tệp về.</p><div class="row"><button class="btn" id="expf">Tải file sao lưu</button><button class="btn gh" id="exp">Chép dữ liệu</button><button class="btn gh" id="imp">Khôi phục từ bản sao lưu</button></div></section>' +
      '<section class="card"><h2>Về LvgnStu</h2><p class="sm" style="margin:0">Công thức Toán – Lý bám Chương trình GDPT 2018 (SGK Kết nối tri thức). Bài tập theo định dạng đề tốt nghiệp từ 2025: trắc nghiệm 4 lựa chọn, đúng/sai, trả lời ngắn. Lịch thi cập nhật ngày 03/12/2026.</p></section></div>';
    $('#pop').onchange = e => { S.st.set.pop = +e.target.value; save(); toast('Đã lưu'); };
    $('#pwok').onclick = async () => { const a = PWG.reset ? '' : $('#pw0').value, n1 = $('#pw1').value, n2 = $('#pw2').value; if (!PWG.reset && await sha(a) !== (S.st.pwh || PWH0)) { toast('Mật khẩu hiện tại chưa đúng'); return; } if (n1.length < 6) { toast('Mật khẩu mới cần ít nhất 6 ký tự'); return; } if (n1 !== n2) { toast('Hai lần nhập mật khẩu mới chưa khớp'); return; } S.st.pwh = await sha(n1); LS.set('lv_pwh', S.st.pwh); save(); toast('Đã đổi mật khẩu'); draw(); };
    $('#pwlock').onclick = () => gate();
    const fo = $('#fbout'); if (fo) fo.onclick = () => confirmBox('Đăng xuất tài khoản Google trên máy này? Dữ liệu vẫn nằm trên Firebase, đăng nhập lại là thấy.', () => S.fb.signOut(), 'Đăng xuất');
    $('#expf').onclick = async () => {
      const o = await backupObj(), txt = JSON.stringify(o), name = 'LvgnStu-sao-luu-' + today();
      let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : dlShim; } catch (e) {}
      if (!dl) { toast('Chưa tải file được — dùng “Chép dữ liệu” bên cạnh'); return; }
      try { await dl.save({ filename: name + '.json', data: new Blob([txt], { type: 'application/json' }) }); toast('Đã tạo file sao lưu (' + (o.notes || []).length + ' note)'); }
      catch (e) { if (e && e.code === 'rejected_extension') { try { await dl.save({ filename: name + '.txt', data: new Blob([txt], { type: 'text/plain' }) }); toast('Đã tạo file sao lưu (.txt)'); } catch (e2) {} } else if (!(e && e.code === 'declined')) toast('Chưa tải file được — dùng “Chép dữ liệu” bên cạnh'); }
    };
    $('#exp').onclick = async () => { const txt = JSON.stringify(await backupObj()); modal('<h2>Dữ liệu của bạn</h2><p class="sm mut">Gồm thời khóa biểu, lộ trình, từ vựng, Tasks, Process, Skul score, web đã lưu và toàn bộ Note. Không gồm tệp trong Tài liệu.</p><textarea id="ext" rows="8" readonly>' + esc(txt) + '</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn gh" data-x>Đóng</button><button class="btn" id="cpy">Copy</button></div>', m => { m.querySelector('[data-x]').onclick = closeModal; $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Đã copy'); } catch (e) { $('#ext').select(); toast('Hãy bôi đen và copy thủ công'); } }; }); };
    $('#imp').onclick = () => modal('<h2>Khôi phục dữ liệu</h2><p class="sm mut">Chọn file sao lưu (.json / .txt) hoặc dán nội dung bản sao lưu. Dữ liệu hiện tại (kể cả Note) sẽ bị thay thế.</p><input type="file" id="imf" accept=".json,.txt,application/json,text/plain"><textarea id="imt" rows="6" placeholder="…hoặc dán nội dung bản sao lưu vào đây" style="margin-top:10px"></textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn gh" data-x>Huỷ</button><button class="btn" id="iok">Khôi phục</button></div>', m => {
      m.querySelector('[data-x]').onclick = closeModal;
      $('#imf').onchange = async e => { const f = e.target.files[0]; if (f) $('#imt').value = await f.text(); };
      $('#iok').onclick = async () => { let o; try { o = JSON.parse($('#imt').value); } catch (e) { toast('Bản sao lưu không hợp lệ'); return; } try { $('#iok').disabled = true; await restoreObj(o); closeModal(); toast('Đã khôi phục' + (Array.isArray(o.notes) ? ' (kèm ' + o.notes.length + ' note)' : '')); route(); } catch (e) { $('#iok').disabled = false; toast('Bản sao lưu không hợp lệ'); } };
    });
  };
  draw();
});

// tải file khi mở LvgnStu ngoài Claude (bản offline)
const dlShim = { save: async ({ filename, data }) => { const b = data instanceof Blob ? data : new Blob([data]); const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); return { status: 'saved' }; } };
async function backupObj() { let notes = []; try { notes = window.LVNOTES ? clone(await window.LVNOTES.loadNotes()) : []; } catch (e) {} return { app: 'LvgnStu', v: 2, at: new Date().toISOString(), st: S.st, voc: S.voc, notes }; }
async function restoreObj(o) {
  if (!o || o.app !== 'LvgnStu' || !o.st) throw new Error('bad');
  const old = Object.keys(S.voc); S.st = normSt(o.st); S.voc = o.voc || {}; save(); new Set(old.concat(Object.keys(S.voc))).forEach(saveDay);
  if (Array.isArray(o.notes) && window.LVNOTES) await window.LVNOTES.replaceAll(o.notes);
}
// ---------- lịch thi tự cập nhật (file exams.json do GitHub Actions cập nhật hằng tuần)
// Commit của GitHub Actions không làm GitHub Pages dựng lại web, nên đọc thêm bản mới nhất trong kho
// (raw.githubusercontent.com) và dùng bản nào có ngày "updated" mới hơn.
let EXAUTO = null;
async function loadExams() {
  if (!/^https?:$/.test(location.protocol) || /claude\.ai|claudeusercontent/.test(location.hostname)) return;
  const get = async u => { try { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) return null; const o = await r.json(); return o && Array.isArray(o.exams) ? o : null; } catch (e) { return null; } };
  const gh = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i), repo = (location.pathname.split('/')[1] || '').replace(/[^\w.-]/g, '');
  try {
    const [a, b] = await Promise.all([gh && repo ? get('https://raw.githubusercontent.com/' + gh[1] + '/' + repo + '/main/exams.json') : null, get('exams.json')]);
    const o = a && (!b || String(a.updated || '') >= String(b.updated || '')) ? a : b; if (!o) return;
    const L = o.exams.filter(e => e && /^(sat|hsa|thpt|ielts)$/.test(e.g) && /^\d{4}-\d{2}-\d{2}$/.test(e.d) && ST[e.st]);
    if (!L.length) return;
    EX.splice(0, EX.length, ...L.map(e => ({ g: e.g, d: e.d, st: e.st, reg: e.reg ? String(e.reg) : undefined, note: e.note ? String(e.note) : undefined })));
    EXAUTO = o; route(true);
  } catch (e) {}
}
// ---------- khoá mật khẩu (chỉ lưu mã băm SHA-256, không lưu mật khẩu gốc)
const PWH0 = 'a6e86dea2612d066c7bc896943fa47385ec3b21dc6403df278e9c3ac06a2aba9';
const PWG = { fails: 0, wait: 0, open: false };
function gate() {
  if ($('#gate')) return;
  PWG.open = true; document.body.classList.add('locked'); const app = $('.app'); if (app) app.inert = true; closeModal();
  const d = document.createElement('div'); d.className = 'lock'; d.id = 'gate';
  d.innerHTML = '<form class="modal gate" autocomplete="off"><div class="glogo" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div><h2>LvgnStu</h2><p class="mut" style="margin-top:-4px">Nhập mật khẩu để vào sổ học.</p><div class="pwf"><input id="gpw" type="password" autocomplete="current-password" aria-label="Mật khẩu" placeholder="Mật khẩu" spellcheck="false"><button type="button" id="geye" class="btn gh sm" aria-label="Hiện mật khẩu" aria-pressed="false">Hiện</button></div><p class="sm" id="gmsg" role="alert"></p><button class="btn" id="gok" type="submit">Vào LvgnStu</button><button type="button" class="btn gh sm" id="gfor" style="margin-top:10px;width:100%"' + (S.fb ? '' : ' hidden') + '>Quên mật khẩu? Xác minh bằng Google</button></form>';
  document.body.append(d);
  const f = d.querySelector('form'), i = d.querySelector('#gpw'), msg = d.querySelector('#gmsg'), eye = d.querySelector('#geye'), ok = d.querySelector('#gok');
  setTimeout(() => i.focus(), 30);
  eye.onclick = () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; eye.textContent = on ? 'Ẩn' : 'Hiện'; eye.setAttribute('aria-pressed', on); eye.setAttribute('aria-label', on ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); i.focus(); };
  const gf = d.querySelector('#gfor'); if (gf) gf.onclick = async () => { if (!S.fb) return; gf.disabled = true; try { if (await S.fb.reauth()) { PWG.reset = true; unlockGate(); location.hash = 'caidat'; toast('Đã xác minh — đặt mật khẩu mới ở mục Mật khẩu'); return; } msg.textContent = 'Tài khoản Google không khớp.'; } catch (er) { msg.textContent = 'Chưa xác minh được (' + ((er && er.code) || 'lỗi') + ').'; } gf.disabled = false; };
  f.onsubmit = async e => {
    e.preventDefault(); const left = Math.ceil((PWG.wait - Date.now()) / 1000);
    if (left > 0) { msg.textContent = 'Nhập sai nhiều lần — thử lại sau ' + left + ' giây.'; return; }
    if (!i.value) { msg.textContent = 'Chưa nhập mật khẩu.'; return; }
    ok.disabled = true; ok.textContent = 'Đang kiểm tra…';
    const h = await sha(i.value); await Promise.race([S.ready || Promise.resolve(), new Promise(r => setTimeout(r, 8000))]);
    ok.disabled = false; ok.textContent = 'Vào LvgnStu';
    if (h === (S.st.pwh || (S.mode === 'db' ? null : LS.get('lv_pwh')) || PWH0)) { PWG.fails = 0; unlockGate(); return; }
    PWG.fails++; if (PWG.fails % 5 === 0) PWG.wait = Date.now() + 30000;
    msg.textContent = PWG.fails % 5 === 0 ? 'Sai mật khẩu 5 lần — chờ 30 giây rồi thử lại.' : 'Sai mật khẩu.'; i.select();
    f.classList.remove('shk'); void f.offsetWidth; f.classList.add('shk');
  };
}
function unlockGate() {
  const g = $('#gate'); if (g) g.remove(); PWG.open = false; document.body.classList.remove('locked'); const app = $('.app'); if (app) app.inert = false;
  route(true); if (allW().length) setTimeout(() => popWord(true), 900);
}

// ---------- khởi động
async function boot() {
  gate(); route();
  let doneReady; S.ready = new Promise(r => { doneReady = r; });
  let db = null, user = null;
  try { if (window.claude && window.claude.use) [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) {}
  if (!db && window.LVFB && window.LVFB.on()) { try { const c = await window.LVFB.start(); db = c.db; user = c.user; S.fb = c; const gf = $('#gfor'); if (gf) gf.hidden = false; } catch (e) { console.warn(e); toast('Chưa kết nối được Firebase — tạm lưu trên trình duyệt này'); } }
  let id = null; try { id = user ? await user.id() : null; } catch (e) {}
  if (db && id) {
    try {
      S.mref = db.doc('data/users/' + id + '/main'); S.vref = S.mref.collection('vocab');
      const [m, vv] = await timeout(Promise.all([S.mref.get(), S.vref.limit(1000).get()]), 12000);
      S.st = normSt(m.exists ? clone(m.data()) : null); S.voc = {};
      vv.docs.forEach(x => { const d = x.data(); if (d && d.k) S.voc[d.k] = clone(d.words || []); });
      S.mode = 'db'; S.last = m.exists ? JSON.stringify(m.data()) : '';
      if (!m.exists) { const lm = LS.get('lv_main'); if (lm) { S.st = normSt(lm); save(); } }
      if (!vv.size) { const lv = LS.get('lv_voc'); if (lv && Object.keys(lv).length) { S.voc = lv; Object.keys(lv).forEach(saveDay); } }
      listen(); LS.set('lv_pwh', S.st.pwh || null);
    } catch (e) { local('chưa kết nối được kho dữ liệu'); }
  } else local();
  doneReady();
  try { S.ai = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { S.ai = null; }
  prune();
  $('#sfoot').textContent = S.mode === 'db' ? 'Đã đồng bộ · chỉ bạn xem được' : 'Đang lưu trên trình duyệt này';
  route(true); paint(); loadExams();
}
function local(why) { S.mode = 'local'; S.st = normSt(LS.get('lv_main')); S.voc = LS.get('lv_voc') || {}; S.why = why || ''; }

window.LV = { t2m, m2t, hkL, DOW, weekPlan, ymd2: ymd, dlShim, sjOf, allW, saveDay, findW, reg, regPre, route, esc, $, $$, S, save, toast, modal, closeModal, confirmBox, fd, fds, today, addD, dd, pd, ymd, monday, uid, clone, shuffle, pad, chipSJ, SJ, GOAL, WD, WS, norm, rich, plain, P, BL, BR, band, examList, target, fdt, cssq };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

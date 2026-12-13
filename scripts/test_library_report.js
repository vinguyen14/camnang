/**
 * Kiểm thử GĐ 3 - báo cáo tuần kho học liệu (library-metrics.js + scripts/library_report.js). Không cần mạng.
 * Chạy: node scripts/test_library_report.js
 */
const M = require('../library-metrics.js');
const { buildReport, renderReport, snapshotOf, diffSnapshots, pickBaseline, applyPortal } = require('./library_report.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
}

const Y = 'https://youtu.be/abcdef1', Q = 'https://kiotvietlnd.github.io/elearning/retail/ban-hang/';
const L = (course, title, v, q) => ({ 'Khóa học': course, 'Nội dung': title, 'YouTube': v ? Y + title.length : '', 'Github': q ? Q + encodeURIComponent(title) + '/' : '', 'HDSD': '', 'Mô tả': '' });
const mk = (items) => ({ status: 'success', sheetList: ['Masterdata E-Learning', 'MCQ', 'Tình huống', 'Bài tập'],
  sheets: { 'Masterdata E-Learning': { items }, MCQ: { items: [{}, {}] }, 'Tình huống': { items: [{}] }, 'Bài tập': { items: [{}, {}, {}] } } });

const week1 = mk([L('Retail 01', 'Bán hàng', true, true), L('Retail 01', 'Nhập hàng', false, true), L('FNB 01', 'Gọi món', false, false), L('FNB 01', 'Bếp', true, true)]);
const s1 = M.summarize(week1);
// 4 bài: video 2/4 = 50%, quiz 3/4 = 75% -> sẵn sàng round(25 + 37.5) = 63
check('Công thức sẵn sàng = 50% video + 50% quiz', s1.readiness === 63 && s1.videoPct === 50 && s1.quizPct === 75, s1);
check('Đếm đề / tình huống / bài tập theo tên sheet', s1.mcq === 2 && s1.cases === 1 && s1.exercises === 3);
check('Theo ngành: Retail 75, FNB 50', JSON.stringify(s1.domains.map(d => d.label + d.readiness)) === '["Retail75","FNB50"]', s1.domains);
check('Thẻ Dashboard mặc định 4 khóa thiếu; báo cáo tuần lấy đủ', M.summarize(week1).gaps.length <= 4 && M.summarize(week1, { gapLimit: 0 }).gaps.length === 2);
check('Khóa thiếu nhiều nhất xếp trước (FNB 01)', s1.gaps[0].course === 'FNB 01' && s1.gaps[0].missVideo === 1 && s1.gaps[0].missQuiz === 1);
check('Bỏ dòng trống trong Sheet', M.summarize(mk([L('Retail 01', 'A', true, true), { 'Khóa học': '', 'Nội dung': '' }])).total === 1);

// Thẻ Dashboard dùng đúng hàm này
const fs = require('fs'), path = require('path');
const er = fs.readFileSync(path.join(__dirname, '..', 'elearning-report.js'), 'utf8');
check('elearning-report.js dùng LibraryMetrics.summarize', /LibraryMetrics\.summarize\(data\)/.test(er) && !/const DOMAINS/.test(er));
const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
check('index.html nạp library-metrics.js trước elearning-report.js', idx.indexOf('library-metrics.js') !== -1 && idx.indexOf('library-metrics.js') < idx.indexOf('elearning-report.js'));

// So sánh tuần
const d1 = new Date(2026, 11, 7), d2 = new Date(2026, 11, 14);
const snap1 = snapshotOf(s1, M.lessonList(week1), d1);
const week2 = mk([L('Retail 01', 'Bán hàng', true, true), L('Retail 01', 'Nhập hàng', true, true), L('FNB 01', 'Gọi món', false, true), L('FNB 01', 'Bếp', false, true), L('Hotel 01', 'Đặt phòng', false, true)]);
const r2 = buildReport(week2, null, { snapshots: [snap1] }, d2);
const df = r2.diff;
check('Bổ sung video: Nhập hàng', df.filledVideo.length === 1 && df.filledVideo[0].title === 'Nhập hàng', df.filledVideo);
check('Bổ sung quiz: Gọi món', df.filledQuiz.length === 1 && df.filledQuiz[0].title === 'Gọi món');
check('Mất link video: Bếp', df.lostVideo.length === 1 && df.lostVideo[0].title === 'Bếp');
check('Bài mới: Đặt phòng (thiếu video)', df.added.length === 1 && df.added[0].title === 'Đặt phòng' && !df.added[0].video);
check('Không có bài bị gỡ', df.removed.length === 0);
const md2 = renderReport(r2);
check('Báo cáo có phần chênh lệch so với tuần trước', md2.indexOf('so với 07/12') !== -1 && md2.indexOf('✅ Vừa bổ sung video (1)') !== -1 && md2.indexOf('⚠️ Mất link video (1)') !== -1, md2.slice(0, 600));
check('Báo cáo liệt kê bài thiếu theo khóa', /\*\*FNB 01\*\* — 2 thiếu video/.test(md2) && md2.indexOf('Đặt phòng (video)') !== -1);
check('Không tải được Cổng thì ghi rõ', md2.indexOf('Cổng học tập: không tải được') !== -1);

const r1 = buildReport(week1, null, { snapshots: [] }, d1);
check('Tuần đầu: chưa có so sánh', r1.diff === null && renderReport(r1).indexOf('Chưa có bản chụp tuần trước') !== -1);
check('Bài trùng tên trong cùng khóa vẫn tách riêng', Object.keys(snapshotOf(s1, [{ course: 'A', title: 'x', video: 1, quiz: 1 }, { course: 'A', title: 'x', video: 0, quiz: 1 }], d1).lessons).length === 2);

// Chọn mốc so sánh: bản cách >= 6 ngày gần nhất
const snaps = [{ date: '2026-11-30' }, { date: '2026-12-07' }, { date: '2026-12-12' }];
check('Mốc so sánh = bản tuần trước (07/12), bỏ bản 12/12', pickBaseline({ snapshots: snaps }, d2).date === '2026-12-07');
check('Chạy lại cùng ngày không tự so với chính nó', pickBaseline({ snapshots: [{ date: '2026-12-14' }] }, d2) === null);

// Ghép Cổng học tập bằng chính elearning-sync.js (fetch giả)
const csv = 'Khóa học,Nội dung,YouTube,Github,HDSD,Infographic,Mô tả,Ngày\n' +
  `Retail 01,Nhập hàng,https://youtu.be/NEWVIDEO1,${Q}${encodeURIComponent('Nhập hàng')}/,,,,2026-12-01\n` +
  'Retail 01,QR Cửa Hàng,,https://kiotvietlnd.github.io/elearning/retail/qr/,,,,2026-12-05\n';
const fakeFetch = async (url) => ({ ok: true, status: 200, text: async () => (/export\?format=csv/.test(url) ? csv : '{"generatedAt":"2026-12-05","items":{}}') });
(async () => {
  const data = JSON.parse(JSON.stringify(week1));
  const portal = await applyPortal(data, fakeFetch);
  const after = M.summarize(data);
  check('Ghép Cổng: 1 tính năng ngoài khóa (QR Cửa Hàng)', portal && portal.outCourse === 1 && portal.outList[0].title === 'QR Cửa Hàng', portal);
  check('Ghép Cổng: video mới của "Nhập hàng" được tính vào độ phủ', after.videoPct === 75 && after.total === 4, after);

  const passed = results.filter(x => x.pass).length;
  console.log(`\nKẾT QUẢ: ${passed}/${results.length} PASS`);
  process.exit(passed === results.length ? 0 : 1);
})().catch(e => { console.log('FAIL  lỗi: ' + e.message); console.log('\nKẾT QUẢ: 0/1 PASS'); process.exit(1); });

/**
 * Kiểm thử GĐ 2 - cảnh báo học viên vắng / điểm thấp (scripts/attendance_alert.js). Không cần mạng.
 * Chạy: node scripts/test_attendance_alert.js
 */
const { analyze, renderDraft } = require('./attendance_alert.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail ? '  -> ' + JSON.stringify(detail) : ''}`);
}

const H = ["Timestamp", "Mã Khóa", "Nhóm Khóa", "Buổi", "Ngày Học", "Email", "Họ Tên", "Phòng Ban", "Khu Vực", "Lộ Trình", "Câu Đúng", "Tổng Câu", "Tỷ Lệ (%)", "Điểm Danh", "Ngoài Danh Sách"];
const row = (course, ses, date, email, name, region, pct, present, stranger) =>
  ['t', course, 'SPCB', String(ses), date, email, name, 'DS' + name, region, 'Retail', '', '', present ? String(pct) : '0', present ? 'Có mặt' : 'Vắng', stranger ? 'Có' : ''];
const tienDo = [H,
  // Khóa đang chạy 26KV40: 3 buổi 08-10/12
  row('26KV40', 1, '2026-12-08', 'a@k.com', 'An', 'HN', 90, true), row('26KV40', 2, '2026-12-09', 'a@k.com', 'An', 'HN', 85, true), row('26KV40', 3, '2026-12-10', 'a@k.com', 'An', 'HN', 88, true),
  row('26KV40', 1, '2026-12-08', 'b@k.com', 'Bình', 'HN', 0, false), row('26KV40', 2, '2026-12-09', 'b@k.com', 'Bình', 'HN', 70, true), row('26KV40', 3, '2026-12-10', 'b@k.com', 'Bình', 'HN', 0, false),
  row('26KV40', 1, '2026-12-08', 'c@k.com', 'Chi', 'HCM', 60, true), row('26KV40', 2, '2026-12-09', 'c@k.com', 'Chi', 'HCM', 65, true), row('26KV40', 3, '2026-12-10', 'c@k.com', 'Chi', 'HCM', 0, false),
  row('26KV40', 1, '2026-12-08', 'd@k.com', 'Dũng', 'HCM', 40, true), row('26KV40', 2, '2026-12-09', 'd@k.com', 'Dũng', 'HCM', 30, true), row('26KV40', 3, '2026-12-10', 'd@k.com', 'Dũng', 'HCM', 45, true),
  row('26KV40', 1, '2026-12-08', 'x@gmail.com', 'Lạ', 'HCM', 0, false, true),
  // Khóa cũ (quá 10 ngày) - không xét
  row('26KV30', 1, '2026-11-10', 'z@k.com', 'Zeta', 'DN', 0, false), row('26KV30', 2, '2026-11-11', 'z@k.com', 'Zeta', 'DN', 0, false)
];
const ketQua = [
  ["Timestamp", "Mã Khóa", "Nhóm Khóa", "STT", "Mã NV", "Họ Tên", "Phòng Ban", "Email Công Ty", "Lần Kiểm Tra", "Điểm", "Kết Quả", "Username LMS", "Password", "Điểm Danh"],
  ['2026-12-06 10:00:00', '26KV38', 'SPCB', 1, 'NV1', 'Giang', 'DSHN1', 'g@k.com', '2', '70', 'Fail', '', '', 'Có mặt'],
  ['2026-12-06 10:00:00', '26KV38', 'SPCB', 2, 'NV2', 'Hà', 'DSHN2', 'h@k.com', '1', '-', 'Miss', '', '', 'Vắng'],
  ['2026-12-06 10:00:00', '26KV38', 'SPCB', 3, 'NV3', 'Khoa', 'DSHN3', 'k@k.com', '1', '95', 'Pass', '', '', 'Có mặt'],
  ['2026-11-01 10:00:00', '26KV20', 'SPCB', 1, 'NV9', 'Cũ', 'DSX', 'old@k.com', '2', '50', 'Fail', '', '', 'Có mặt'],
  ['2026-12-07 10:00:00', 'INV-2612', 'TAX', 1, 'NV7', 'Thuế', 'DSY', 'tax@k.com', '2', '40', 'Fail', '', '', 'Có mặt']
];

const r = analyze({ tienDo, ketQua }, { today: new Date(2026, 11, 10) });
const of = (email, type) => r.alerts.find(a => a.email === email && a.type === type);
check('Chỉ xét khóa trong 10 ngày gần nhất', r.activeCourses.length === 1 && r.activeCourses[0].id === '26KV40' && !r.alerts.some(a => a.course === '26KV30' || a.course === '26KV20'), r.activeCourses);
check('Bỏ học viên ngoài danh sách', !r.alerts.some(a => a.email === 'x@gmail.com') && r.activeCourses[0].learners === 4);
check('🔴 Vắng ≥ 2 buổi: Bình (Buổi 1, 3)', of('b@k.com', 'absent') && of('b@k.com', 'absent').detail.indexOf('Buổi 1, Buổi 3') !== -1 && of('b@k.com', 'absent').level === 'red');
check('Vắng ≥2 thì không báo trùng "vắng buổi gần nhất"', !of('b@k.com', 'absent_latest'));
check('🟠 Vắng buổi gần nhất: Chi', of('c@k.com', 'absent_latest') && of('c@k.com', 'absent_latest').level === 'orange');
check('🟡 Điểm dưới 50% 2 buổi liền: Dũng (3 buổi)', of('d@k.com', 'low_score') && of('d@k.com', 'low_score').detail.indexOf('Buổi 1 (40%), Buổi 2 (30%), Buổi 3 (45%)') !== -1);
check('An học đủ, điểm tốt -> không cảnh báo', !r.alerts.some(a => a.email === 'a@k.com'));
check('🔴 Khóa vừa đóng: Giang Fail, Hà Miss; Khoa Pass không báo', of('g@k.com', 'final_fail') && of('h@k.com', 'final_fail').detail === 'không làm bài thi cuối khóa' && !of('k@k.com', 'final_fail'));
check('Chỉ xét khóa SPCB (bỏ khóa TAX trong KetQuaHocVien)', !r.alerts.some(a => a.email === 'tax@k.com'));
check('Khóa đóng đã lâu không báo', !r.alerts.some(a => a.email === 'old@k.com') && r.closedCourses.join() === '26KV38');

const md = renderDraft(r, {});
check('Bản nháp nhóm theo Khu vực, có tin nhắn gợi ý', md.indexOf('## HCM') !== -1 && md.indexOf('## HN') !== -1 && md.indexOf('Chào anh/chị Quản lý HCM') !== -1);
check('Bản nháp ghi rõ không tự gửi', md.indexOf('Script không gửi tin nhắn nào') !== -1);
const seen = {}; r.alerts.forEach(a => { seen[a.key] = '2026-12-10'; });
const md2 = renderDraft(r, seen);
check('Lần chạy sau: mục đã báo không lặp lại', md2.indexOf('Không có cảnh báo mới') !== -1 && md2.indexOf(`Đã báo trước đó: ${r.alerts.length}`) !== -1);

// Thêm buổi mới vắng -> khóa (key) đổi -> báo lại
const r2 = analyze({ tienDo: tienDo.concat([row('26KV40', 4, '2026-12-11', 'c@k.com', 'Chi', 'HCM', 0, false)]), ketQua: [] }, { today: new Date(2026, 11, 11) });
const c2 = r2.alerts.find(a => a.email === 'c@k.com');
check('Chi vắng thêm Buổi 4 -> lên mức 🔴 và là cảnh báo mới', c2 && c2.type === 'absent' && !seen[c2.key]);
// Dữ liệu dạng object như doGet() trả về (data.sheets[tab].items) -> kết quả giống mảng 2 chiều
const R = require('../attendance-rules.js');
const asItems = (values) => values.slice(1).map(rw => { const o = {}; values[0].forEach((h, i) => { o[h] = rw[i]; }); return o; });
const rObj = R.analyze({ tienDo: asItems(tienDo), ketQua: asItems(ketQua) }, { today: new Date(2026, 11, 10) });
check('Thẻ Dashboard (dữ liệu doGet dạng object) cho cùng kết quả', JSON.stringify(rObj.alerts.map(a => a.key)) === JSON.stringify(r.alerts.map(a => a.key)));
const msg = R.regionMessage('HCM', R.byRegion(r.alerts).find(g => g.region === 'HCM').alerts);
check('Tin nhắn copy: 1 dòng / học viên, gộp nhiều cảnh báo', /^Chào anh\/chị Quản lý HCM,/.test(msg) && msg.split('\n').filter(l => l.startsWith('- ')).length === 2);
check('Không truyền today -> không làm hỏng Date gốc', (() => { const d = new Date(2026, 11, 10, 15, 30); R.analyze({ tienDo: [H] }, { today: d }); return d.getHours() === 15; })());
check('Không có dữ liệu -> không lỗi', analyze({ tienDo: [H], ketQua: [] }, { today: new Date(2026, 11, 10) }).alerts.length === 0);

const passed = results.filter(x => x.pass).length;
console.log(`\nKẾT QUẢ: ${passed}/${results.length} PASS`);
process.exit(passed === results.length ? 0 : 1);

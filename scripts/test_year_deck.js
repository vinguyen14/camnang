/**
 * Kiểm thử bộ slide tổng kết năm (year-deck.js) — phần tính toán & kiểm tra gói, không cần trình duyệt.
 * Chạy: node scripts/test_year_deck.js
 */
const Y = require('../year-deck.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
}

// --- định dạng số kiểu Việt Nam
check('fmt: phân nhóm nghìn bằng dấu chấm', Y.fmt(1251) === '1.251' && Y.fmt(1234567) === '1.234.567');
check('fmt: thập phân bằng dấu phẩy', Y.fmt(4.853, 2) === '4,85' && Y.fmt(99, 1) === '99,0');
check('fmt: giá trị rỗng / sai thành "–"', Y.fmt(null) === '–' && Y.fmt('abc') === '–' && Y.fmt(undefined) === '–');
check('pct: chia cho 0 thành "–"', Y.pct(5, 0) === '–' && Y.pct(785, 793) === '99,0%');

// --- kiểm tra gói
const good = { kind: Y.KIND, year: 2026, kpi: { allClasses: 1 }, monthly: [{ m: 1, vi: 3, el: 0 }] };
check('Gói hợp lệ được nhận', Y.validatePack(good).ok, Y.validatePack(good));
check('Sai kind bị từ chối', !Y.validatePack(Object.assign({}, good, { kind: 'khac' })).ok);
check('Thiếu năm bị từ chối', !Y.validatePack(Object.assign({}, good, { year: 'abc' })).ok);
check('Không phải object bị từ chối', !Y.validatePack(null).ok && !Y.validatePack([1]).ok && !Y.validatePack('x').ok);
check('Tháng ngoài 1–12 bị từ chối', !Y.validatePack(Object.assign({}, good, { monthly: [{ m: 13 }] })).ok);
const piiMail = JSON.parse(JSON.stringify(good)); piiMail.narrative = { thanks: 'liên hệ ten.ho@kiotviet.com' }; // email mẫu
check('Gói có email (kể cả trong phần chữ) bị chặn', !Y.validatePack(piiMail).ok);
const piiCode = JSON.parse(JSON.stringify(good)); piiCode.groups = [{ key: 'SPCB', note: 'HV LD00001' }]; // mã mẫu (giả), dạng chi nhánh + 5 số
check('Gói có mã nhân viên bị chặn', !Y.validatePack(piiCode).ok);
check('Mã lớp 26KV16 / INV-2605 không bị nhầm là dữ liệu cá nhân', Y.findPersonalData({ a: '26KV16', b: 'INV-2605', c: 'KV1-2607' }) === null);

// --- gói tối thiểu từ MasterDB
const items = [
  { courseId: 'A', groupName: 'SPCB', month: 1, startDate: '2026-01-05', totalTrainees: 20, passedTrainees: 19, csat: 4.8 },
  { courseId: 'B', groupName: 'tax', month: 3, startDate: '05/03/2026', totalTrainees: 10, passedTrainees: 10, csat: 4.0 },
  { courseId: 'C', groupName: 'KV1', month: 3, startDate: '2025-03-05', totalTrainees: 99, passedTrainees: 99, csat: 3 },
  { courseId: 'D', groupName: 'FNB', month: 5, startDate: '2026-05-01', totalTrainees: -4, passedTrainees: 'x' }];
const p = Y.packFromMaster(items, 2026);
check('Chỉ lấy lớp của năm báo cáo', p.kpi.allClasses === 3 && p.kpi.allTrainees === 30, p.kpi);
check('Số âm / chữ được coi là 0', p.kpi.allPassed === 29);
check('Hài lòng trung bình có trọng số theo học viên', p.kpi.csatAll === 4.53, p.kpi.csatAll);
check('Gom theo khóa, mã khóa viết hoa, có nhãn tiếng Việt', p.groups.some(g => g.key === 'TAX' && g.label === 'HĐĐT – Kế toán'), p.groups);
check('Đủ 12 tháng', p.monthly.length === 12 && p.monthly[2].classes === 1 && p.monthly[2].vi === 10);
check('Gói tự tính vẫn qua được kiểm tra', Y.validatePack(p).ok, Y.validatePack(p));
check('MasterDB không có ngày thì dùng toàn bộ lớp không rõ năm', Y.packFromMaster([{ groupName: 'SPCB', month: 2, totalTrainees: 5 }], 2026).kpi.allClasses === 1);
check('MasterDB rỗng / sai kiểu không lỗi', Y.packFromMaster(null, 2026).kpi.allClasses === 0);
check('Gói tự tính có nội dung mặc định riêng (không dùng chung tham chiếu)', p.narrative !== Y.DEFAULT_NARRATIVE.narrative && p.narrative.timeline !== Y.DEFAULT_NARRATIVE.timeline);

// --- đọc / ghi đường dẫn nội dung
const o = { narrative: { timeline: [{ text: 'a' }] } };
Y.setPath(o, 'narrative.timeline.0.text', 'b');
Y.setPath(o, 'narrative.plan.1.title', 'c');
check('setPath / getPath', Y.getPath(o, 'narrative.timeline.0.text') === 'b' && Array.isArray(o.narrative.plan) && Y.getPath(o, 'narrative.plan.1.title') === 'c');
check('Bộ slide có 12 slide', Y.SLIDE_COUNT === 12);

// Báo cáo kỳ (nút Trình Chiếu): tính trực tiếp từ các lớp đã lọc theo kỳ
const kyItems = [
  { courseId: 'A1', groupName: 'SPCB', startDate: '2026-10-05', totalTrainees: 20, passedTrainees: 19, csat: 4.8, highlights: 'Lớp sôi nổi; Làm bài đúng hạn', issues: 'Liên hệ ten.ho@kiotviet.com' },
  { courseId: 'A2', groupName: 'TAX', startDate: '12/11/2026', totalTrainees: 10, passedTrainees: 10, actionPlan: 'Thêm bài tập' },
  { courseId: 'A3', groupName: 'SPCB', month: 12, totalTrainees: 5, passedTrainees: 4 }];
const ky = Y.packFromItems(kyItems, { year: 2026, label: 'Quý 4/2026', months: [10, 11, 12] });
check('Báo cáo kỳ: đủ số lớp và học viên', ky.kpi.allClasses === 3 && ky.kpi.allTrainees === 35 && ky.kpi.allPassed === 33, ky.kpi);
check('Báo cáo kỳ: chỉ các tháng trong kỳ, đọc được tháng từ ngày', ky.monthly.map(m => m.m).join() === '10,11,12' && ky.monthly.map(m => m.vi).join() === '20,10,5', ky.monthly);
check('Báo cáo kỳ: chế độ period, tiêu đề theo kỳ', ky.mode === 'period' && ky.meta.subtitle === 'Quý 4/2026');
check('Báo cáo kỳ: lấy điểm sáng / kế hoạch, bỏ dòng có email', ky.notes.highlights.length === 2 && ky.notes.plans[0] === 'Thêm bài tập' && ky.notes.issues.length === 0, ky.notes);
check('Báo cáo kỳ: gói không chứa dữ liệu cá nhân', !Y.findPersonalData(ky));
check('monthOf: đọc tháng từ yyyy-mm-dd và dd/mm/yyyy', Y.monthOf({ startDate: '2026-03-09' }) === 3 && Y.monthOf({ startDate: '09/07/2026' }) === 7 && Y.monthOf({ month: '5' }) === 5);

const pass = results.filter(r => r.pass).length;
console.log(`\nKẾT QUẢ: ${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);

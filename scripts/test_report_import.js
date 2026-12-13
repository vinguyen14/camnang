/**
 * Kiểm thử nút "Nhập báo cáo từ file" (report-import.js) – phần xử lý thuần, không cần mạng / trình duyệt.
 * Chạy: node scripts/test_report_import.js
 */
const fs = require('fs');
const path = require('path');
const RI = require('../report-import.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail ? '  -> ' + JSON.stringify(detail) : ''}`);
}
const file = (items, extra) => JSON.stringify(Object.assign({ kind: RI.FILE_KIND, version: 1, year: 2026, items }, extra || {}));
const base = (o) => Object.assign({ courseId: '26KV01', groupName: 'SPCB', month: 1, startDate: '2026-01-05', finishDate: '2026-01-09',
  totalTrainees: 11, passedTrainees: 11, failedTrainees: 0, csat: '4.86', highlights: 'Điểm TB 92%', issues: '', status: 'Hoàn thành', timestamp: 1767225600000 }, o || {});

// 1. Đọc file hợp lệ, bỏ trường phụ
let r = RI.parseImportFile(file([base({ _trainer: 'Vi', _source: 'x', _tracks: { Sales: 11 } }), base({ courseId: 'inv-2601 ', groupName: 'TAX', csat: '4,69' })]));
check('Đọc file hợp lệ: 2 khóa, không lỗi', r.items.length === 2 && r.errors.length === 0, r);
check('Chỉ giữ đúng 16 cột MasterDB (bỏ _trainer, _source, _tracks)', r.items.every(it => Object.keys(it).length === 16 && !('_trainer' in it)), Object.keys(r.items[0]));
check('Thứ tự cột khớp MASTER_HEADERS', RI.FIELDS.join(',') === 'timestamp,groupName,courseId,month,startDate,finishDate,totalTrainees,passedTrainees,failedTrainees,csat,highlights,issues,actionPlan,status,listLink,quizLink');
check('Chuẩn hóa mã khóa (trim + viết hoa)', r.items[1].courseId === 'INV-2601', r.items[1].courseId);
check('CSAT dấu phẩy -> 4.69', r.items[1].csat === '4.69', r.items[1].csat);

// 2. Từ chối file sai mẫu / hỏng
check('Từ chối JSON hỏng', RI.parseImportFile('{abc').errors.length === 1);
check('Từ chối file sai "kind"', RI.parseImportFile(JSON.stringify({ kind: 'khac', items: [] })).errors.length === 1);
check('Từ chối file quá 2000 khóa', RI.parseImportFile(file(Array.from({ length: 2001 }, (_, i) => base({ courseId: 'X' + i })))).errors.length === 1);
r = RI.parseImportFile(file([base(), base(), base({ courseId: '' })]));
check('Báo khóa trùng và dòng thiếu mã', r.items.length === 1 && r.errors.length === 2, r.errors);

// 3. Chặn dữ liệu cá nhân
const at = String.fromCharCode(64);
r = RI.parseImportFile(file([base({ highlights: 'Liên hệ nguyen.van.a' + at + 'kiotviet.com' })]));
check('Chặn email trong file', r.items.length === 0 && /email/.test(r.errors[0] || ''), r.errors);
r = RI.parseImportFile(file([base({ issues: 'HV ' + 'HN' + '04789 vắng' })]));
check('Chặn mã nhân viên trong file', r.items.length === 0 && /mã nhân viên/.test(r.errors[0] || ''), r.errors);
r = RI.parseImportFile(file([base({ _note: 'gửi cho a' + at + 'b.vn' })]));
check('Chặn cả khi dữ liệu cá nhân nằm ở trường phụ', r.items.length === 0, r);
r = RI.parseImportFile(file([base({ courseId: 'HT-2511', highlights: 'Quiz hằng ngày: B1 92.5%, B2 95%' })]));
check('Không báo nhầm mã lớp / số liệu thường', r.items.length === 1 && r.errors.length === 0, r.errors);

// 4. Làm sạch số liệu
const s = RI.sanitizeItem({ courseId: 'A', totalTrainees: '-3', passedTrainees: '5', failedTrainees: 'abc', csat: '7', month: '13', timestamp: 'x' });
check('Số âm/không hợp lệ -> 0, tổng HV không nhỏ hơn đạt + chưa đạt', s.totalTrainees === 5 && s.failedTrainees === 0, s);
check('CSAT ngoài thang 0–5 -> bỏ trống', s.csat === '', s.csat);
check('Tháng ngoài 1–12 -> bỏ trống, timestamp lỗi -> thời điểm hiện tại', s.month === '' && s.timestamp > 0, s);
check('Cắt văn bản quá dài (1000 ký tự)', RI.sanitizeItem({ courseId: 'A', highlights: 'x'.repeat(5000) }).highlights.length === 1000);

// 5. So sánh với MasterDB trên máy – không ghi đè dữ liệu nhập tay theo mặc định
const local = [
  { courseId: '26KV01', groupName: 'SPCB', month: '1', startDate: '2026-01-05T00:00:00', finishDate: '2026-01-09', totalTrainees: '11', passedTrainees: '11', failedTrainees: '0', csat: '4.86', highlights: 'Điểm TB 92%', issues: '', status: 'Hoàn thành' },
  { courseId: 'inv-2601', groupName: 'TAX', month: '1', totalTrainees: '20', passedTrainees: '18', failedTrainees: '2', csat: '4.7', highlights: 'Nhập tay', status: 'Hoàn thành' }
];
const items = RI.parseImportFile(file([base(), base({ courseId: 'INV-2601', groupName: 'TAX', totalTrainees: 22, passedTrainees: 20, failedTrainees: 2, csat: '4.69' }), base({ courseId: '26KV05', month: 3 })])).items;
const d = RI.diffWithLocal(items, local);
check('Khóa giống hệt (kể cả ngày dạng ISO) -> "same"', d[0].status === 'same', d[0]);
check('Khóa tháng 1 nhập tay khác số liệu -> "changed" + liệt kê cột khác', d[1].status === 'changed' && d[1].changes.includes('totalTrainees') && d[1].changes.includes('highlights'), d[1].changes);
check('CSAT chênh < 0.005 không tính là khác', !RI.diffWithLocal([base({ csat: '4.861' })], [Object.assign({}, local[0], { csat: '4.86' })])[0].changes.includes('csat'));
check('Khóa chưa có -> "new"', d[2].status === 'new');
check('MasterDB trên máy hỏng/không phải mảng -> tất cả là "new"', RI.diffWithLocal(items, null).every(x => x.status === 'new'));

// 6. Ghép vào MasterDB trên máy
const merged = RI.mergeIntoLocal(local, [items[1], items[2]]);
check('Ghép: cập nhật khóa có sẵn, thêm khóa mới, không nhân bản', merged.length === 3 && merged[1].totalTrainees === 22 && merged[2].courseId === '26KV05', merged);
check('Ghép không làm thay đổi mảng gốc', local.length === 2 && local[1].totalTrainees === '20');

// 7. An toàn mã nguồn
const src = fs.readFileSync(path.join(__dirname, '..', 'report-import.js'), 'utf8');
check('Chỉ gửi action batch_upsert (không xóa / ghi tab khác)', (src.match(/action:\s*'([a-z_]+)'/g) || []).every(m => /batch_upsert/.test(m)) && /batch_upsert/.test(src));
check('Không tự gắn token / mật khẩu trong mã', !/token\s*[:=]|password/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
check('Escape HTML khi hiển thị dữ liệu từ file', /const esc = /.test(src) && /\$\{esc\(it\.courseId\)\}/.test(src));
check('Mặc định chỉ chọn khóa mới', /checked: r\.status === 'new'/.test(src));
const html = fs.readFileSync(path.join(__dirname, '..', 'settings.html'), 'utf8');
check('settings.html có chỗ gắn #report-import và nạp report-import.js', /id="report-import"/.test(html) && /<script src="report-import\.js"><\/script>/.test(html));

const failed = results.filter(x => !x.pass).length;
console.log(`\nKẾT QUẢ: ${results.length - failed}/${results.length} PASS`);
process.exit(failed ? 1 : 0);

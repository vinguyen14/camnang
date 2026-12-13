/**
 * Kiểm thử phần so sánh của Radar tự quét (scripts/radar_scan.js) - không cần mạng.
 * Chạy: node scripts/test_radar_scan.js
 */
const { parseCsv, diff, renderDigest, itemKey } = require('./radar_scan.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail ? '  -> ' + JSON.stringify(detail) : ''}`);
}

const it = (course, title, quiz, extra) => Object.assign({ 'Khóa học': course, 'Nội dung': title, 'Github': quiz ? 'https://kiotvietlnd.github.io/elearning/' + quiz : '', 'YouTube': '', 'HDSD': '', 'Infographic': '', 'Mô tả': '' }, extra || {});
const toMap = arr => { const m = {}; arr.forEach(x => { m[itemKey(x)] = x; }); return m; };

// CSV có dấu phẩy, nháy kép, xuống dòng trong ô
const rows = parseCsv('﻿Khóa học,Nội dung,Mô tả\r\nRetail 01,"Bán hàng, nhanh","Dòng 1\nDòng ""2"""\r\n');
check('parseCsv: bỏ BOM, giữ dấu phẩy / nháy / xuống dòng trong ô', rows[0][0] === 'Khóa học' && rows[1][1] === 'Bán hàng, nhanh' && rows[1][2] === 'Dòng 1\nDòng "2"', rows);

const A = it('Retail 01', 'Bán hàng', 'retail/ban-hang', { 'YouTube': 'https://www.youtube.com/watch?v=AAAAAAA1' });
const B = it('FNB 01', 'Gọi món QR', 'fnb/goi-mon-qr');
const C = it('Hotel 01', 'Đặt phòng', 'hotel/dat-phong');
const prev = { items: toMap([A, B, C]), meta: { 'fnb/goi-mon-qr': { type: 'UPDATE', typeLabel: 'Cập nhật nội dung', commitDate: '01/12/2026', summary: 'cũ' } } };

// Không đổi gì -> không báo
let d = diff(prev, { items: toMap([A, B, C]), meta: prev.meta }, { days: 7 });
check('Không có thay đổi -> danh sách trống', !d.baseline && !d.added.length && !d.changed.length && !d.removed.length && !d.metaNew.length, d);

// Video cùng mã nhưng khác dạng link -> không tính là đổi
const A2 = Object.assign({}, A, { 'YouTube': 'https://youtu.be/AAAAAAA1' });
d = diff(prev, { items: toMap([A2, B, C]), meta: prev.meta }, { days: 7 });
check('Cùng video, khác dạng link -> không báo đổi', d.changed.length === 0, d.changed);

// Bài mới, bài bị gỡ, đổi video, nhật ký mới
const A3 = Object.assign({}, A, { 'YouTube': 'https://www.youtube.com/watch?v=BBBBBBB2' });
const D = it('Salon 01', 'Đặt lịch', 'salon/dat-lich', { 'Mô tả': 'Tính năng đặt lịch' });
const meta2 = Object.assign({}, prev.meta, {
  'fnb/goi-mon-qr': { type: 'UPDATE', typeLabel: 'Cập nhật nội dung', commitDate: '08/12/2026', summary: 'mới' },
  'salon/dat-lich': { type: 'NEW', typeLabel: 'Bài mới', commitDate: '08/12/2026', summary: 'Bài mới đặt lịch' }
});
d = diff(prev, { items: toMap([A3, B, D]), meta: meta2 }, { days: 7 });
check('Phát hiện bài mới', d.added.length === 1 && d.added[0].item['Nội dung'] === 'Đặt lịch', d.added);
check('Bài mới lấy tóm tắt từ nhật ký Cổng', d.added[0].meta && d.added[0].meta.summary === 'Bài mới đặt lịch');
check('Phát hiện bài bị gỡ khỏi Cổng', d.removed.length === 1 && d.removed[0].item['Nội dung'] === 'Đặt phòng', d.removed);
check('Phát hiện đổi video', d.changed.length === 1 && d.changed[0].changes[0].label === 'video', d.changed);
check('Nhật ký Cổng đổi ngày -> báo cập nhật nội dung', d.metaNew.length === 1 && d.metaNew[0].path === 'fnb/goi-mon-qr', d.metaNew);
check('Bài mới không bị nhắc lại trong phần cập nhật', !d.metaNew.some(m => m.path === 'salon/dat-lich'));

// Lần quét đầu: chỉ lấy bài có ngày commit trong N ngày
const today = new Date();
const fmt = (x) => `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`;
const old = new Date(today); old.setDate(old.getDate() - 30);
const metaB = { 'fnb/goi-mon-qr': { type: 'UPDATE', commitDate: fmt(today), summary: 'gần' }, 'retail/ban-hang': { type: 'UPDATE', commitDate: fmt(old), summary: 'xa' } };
d = diff(null, { items: toMap([A, B]), meta: metaB }, { days: 7 });
check('Lần đầu: đánh dấu baseline, chỉ lấy cập nhật trong 7 ngày', d.baseline && d.metaNew.length === 1 && d.metaNew[0].path === 'fnb/goi-mon-qr', d.metaNew);

const md = renderDigest(Object.assign(d, { days: 7 }), { items: toMap([A, B]), meta: metaB, generatedAt: 'x' }, today);
check('Bản tóm tắt có tiêu đề và link bài', md.indexOf('# Radar Cổng học tập') === 0 && md.indexOf('fnb/goi-mon-qr') !== -1);

const passed = results.filter(r => r.pass).length;
console.log(`\nKẾT QUẢ: ${passed}/${results.length} PASS`);
process.exit(passed === results.length ? 0 : 1);

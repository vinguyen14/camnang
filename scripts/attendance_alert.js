/**
 * GĐ 2 · CẢNH BÁO HỌC VIÊN VẮNG / ĐIỂM THẤP (SPCB) - 10/12/2026
 *
 * Đầu vào: file JSON do agent lưu sau khi ĐỌC (chỉ đọc) Google Sheet backend:
 *   { "tienDo": [[tiêu đề...], [dòng...], ...],   // tab TienDoBuoiHoc
 *     "ketQua": [[tiêu đề...], [dòng...], ...] }  // tab KetQuaHocVien (không bắt buộc)
 * Đầu ra: agents/alerts/YYYY-MM-DD.md (bản nháp tin nhắn theo Khu vực) + agents/alerts/latest.json.
 * Script KHÔNG gửi gì đi. Ai cần báo thì Trainer tự gửi.
 *
 * Quy tắc nằm ở attendance-rules.js (dùng chung với thẻ trên Bảng điều khiển):
 *   🔴 Vắng từ 2 buổi trở lên trong một khóa đang chạy.
 *   🔴 Không đạt cuối khóa (Fail / Miss trong KetQuaHocVien) của khóa vừa đóng.
 *   🟠 Vắng buổi gần nhất của khóa đang chạy (cảnh báo sớm, chỉ khi chưa vắng ≥ 2 buổi).
 *   🟡 Điểm dưới 50% ở 2 buổi liền nhau (các buổi có mặt).
 * Chỉ xét khóa có buổi học / ngày đóng khóa trong RULES.activeDays ngày gần nhất.
 * Mục đã báo ở lần chạy trước được đánh dấu "đã báo", không lặp lại trong bản nháp.
 *
 * Chạy: node scripts/attendance_alert.js --input <file.json> [--today 2026-12-10] [--dry-run]
 */
'use strict';
const fs = require('fs');
const path = require('path');

const { RULES, ICON, analyze, byRegion, regionMessage, toObjects, parseDay } = require('../attendance-rules.js');
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'agents', 'alerts');
const STATE_FILE = path.join(OUT_DIR, 'state.json');

function renderDraft(result, seen) {
  seen = seen || {};
  const fresh = result.alerts.filter(a => !seen[a.key]);
  const old = result.alerts.length - fresh.length;
  const [y, m, d] = result.today.split('-');
  const L = [`# Cảnh báo học viên SPCB — ${d}/${m}/${y}`, ''];
  const courses = result.activeCourses.map(c => `${c.id} (đã chấm ${c.sessions} buổi, ${c.learners} HV)`).join(', ');
  L.push(`Khóa đang chạy: ${courses || 'không có'}${result.closedCourses.length ? ` · Khóa vừa đóng: ${result.closedCourses.join(', ')}` : ''}`);
  L.push(`Mới: ${fresh.length} · Đã báo trước đó: ${old}`);
  L.push('');
  if (!fresh.length) { L.push('> Không có cảnh báo mới.'); return L.join('\n'); }
  L.push('> Bản nháp — kiểm tra lại rồi tự gửi. Script không gửi tin nhắn nào.');
  L.push('');
  byRegion(fresh).forEach(({ region, alerts: list }) => {
    L.push(`## ${region} (${list.length})`);
    list.forEach(a => L.push(`- ${ICON[a.level]} **${a.name}** (${a.dept}) · ${a.course}: ${a.detail}`));
    L.push('', 'Tin nhắn gợi ý:', '```', regionMessage(region, list), '```', '');
  });
  return L.join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i !== -1 ? args[i + 1] : null; };
  const inputFile = arg('--input');
  if (!inputFile) throw new Error('Thiếu --input <file.json>');
  const input = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
  if (!Array.isArray(input.tienDo)) throw new Error('File đầu vào thiếu "tienDo" (dữ liệu tab TienDoBuoiHoc)');
  const today = arg('--today') ? parseDay(arg('--today')) : new Date();
  const dry = args.includes('--dry-run');

  let state = { seen: {} };
  try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) {}
  const result = analyze(input, { today });
  const md = renderDraft(result, state.seen);
  console.log(md);
  if (dry) return;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, result.today + '.md');
  fs.writeFileSync(file, md, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'latest.json'), JSON.stringify(Object.assign({ generatedAt: new Date().toISOString(), draftFile: path.relative(ROOT, file).replace(/\\/g, '/') }, result), null, 2), 'utf8');
  result.alerts.forEach(a => { if (!state.seen[a.key]) state.seen[a.key] = result.today; });
  // Dọn mục cũ hơn 60 ngày
  const cutoff = new Date(today); cutoff.setDate(cutoff.getDate() - 60);
  Object.keys(state.seen).forEach(k => { const d = parseDay(state.seen[k]); if (d && d < cutoff) delete state.seen[k]; });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8');
  console.log(`\n(Đã lưu: ${path.relative(ROOT, file).replace(/\\/g, '/')})`);
}

if (require.main === module) {
  try { main(); } catch (err) { console.error('LỖI CẢNH BÁO: ' + (err && err.message ? err.message : err)); process.exit(1); }
}

module.exports = { analyze, renderDraft, toObjects, RULES };

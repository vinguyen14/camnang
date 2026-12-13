/**
 * GĐ 3 · BÁO CÁO TUẦN KHO HỌC LIỆU E-LEARNING - 10/12/2026
 *
 * - Đọc kho E-Learning qua Web App chỉ đọc của Master Data Hub (link mặc định trong system-config.js, không cần token).
 * - Ghép link mới nhất từ Cổng học tập bằng CHÍNH elearning-sync.js (chạy trong môi trường giả lập trình duyệt),
 *   tính độ phủ bằng library-metrics.js -> số liệu khớp thẻ "Sức khỏe kho học liệu" trên Bảng điều khiển.
 * - So sánh với bản chụp tuần trước (agents/library/state.json): bài vừa bổ sung video/quiz, bài mới còn thiếu, bài bị mất link.
 * - Ghi agents/library/YYYY-MM-DD.md + latest.json. Chỉ ĐỌC, không ghi gì lên Google Sheet.
 *
 * Chạy: node scripts/library_report.js [--dry-run] [--input dump.json] [--no-portal] [--today 2026-12-14]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const M = require('../library-metrics.js');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'agents', 'library');
const STATE_FILE = path.join(OUT_DIR, 'state.json');
const KEEP_SNAPSHOTS = 8;
const MIN_GAP_DAYS = 6; // so với bản chụp cách ít nhất 6 ngày (tuần trước)

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const dayDiff = (a, b) => Math.round((b - a) / 86400000);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

function hubUrl() {
  const src = fs.readFileSync(path.join(ROOT, 'system-config.js'), 'utf8');
  const m = src.match(/DEFAULT_HUB_API_URL\s*=\s*'([^']+)'/);
  if (!m) throw new Error('Không tìm thấy DEFAULT_HUB_API_URL trong system-config.js');
  return m[1];
}

async function fetchJson(url, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (e) {
    throw new Error(e && e.name === 'AbortError' ? `Không phản hồi sau ${ms / 1000} giây` : (e && e.message) || 'Lỗi kết nối');
  } finally { clearTimeout(t); }
}

// Chạy elearning-sync.js trong môi trường giả lập để dùng đúng thuật toán ghép Cổng học tập của Hub / Dashboard
async function applyPortal(data, fetchImpl) {
  const store = {};
  const win = {};
  const sandbox = {
    window: win, console,
    // Giao diện của elearning-sync.js (chèn CSS, banner) không dùng ở đây -> DOM giả tối thiểu
    document: { readyState: 'complete', addEventListener() {}, getElementById() { return null; }, querySelector() { return null; },
      createElement() { return { style: {}, setAttribute() {}, appendChild() {} }; }, head: { appendChild() {} }, body: { appendChild() {} } },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    fetch: (url, opts) => { const o = Object.assign({}, opts); delete o.cache; return (fetchImpl || fetch)(url, o); },
    AbortController, setTimeout, clearTimeout, URL, URLSearchParams
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'elearning-sync.js'), 'utf8'), sandbox, { filename: 'elearning-sync.js' });
  if (!win.KhPortalSync) throw new Error('elearning-sync.js không khởi tạo được');
  const report = await win.KhPortalSync.applyToDataset(data);
  return report ? { changed: report.changed.length, outCourse: report.outCourse, outList: report.outList || [], portalGeneratedAt: report.portalGeneratedAt || '' } : null;
}

// Bản chụp gọn để so sánh tuần: mỗi bài -> 'vq' (có video / quiz)
function snapshotOf(summary, lessons, today) {
  const map = {}, seen = {};
  lessons.forEach(l => {
    let k = norm(l.course) + '|' + norm(l.title);
    seen[k] = (seen[k] || 0) + 1;
    if (seen[k] > 1) k += '#' + seen[k];
    map[k] = { c: l.course, t: l.title, f: (l.video ? 'v' : '') + (l.quiz ? 'q' : '') };
  });
  return { date: isoDay(today), readiness: summary.readiness, videoPct: summary.videoPct, quizPct: summary.quizPct, total: summary.total, missVideo: summary.missVideo, missQuiz: summary.missQuiz, lessons: map };
}

function diffSnapshots(prev, cur) {
  const d = { filledVideo: [], filledQuiz: [], lostVideo: [], lostQuiz: [], added: [], removed: [] };
  if (!prev) return null;
  Object.keys(cur.lessons).forEach(k => {
    const a = prev.lessons[k], b = cur.lessons[k];
    const item = { course: b.c, title: b.t };
    if (!a) { d.added.push(Object.assign({ video: b.f.includes('v'), quiz: b.f.includes('q') }, item)); return; }
    if (!a.f.includes('v') && b.f.includes('v')) d.filledVideo.push(item);
    if (!a.f.includes('q') && b.f.includes('q')) d.filledQuiz.push(item);
    if (a.f.includes('v') && !b.f.includes('v')) d.lostVideo.push(item);
    if (a.f.includes('q') && !b.f.includes('q')) d.lostQuiz.push(item);
  });
  Object.keys(prev.lessons).forEach(k => { if (!cur.lessons[k]) d.removed.push({ course: prev.lessons[k].c, title: prev.lessons[k].t }); });
  return d;
}

// Bản chụp để so sánh: mới nhất trong các bản cách hôm nay >= MIN_GAP_DAYS; chưa có thì lấy bản cũ nhất trước hôm nay
function pickBaseline(state, today) {
  const snaps = (state && state.snapshots) || [];
  const older = snaps.filter(s => { const d = parseIso(s.date); return d && dayDiff(d, today) >= MIN_GAP_DAYS; });
  if (older.length) return older[older.length - 1];
  const before = snaps.filter(s => { const d = parseIso(s.date); return d && dayDiff(d, today) > 0; });
  return before.length ? before[0] : null;
}

function buildReport(data, portal, state, today) {
  const summary = M.summarize(data, { gapLimit: 0 });
  const lessons = M.lessonList(data);
  const snap = snapshotOf(summary, lessons, today);
  const base = pickBaseline(state, today);
  const diff = diffSnapshots(base, snap);
  const missing = {};
  lessons.forEach(l => {
    if (l.video && l.quiz) return;
    (missing[l.course] = missing[l.course] || []).push({ title: l.title, video: l.video, quiz: l.quiz });
  });
  return { today: isoDay(today), summary, portal, base: base ? { date: base.date, readiness: base.readiness, videoPct: base.videoPct, quizPct: base.quizPct, total: base.total } : null, diff, missing, snap };
}

const sign = (n) => (n > 0 ? '+' + n : String(n));
function renderReport(r, opts) {
  opts = opts || {};
  const maxTitles = opts.maxTitles || 6;
  const s = r.summary;
  const [y, m, d] = r.today.split('-');
  const L = [`# Báo cáo tuần kho học liệu E-Learning — ${d}/${m}/${y}`, ''];
  const delta = (k, unit) => (r.base ? ` (${sign(s[k] - r.base[k])}${unit || ''} so với ${r.base.date.split('-').reverse().slice(0, 2).join('/')})` : '');
  L.push('## Tổng quan');
  L.push(`- **Mức sẵn sàng: ${s.readiness}/100**${delta('readiness')}`);
  L.push(`- Bài có video: ${s.videoPct}%${delta('videoPct', ' điểm %')} · thiếu ${s.missVideo} bài`);
  L.push(`- Bài có quiz: ${s.quizPct}%${delta('quizPct', ' điểm %')} · thiếu ${s.missQuiz} bài`);
  L.push(`- ${s.total} bài trong ${s.courses} khóa${r.base ? ` (${sign(s.total - r.base.total)} bài)` : ''} · ${s.mcq} đề · ${s.cases} tình huống · ${s.exercises} bài tập`);
  L.push(`- Theo ngành: ${s.domains.map(x => `${x.label} ${x.readiness}`).join(' · ')}`);
  if (r.portal) L.push(`- Cổng học tập: ${r.portal.changed} bài được cập nhật từ Cổng (tên / link / mô tả mới hơn Sheet khóa học) · ${r.portal.outCourse} tính năng chưa vào khóa nào`);
  else L.push('- Cổng học tập: không tải được lần này (số liệu chỉ theo Sheet khóa học).');
  L.push('');

  L.push('## So với tuần trước');
  if (!r.diff) L.push('Chưa có bản chụp tuần trước — phần này có từ tuần sau.');
  else {
    const df = r.diff;
    const list = (arr) => arr.slice(0, maxTitles).map(x => `${x.course} · ${x.title}`).join('; ') + (arr.length > maxTitles ? `; … (+${arr.length - maxTitles})` : '');
    const rows = [
      ['✅ Vừa bổ sung video', df.filledVideo], ['✅ Vừa bổ sung quiz', df.filledQuiz],
      ['🆕 Bài mới', df.added], ['⚠️ Mất link video', df.lostVideo], ['⚠️ Mất link quiz', df.lostQuiz], ['🗑️ Bài bị gỡ', df.removed]
    ].filter(x => x[1].length);
    if (!rows.length) L.push('Không có thay đổi nào về video / quiz.');
    rows.forEach(([label, arr]) => L.push(`- ${label} (${arr.length}): ${list(arr)}`));
    const newMissing = df.added.filter(x => !x.video || !x.quiz).length;
    if (newMissing) L.push(`- Trong ${df.added.length} bài mới có ${newMissing} bài còn thiếu video hoặc quiz.`);
  }
  L.push('');

  L.push(`## Khóa còn thiếu học liệu (${s.gaps.length} khóa)`);
  if (!s.gaps.length) L.push('🎉 Tất cả khóa đã đủ video và quiz.');
  s.gaps.forEach(g => {
    const items = r.missing[g.course] || [];
    const titles = items.slice(0, maxTitles).map(x => `${x.title} (${!x.video && !x.quiz ? 'video + quiz' : !x.video ? 'video' : 'quiz'})`).join('; ');
    L.push(`- **${g.course}** — ${g.missVideo} thiếu video, ${g.missQuiz} thiếu quiz / ${g.total} bài: ${titles}${items.length > maxTitles ? `; … (+${items.length - maxTitles})` : ''}`);
  });
  L.push('');

  if (r.portal && r.portal.outList.length) {
    L.push(`## Tính năng mới trên Cổng chưa vào khóa (${r.portal.outList.length})`);
    const byCourse = {};
    r.portal.outList.forEach(o => { (byCourse[o.course || 'Khác'] = byCourse[o.course || 'Khác'] || []).push(o.title); });
    Object.keys(byCourse).forEach(c => L.push(`- ${c}: ${byCourse[c].slice(0, maxTitles).join('; ')}${byCourse[c].length > maxTitles ? `; … (+${byCourse[c].length - maxTitles})` : ''}`));
    L.push('');
  }
  L.push('_Công thức: Sẵn sàng = 50% × % bài có video + 50% × % bài có quiz (bài trong khóa học) — giống Master Data Hub và thẻ trên Bảng điều khiển._');
  return L.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i !== -1 ? args[i + 1] : null; };
  const dry = args.includes('--dry-run');
  const today = arg('--today') ? parseIso(arg('--today')) : new Date();
  today.setHours(0, 0, 0, 0);

  const data = arg('--input') ? JSON.parse(fs.readFileSync(arg('--input'), 'utf8')) : await fetchJson(hubUrl(), 90000);
  if (!data || data.status !== 'success' || !M.lessonsSheetName(data)) throw new Error((data && data.message) || 'Kho E-Learning không trả dữ liệu hợp lệ');

  let portal = null;
  if (!args.includes('--no-portal')) {
    try { portal = await applyPortal(data); } catch (e) { console.error('(Cổng học tập lỗi, bỏ qua: ' + e.message + ')'); }
  }

  let state = { snapshots: [] };
  try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) {}
  const r = buildReport(data, portal, state, today);
  const md = renderReport(r);
  console.log(md);
  if (dry) return;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, r.today + '.md');
  fs.writeFileSync(file, md, 'utf8');
  const latest = Object.assign({ generatedAt: new Date().toISOString(), reportFile: path.relative(ROOT, file).replace(/\\/g, '/') }, r);
  delete latest.snap;
  fs.writeFileSync(path.join(OUT_DIR, 'latest.json'), JSON.stringify(latest, null, 2), 'utf8');
  state.snapshots = (state.snapshots || []).filter(x => x.date !== r.snap.date).concat([r.snap])
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-KEEP_SNAPSHOTS);
  fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8');
  console.log(`\n(Đã lưu: ${path.relative(ROOT, file).replace(/\\/g, '/')})`);
}

if (require.main === module) {
  main().catch(err => { console.error('LỖI BÁO CÁO KHO: ' + (err && err.message ? err.message : err)); process.exit(1); });
}

module.exports = { buildReport, renderReport, snapshotOf, diffSnapshots, pickBaseline, applyPortal };

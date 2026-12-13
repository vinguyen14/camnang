/**
 * RADAR TỰ QUÉT CỔNG HỌC TẬP (GĐ 1 - 09/12/2026)
 *
 * Đọc 2 nguồn CÔNG KHAI của Cổng học tập (không cần token, không ghi gì lên Google Sheet):
 *   - Sheet Cổng học tập (CSV): danh sách bài, link HDSD / video / quiz / infographic / mô tả.
 *   - updates-meta.json: nhật ký bài MỚI / CẬP NHẬT kèm ngày commit và tóm tắt thay đổi.
 * So với lần quét trước (agents/radar/state.json) rồi viết bản tóm tắt:
 *   agents/radar/digests/YYYY-MM-DD.md  (đọc được ngay)
 *   agents/radar/latest.json            (cho agent / trang Radar dùng lại)
 *
 * Chạy: node scripts/radar_scan.js            -> quét, ghi tóm tắt, in ra màn hình
 *       node scripts/radar_scan.js --dry-run  -> chỉ in, không ghi file trạng thái
 *       node scripts/radar_scan.js --days 14  -> lần quét đầu: lấy bài có ngày commit trong 14 ngày gần nhất (mặc định 7)
 * Lỗi mạng / Cổng đổi cấu trúc -> thoát mã 1 và GIỮ NGUYÊN trạng thái cũ.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const PORTAL_CSV = 'https://docs.google.com/spreadsheets/d/1qofU1zM9WJ9fDrxxrmziBUHiMQ0K9BQxh5fKthGrKYI/export?format=csv&gid=0';
const PORTAL_META = 'https://kiotvietlnd.github.io/elearning/tinh-nang-moi/updates-meta.json';
const PORTAL_HOME = 'https://kiotvietlnd.github.io/elearning/';

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'agents', 'radar');
const STATE_FILE = path.join(OUT_DIR, 'state.json');
const LATEST_FILE = path.join(OUT_DIR, 'latest.json');
const DIGEST_DIR = path.join(OUT_DIR, 'digests');

// Trường được theo dõi thay đổi (giống elearning-sync.js)
const FIELDS = [
  ['Nội dung', 'tên bài'], ['YouTube', 'video'], ['Github', 'quiz'],
  ['Infographic', 'infographic'], ['HDSD', 'HDSD'], ['Mô tả', 'mô tả']
];

// ---------- Tiện ích (cùng quy tắc so khớp với elearning-sync.js) ----------
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
const courseKey = s => norm(s).replace(/\s+/g, '');
const urlKey = u => String(u || '').trim().toLowerCase().replace(/\/+$/, '');
const quizPath = u => { const m = String(u || '').trim().match(/\/elearning\/(.+?)\/?$/i); return m ? m[1].toLowerCase() : ''; };
const ytId = u => { const m = String(u || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/i); return m ? m[1] : ''; };
const same = (field, a, b) => {
  if (field === 'YouTube') return (ytId(a) || urlKey(a)) === (ytId(b) || urlKey(b));
  if (field === 'Nội dung' || field === 'Mô tả') return String(a || '').trim() === String(b || '').trim();
  return urlKey(a) === urlKey(b);
};
const itemKey = it => quizPath(it['Github']) || ('t:' + courseKey(it['Khóa học']) + '|' + norm(it['Nội dung']));
const pad = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseVnDate = s => { const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
const short = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function fetchText(url, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' khi tải ' + url);
    return await res.text();
  } finally { clearTimeout(t); }
}

async function loadPortal() {
  const [csv, metaText] = await Promise.all([fetchText(PORTAL_CSV, 30000), fetchText(PORTAL_META, 20000).catch(() => '')]);
  const rows = parseCsv(csv);
  if (!rows.length) throw new Error('Sheet Cổng học tập trống');
  const head = rows[0].map(h => h.trim());
  if (head.indexOf('Nội dung') === -1 || head.indexOf('Khóa học') === -1) throw new Error('Sheet Cổng học tập đổi cấu trúc cột');
  const items = {};
  rows.slice(1).forEach(r => {
    const o = {};
    head.forEach((h, i) => { if (h && !/^Cột \d+$/.test(h)) o[h] = String(r[i] || '').trim(); });
    if (!o['Nội dung']) return;
    const k = itemKey(o);
    if (!items[k]) items[k] = o;
  });
  let meta = {};
  let generatedAt = '';
  try { const m = metaText ? JSON.parse(metaText) : null; if (m) { meta = m.items || {}; generatedAt = m.generatedAt || ''; } } catch (e) {}
  return { items, meta, generatedAt };
}

// ---------- So sánh 2 lần quét ----------
function diff(prev, cur, opts) {
  const out = { added: [], removed: [], changed: [], metaNew: [], baseline: !prev };
  const metaOf = (it) => cur.meta[quizPath(it['Github'])] || null;

  if (!prev) {
    // Lần đầu: chưa có mốc so sánh -> lấy bài có ngày commit trong N ngày gần nhất
    const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - opts.days);
    Object.entries(cur.meta).forEach(([qp, m]) => {
      const d = parseVnDate(m.commitDate);
      if (d && d >= since) out.metaNew.push(Object.assign({ path: qp }, m, { item: Object.values(cur.items).find(i => quizPath(i['Github']) === qp) || null }));
    });
  } else {
    Object.entries(cur.items).forEach(([k, it]) => {
      const old = prev.items[k];
      if (!old) { out.added.push({ item: it, meta: metaOf(it) }); return; }
      const changes = [];
      FIELDS.forEach(([f, label]) => {
        if (!same(f, old[f], it[f])) changes.push({ field: f, label, from: old[f] || '', to: it[f] || '' });
      });
      if (changes.length) out.changed.push({ item: it, changes, meta: metaOf(it) });
    });
    Object.entries(prev.items).forEach(([k, it]) => { if (!cur.items[k]) out.removed.push({ item: it }); });
    // Nhật ký Cổng có mục mới hoặc ngày commit đổi
    Object.entries(cur.meta).forEach(([qp, m]) => {
      const o = (prev.meta || {})[qp];
      if (!o || o.commitDate !== m.commitDate || o.summary !== m.summary) {
        const it = Object.values(cur.items).find(i => quizPath(i['Github']) === qp) || null;
        // Bài đã nằm trong "added"/"changed" thì không nhắc lại
        if (it && (out.added.some(a => a.item === it) || out.changed.some(c => c.item === it))) return;
        out.metaNew.push(Object.assign({ path: qp }, m, { item: it }));
      }
    });
  }
  out.metaNew.sort((a, b) => (parseVnDate(b.commitDate) || 0) - (parseVnDate(a.commitDate) || 0));
  return out;
}

// ---------- Bản tóm tắt ----------
function linkOf(it, qp) {
  if (it && it['Github']) return it['Github'];
  if (qp) return PORTAL_HOME + qp;
  return it && it['HDSD'] ? it['HDSD'] : PORTAL_HOME;
}

function renderDigest(d, cur, now) {
  const L = [];
  const total = Object.keys(cur.items).length;
  const count = d.added.length + d.changed.length + d.removed.length + d.metaNew.length;
  L.push(`# Radar Cổng học tập — ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`);
  L.push('');
  L.push(`Quét lúc ${pad(now.getHours())}:${pad(now.getMinutes())} · Cổng có ${total} bài · Nhật ký Cổng cập nhật: ${cur.generatedAt || 'không rõ'}`);
  L.push('');
  if (d.baseline) L.push(`> Lần quét đầu tiên: đã lưu mốc so sánh. Dưới đây là các bài có ngày cập nhật trong ${d.days} ngày gần nhất.`);
  else if (!count) L.push('> Không có gì mới so với lần quét trước.');
  L.push('');

  const head = (it) => it ? `**${short(it['Nội dung'], 90)}** · ${it['Khóa học'] || ''}` : '';
  if (d.added.length) {
    L.push(`## 🆕 Bài mới trên Cổng (${d.added.length})`);
    d.added.forEach(a => {
      L.push(`- ${head(a.item)} — [mở bài](${linkOf(a.item)})`);
      const sum = (a.meta && a.meta.summary) || a.item['Mô tả'];
      if (sum) L.push(`  - ${short(sum, 240)}`);
    });
    L.push('');
  }
  if (d.metaNew.length) {
    L.push(`## 📝 ${d.baseline ? 'Cập nhật gần đây' : 'Cập nhật nội dung mới ghi nhận'} (${d.metaNew.length})`);
    d.metaNew.forEach(m => {
      const title = m.item ? head(m.item) : `**${m.path}**`;
      L.push(`- ${title} · ${m.typeLabel || m.type || ''} · ${m.commitDate || ''} — [mở bài](${linkOf(m.item, m.path)})`);
      if (m.summary) L.push(`  - ${short(m.summary, 240)}`);
    });
    L.push('');
  }
  if (d.changed.length) {
    L.push(`## 🔁 Bài đổi học liệu (${d.changed.length})`);
    d.changed.forEach(c => {
      L.push(`- ${head(c.item)} — đổi ${c.changes.map(x => x.label).join(', ')} — [mở bài](${linkOf(c.item)})`);
      c.changes.forEach(x => {
        if (x.field === 'Nội dung' || x.field === 'Mô tả') L.push(`  - ${x.label}: "${short(x.from, 80)}" → "${short(x.to, 80)}"`);
        else L.push(`  - ${x.label}: ${x.from ? 'đổi link' : 'mới thêm'} → ${x.to || '(đã gỡ)'}`);
      });
    });
    L.push('');
  }
  if (d.removed.length) {
    L.push(`## 🗑️ Bài không còn trên Cổng (${d.removed.length})`);
    d.removed.forEach(r => L.push(`- ${head(r.item)}`));
    L.push('');
  }
  return L.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry-run');
  const di = args.indexOf('--days');
  const days = di !== -1 ? Math.max(1, parseInt(args[di + 1], 10) || 7) : 7;

  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) {}

  const cur = await loadPortal();
  const d = diff(prev, cur, { days });
  d.days = days;
  const now = new Date();
  const md = renderDigest(d, cur, now);
  console.log(md);

  if (dry) return;
  fs.mkdirSync(DIGEST_DIR, { recursive: true });
  const digestFile = path.join(DIGEST_DIR, isoDay(now) + '.md');
  fs.writeFileSync(digestFile, md, 'utf8');
  const latest = {
    scannedAt: now.toISOString(), portalGeneratedAt: cur.generatedAt, baseline: d.baseline, totalItems: Object.keys(cur.items).length,
    counts: { added: d.added.length, changed: d.changed.length, removed: d.removed.length, metaNew: d.metaNew.length },
    added: d.added.map(a => ({ course: a.item['Khóa học'], title: a.item['Nội dung'], link: linkOf(a.item), summary: (a.meta && a.meta.summary) || a.item['Mô tả'] || '' })),
    updates: d.metaNew.map(m => ({ course: m.item ? m.item['Khóa học'] : '', title: m.item ? m.item['Nội dung'] : m.path, type: m.typeLabel || m.type, date: m.commitDate, link: linkOf(m.item, m.path), summary: m.summary || '' })),
    changed: d.changed.map(c => ({ course: c.item['Khóa học'], title: c.item['Nội dung'], link: linkOf(c.item), fields: c.changes.map(x => x.label) })),
    removed: d.removed.map(r => ({ course: r.item['Khóa học'], title: r.item['Nội dung'] })),
    digestFile: path.relative(ROOT, digestFile).replace(/\\/g, '/')
  };
  fs.writeFileSync(LATEST_FILE, JSON.stringify(latest, null, 2), 'utf8');
  // Ghi trạng thái SAU CÙNG: lỗi ở trên thì lần sau vẫn so với mốc cũ
  fs.writeFileSync(STATE_FILE, JSON.stringify({ savedAt: now.toISOString(), generatedAt: cur.generatedAt, items: cur.items, meta: cur.meta }), 'utf8');
  console.log(`\n(Đã lưu: ${latest.digestFile})`);
}

if (require.main === module) {
  main().catch(err => { console.error('LỖI RADAR: ' + (err && err.message ? err.message : err)); process.exit(1); });
}

module.exports = { parseCsv, diff, renderDigest, itemKey, quizPath };

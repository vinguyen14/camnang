/*
 * YEAR DECK — bộ slide tổng kết năm, trình chiếu có chuyển động (giao diện Frost Lab).
 *
 * File này KHÔNG chứa số liệu. Slide vẽ từ một "gói số liệu năm" (JSON, kind = trainer-os-year-pack):
 *   - gói đầy đủ do report/_tools/build_year_pack.py dựng từ file Excel gốc (nằm ngoài repo), nạp qua nút "Nạp gói";
 *   - hoặc gói tối thiểu tự tính từ MasterDB trên máy (YearDeck.packFromMaster).
 * Nội dung tự thuật (hoạt động, đã làm, học hỏi, cải thiện, kế hoạch) sửa được ngay trên slide (phím E),
 * lưu ở localStorage của máy này.
 *
 * Bảo mật: mọi chữ đưa vào slide bằng textContent (không innerHTML từ dữ liệu); gói có email / mã nhân viên bị từ chối.
 * Phím: ← → / Space / PageUp PageDown / Home End · F toàn màn hình · E sửa chữ · P in PDF.
 */
(function (root, factory) {
  const api = factory();
  api.SOURCE = String(factory); // mã nguồn để "Xuất HTML" đóng gói bộ slide thành 1 file chạy độc lập
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.YearDeck = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const KIND = 'trainer-os-year-pack';
  const STORE = year => 'kv_year_pack_' + year;
  const W = 1600, H = 900;
  const PII_RE = /[\w.+-]+@[\w-]+\.[\w.]+|\b(?:HN|SG|DN|CT|BT|HP|NT|QN|HCM|LĐ|NĐ|LD|ND)\d{5}\b/;
  const GROUP_LABEL = { SPCB: 'Sản phẩm Cơ bản', TAX: 'HĐĐT – Kế toán', KV1: 'Sản phẩm KV1', FNB: 'KiotViet FNB', SALON: 'KiotViet Salon', HOTEL: 'KiotViet Hotel' };

  // ------------------------------------------------------------------ tiện ích số
  function fmt(x, dec) {
    if (x === null || x === undefined || x === '' || isNaN(Number(x))) return '–';
    const n = Number(x), d = dec || 0;
    const k = Math.pow(10, d), [i, f] = (Math.round(Math.abs(n) * k + 1e-7) / k).toFixed(d).split('.');
    return (n < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : '');
  }
  const pct = (a, b, d) => (b ? fmt(100 * a / b, d === undefined ? 1 : d) + '%' : '–');

  // ------------------------------------------------------------------ kiểm tra gói
  function findPersonalData(obj) {
    const s = typeof obj === 'string' ? obj : JSON.stringify(obj || {}, (k, v) => (k === 'shots' ? undefined : v));
    const m = s.match(PII_RE);
    return m ? m[0] : null;
  }
  function validatePack(p) {
    const errors = [];
    if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, errors: ['Không phải gói số liệu (JSON object).'] };
    if (p.kind !== KIND) errors.push('Sai loại file: cần kind = "' + KIND + '".');
    if (!Number.isInteger(p.year) || p.year < 2000 || p.year > 2100) errors.push('Thiếu năm báo cáo hợp lệ.');
    if (!p.kpi || typeof p.kpi !== 'object') errors.push('Thiếu phần kpi.');
    if (p.monthly && (!Array.isArray(p.monthly) || p.monthly.some(m => !m || !(m.m >= 1 && m.m <= 12)))) errors.push('Phần monthly không hợp lệ.');
    const pii = findPersonalData(p);
    if (pii) errors.push('Gói có dữ liệu cá nhân (email / mã nhân viên) — đã chặn.');
    return { ok: errors.length === 0, errors };
  }

  // ------------------------------------------------------------------ gói tối thiểu từ MasterDB
  const DEFAULT_NARRATIVE = {
    timeline: [
      { when: 'T1', title: 'Mốc đầu năm', text: 'Nhấn E để viết hoạt động nổi bật.' },
      { when: 'T6', title: 'Mốc giữa năm', text: 'Nhấn E để viết hoạt động nổi bật.' },
      { when: 'T12', title: 'Mốc cuối năm', text: 'Nhấn E để viết hoạt động nổi bật.' }],
    achievements: [
      { tag: 'Giảng dạy', title: 'Việc đã làm được', points: ['Nhấn E để viết.'] },
      { tag: 'Công cụ', title: 'Công cụ đã xây', points: ['Nhấn E để viết.'] }],
    learning: { motto: 'Điều quan trọng nhất tôi học được trong năm.', stages: [{ title: 'Bước 1', text: 'Nhấn E để viết.' }], outcomes: ['Kết quả cho công việc'] },
    improvements: [{ title: 'Điều cần cải thiện', text: 'Nhấn E để viết.' }],
    plan: [{ when: 'Q1', title: 'Kế hoạch', text: 'Nhấn E để viết.' }],
    thanks: 'Cảm ơn anh/chị đã lắng nghe'
  };
  function monthOf(item) {
    const m = Number(item.month);
    if (m >= 1 && m <= 12) return m;
    const s = String(item.startDate || item.finishDate || '');
    let r = s.match(/^(20\d{2})-(\d{1,2})-/); if (r) return Number(r[2]);
    r = s.match(/^\d{1,2}\/(\d{1,2})\/(20\d{2})/); if (r) return Number(r[1]);
    return 0;
  }
  function yearOf(item) {
    const s = String(item.startDate || item.finishDate || '');
    const m = s.match(/(20\d{2})/);
    return m ? Number(m[1]) : null;
  }
  function packFromMaster(items, year) {
    const all = Array.isArray(items) ? items : [];
    let L = all.filter(i => yearOf(i) === year);
    if (!L.length) L = all.filter(i => yearOf(i) === null);
    return buildPack(L, year);
  }
  // Tính gói từ danh sách lớp đã lọc sẵn (không lọc thêm theo năm)
  function buildPack(L, year) {
    const num = v => Math.max(0, Number(v) || 0);
    const sum = (A, k) => A.reduce((s, i) => s + num(i[k]), 0);
    const monthly = [];
    for (let m = 1; m <= 12; m++) {
      const M = L.filter(i => monthOf(i) === m);
      monthly.push({ m, vi: sum(M, 'totalTrainees'), el: 0, classes: M.length });
    }
    const gmap = {};
    L.forEach(i => {
      const k = String(i.groupName || 'KHÁC').toUpperCase();
      const g = gmap[k] || (gmap[k] = { key: k, label: GROUP_LABEL[k] || k, classes: 0, trainees: 0, passed: 0 });
      g.classes++; g.trainees += num(i.totalTrainees); g.passed += num(i.passedTrainees);
    });
    const withCsat = L.filter(i => Number(i.csat) > 0);
    const wsum = withCsat.reduce((s, i) => s + Number(i.csat) * Math.max(1, num(i.totalTrainees)), 0);
    const wcnt = withCsat.reduce((s, i) => s + Math.max(1, num(i.totalTrainees)), 0);
    return {
      kind: KIND, version: 1, year, source: 'masterdb',
      meta: { title: 'Tổng kết năm ' + year, eyebrow: 'Review 1:1 · Năm ' + year, subtitle: 'Trainer L&D', period: 'Số liệu từ MasterDB trên máy này' },
      kpi: { allClasses: L.length, allTrainees: sum(L, 'totalTrainees'), allPassed: sum(L, 'passedTrainees'), csatAll: wcnt ? Math.round(wsum / wcnt * 100) / 100 : null },
      monthly, groups: Object.values(gmap).sort((a, b) => b.trainees - a.trainees),
      narrative: JSON.parse(JSON.stringify(DEFAULT_NARRATIVE))
    };
  }

  // ------------------------------------------------------------------ theo ngành (cùng cấu trúc với build_year_pack.py)
  const INDUSTRY_DEF = [
    { key: 'SPCB', label: 'SPCB · Đào tạo sản phẩm cơ bản', sub: 'Sales và Tái ký mới', groups: ['SPCB'], series: ['SPCB'] },
    { key: 'KV1', label: 'KiotViet Retail · Sản phẩm nâng cao', sub: 'Khóa KV1 - Retail 01', groups: ['KV1'], series: ['Retail'] },
    { key: 'FNB', label: 'KiotViet FNB', sub: 'Khóa FNB 01', groups: ['FNB'], series: ['FNB'] },
    { key: 'SALON', label: 'KiotViet Salon', sub: 'Khóa Salon 01', groups: ['SALON'], series: ['Salon'] },
    { key: 'HOTEL', label: 'KiotViet Hotel', sub: 'Khóa Hotel 01', groups: ['HOTEL'], series: ['Hotel'] },
    { key: 'TAX', label: 'Hóa đơn điện tử – Kế toán', sub: 'Khóa Kế toán 01', groups: ['TAX'], series: ['HĐĐT'] }];
  // Màu khóa học — chỉ dải xanh / bạc / đen (hợp mệnh Thủy)
  const COURSE_COLOR = { SPCB: '#0877B7', KV1: '#45B4EE', FNB: '#F2B48A', SALON: '#B6A4E0', HOTEL: '#8FCFAA', TAX: '#526377' };
  const SERIES_COLOR = ['#0877B7', '#82CFF7'];
  const scoreOf = i => { const m = String(i.highlights || '').match(/Điểm TB (\d+(?:[.,]\d+)?)%/); return m ? Number(m[1].replace(',', '.')) : null; };
  const retakeOf = i => { const m = String(i.highlights || '').match(/(\d+) HV đạt ở lần thi lại/); return m ? Number(m[1]) : 0; };
  // số HV Tái ký trong lớp SPCB, đọc từ dòng "Tuyến: Sales 11 HV, Tái ký 2 HV" của báo cáo đóng khóa
  const tkOf = i => { const m = String(i.highlights || '').match(/Tái ký (\d+) HV/); return m ? Number(m[1]) : 0; };
  function industriesFrom(L, months) {
    const num = v => Math.max(0, Number(v) || 0);
    const ms = months && months.length ? months : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const defs = INDUSTRY_DEF.slice();
    L.forEach(i => {
      const g = String(i.groupName || 'KHÁC').toUpperCase();
      if (!defs.some(d => d.groups.includes(g))) defs.push({ key: g, label: GROUP_LABEL[g] || g, sub: '', groups: [g], series: [GROUP_LABEL[g] || g] });
    });
    return defs.map(d => {
      const M = L.filter(i => d.groups.includes(String(i.groupName || 'KHÁC').toUpperCase()));
      if (!M.length) return null;
      return { key: d.key, label: d.label, sub: d.sub, groups: d.groups, series: d.series, months: ms.map(m => ({ m, cls: M.filter(i => monthOf(i) === m).map(i => {
        const r = { id: String(i.courseId || '–').slice(0, 40), hv: num(i.totalTrainees), passed: num(i.passedTrainees), s: d.groups.indexOf(String(i.groupName || 'KHÁC').toUpperCase()), score: scoreOf(i), retake: retakeOf(i) };
        if (Number(i.csat) > 0) r.csat = Number(i.csat);
        const tk = d.key === 'SPCB' ? Math.min(tkOf(i), r.hv) : 0;
        if (tk) { r.tk = tk; r.segs = [r.hv - tk, tk]; }
        return r;
      }) })) };
    }).filter(Boolean).map(ind => {
      if (ind.months.some(mo => mo.cls.some(r => r.segs))) ind.segs = ['Sales', 'Tái ký'];
      return ind;
    });
  }
  // Gộp số liệu các lớp: điểm TB theo số HV, hài lòng theo số phản hồi (không có thì theo số HV)
  function aggClasses(rows) {
    const hv = rows.reduce((s, r) => s + r.hv, 0), sc = rows.filter(r => r.score != null), cs = rows.filter(r => r.csat);
    const w = r => r.n || r.hv || 1;
    const sw = sc.reduce((s, r) => s + r.hv, 0), cw = cs.reduce((s, r) => s + w(r), 0);
    return { classes: rows.length, hv, passed: rows.reduce((s, r) => s + r.passed, 0), retake: rows.reduce((s, r) => s + (r.retake || 0), 0),
      tk: rows.reduce((s, r) => s + (r.tk || 0), 0), n: cs.reduce((s, r) => s + (r.n || 0), 0),
      bySeries: rows.reduce((a, r) => { (r.segs || []).length ? r.segs.forEach((v, k) => { if (v) a[k] = (a[k] || 0) + v; }) : a[r.s] = (a[r.s] || 0) + r.hv; return a; }, {}),
      score: sw ? sc.reduce((s, r) => s + r.score * r.hv, 0) / sw : null, csat: cw ? cs.reduce((s, r) => s + r.csat * w(r), 0) / cw : null };
  }

  // Gói "báo cáo kỳ": tính trực tiếp từ các lớp MasterDB đã lọc theo kỳ (tháng / quý / năm) trên Dashboard.
  // Điểm sáng / tồn đọng / kế hoạch lấy từ báo cáo đóng khóa; dòng có email / mã nhân viên bị bỏ.
  function packFromItems(items, opts) {
    opts = opts || {};
    const L = Array.isArray(items) ? items : [];
    const year = opts.year || new Date().getFullYear();
    const base = buildPack(L, year);
    const months = Array.isArray(opts.months) && opts.months.length ? opts.months : null;
    if (months) base.monthly = base.monthly.filter(m => months.includes(m.m));
    const pick = k => {
      const out = [];
      L.forEach(i => String(i[k] || '').split(/\n|;|\u2022/).map(x => x.replace(/^[\s\-–•*]+/, '').trim()).forEach(x => {
        if (x.length > 3 && !findPersonalData(x) && !out.includes(x)) out.push(x.slice(0, 160));
      }));
      return out.slice(0, 6);
    };
    const label = opts.label || ('Năm ' + year);
    const today = new Date();
    base.mode = 'period';
    base.source = 'masterdb-live';
    base.meta = { title: 'Báo cáo đào tạo', eyebrow: 'Trainer OS · L&D KiotViet', subtitle: label,
      period: 'Số liệu trực tiếp từ MasterDB · cập nhật ' + String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear() };
    base.notes = { highlights: pick('highlights'), issues: pick('issues'), plans: pick('actionPlan') };
    base.industries = industriesFrom(L, base.monthly.map(m => m.m));
    base.narrative = { thanks: 'Cảm ơn anh/chị đã lắng nghe' };
    return base;
  }

  // ------------------------------------------------------------------ lưu / đọc phần chữ đã sửa
  function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
  function setPath(o, path, v) {
    const ks = path.split('.'); let a = o;
    for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null) a[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[ks[i]]; }
    a[ks[ks.length - 1]] = v;
  }
  const EDITABLE = /^(meta|narrative)\./;

  // ------------------------------------------------------------------ DOM nhỏ, an toàn
  function h(tag, attrs, kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.setAttribute('style', v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v);
    }
    (Array.isArray(kids) ? kids : kids === undefined ? [] : [kids]).forEach(c => {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }
  const SVGNS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, kids) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) if (k === 'text') el.textContent = attrs[k]; else el.setAttribute(k, attrs[k]);
    (kids || []).forEach(c => c && el.appendChild(c));
    return el;
  }
  let ANI = 0;
  const A = (el, i) => { el.classList.add('yd-a'); el.style.setProperty('--i', i === undefined ? ANI++ : i); return el; };
  // chữ sửa được: path trỏ vào pack
  function T(tag, cls, pack, path, extra) {
    const el = h(tag, Object.assign({ class: cls }, extra || {}), String(getPath(pack, path) == null ? '' : getPath(pack, path)));
    if (EDITABLE.test(path)) el.setAttribute('data-path', path);
    return el;
  }
  const count = (value, dec, suffix) => h('span', { class: 'yd-count', 'data-count': value, 'data-dec': dec || 0, 'data-suffix': suffix || '' }, fmt(value, dec) + (suffix || ''));

  // ------------------------------------------------------------------ CSS
  const CSS = `
.yd-root{--ink:#0F1923;--ink2:#2E3B4B;--muted:#4F6478;--line:#D3E6F2;--bg:#F7FBFE;--ice:#E3F3FC;--clear:#A9DAF7;--accent:#0877B7;--accent2:#45B4EE;--sage:#4E8A72;--sand:#A8834A;
  position:fixed;inset:0;background:radial-gradient(1200px 700px at 15% 0%,#F4FBFF,transparent 60%),#E6F2F9;font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink);overflow:hidden;-webkit-font-smoothing:antialiased}
.yd-stage{position:absolute;left:50%;top:50%;width:${W}px;height:${H}px;transform-origin:0 0;background:var(--bg);box-shadow:0 30px 80px -40px rgba(15,25,35,.35);border-radius:6px;overflow:hidden}
.yd-stage::before{content:"";position:absolute;inset:0;background:radial-gradient(900px 520px at 100% 0%,rgba(182,227,252,.45),transparent 65%),radial-gradient(700px 480px at 0% 100%,rgba(220,241,254,.7),transparent 60%);pointer-events:none}
.yd-slide{position:absolute;inset:0;padding:84px 110px 90px;opacity:0;visibility:hidden;transform:translateX(40px);transition:opacity .55s ease,transform .7s cubic-bezier(.16,1,.3,1),visibility 0s linear .7s}
.yd-slide.is-prev{transform:translateX(-40px)}
.yd-slide.is-active{opacity:1;visibility:visible;transform:none;transition:opacity .55s ease .1s,transform .7s cubic-bezier(.16,1,.3,1) .1s,visibility 0s}
.yd-a{opacity:0;transform:translateY(22px);transition:opacity .6s ease,transform .8s cubic-bezier(.16,1,.3,1)}
.is-active .yd-a{opacity:1;transform:none;transition-delay:calc(var(--i,0) * 90ms + 250ms)}
.yd-eyebrow{font-size:17px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);display:flex;gap:14px;align-items:center}
.yd-eyebrow i{font-style:normal;color:var(--muted);font-weight:500}
.yd-title{font-size:58px;line-height:1.08;font-weight:650;letter-spacing:-.025em;margin:14px 0 0;max-width:1250px}
.yd-lead{font-size:23px;line-height:1.5;color:var(--ink2);margin-top:18px;max-width:1100px}
.yd-foot{position:absolute;left:110px;right:110px;bottom:38px;display:flex;justify-content:space-between;font-size:14px;color:var(--muted);letter-spacing:.04em}
.yd-card{background:rgba(255,255,255,.66);border:1px solid rgba(255,255,255,.9);box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 14px 34px -22px rgba(8,119,183,.35);backdrop-filter:blur(10px);border-radius:18px;padding:28px 30px;transition:transform .35s cubic-bezier(.16,1,.3,1),box-shadow .35s,border-color .35s}
.yd-tag{display:inline-block;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);background:rgba(8,119,183,.08);border:1px solid rgba(8,119,183,.16);border-radius:30px;padding:4px 12px}
/* bìa: nền trắng – xanh băng, vài khối băng trong tan chảy trôi nhẹ */
.yd-cover{display:flex;flex-direction:column;justify-content:center;padding-left:150px;background:linear-gradient(155deg,#FFFFFF 0%,#F3FAFE 48%,#DFF2FC 100%)}
.yd-cover .yd-title{font-size:92px;max-width:1000px;letter-spacing:-.035em;font-weight:700;color:var(--ink);position:relative}
.yd-cover .yd-rule{width:0;height:4px;border-radius:4px;background:linear-gradient(90deg,var(--accent),var(--accent2),rgba(130,207,247,0));margin:32px 0 26px;transition:width 1.4s cubic-bezier(.16,1,.3,1) .5s}
.yd-cover.is-active .yd-rule{width:260px}
.yd-cover .yd-sub{font-size:30px;font-weight:600;color:var(--accent);position:relative}
.yd-cover .yd-period{font-size:18px;color:var(--muted);margin-top:10px;position:relative}
.yd-melt{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.yd-melt i{position:absolute;border-radius:50%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.98) 0,rgba(214,240,253,.75) 30%,rgba(140,206,245,.32) 62%,rgba(140,206,245,.08) 100%);border:1px solid rgba(255,255,255,.85);box-shadow:inset -18px -24px 50px rgba(120,195,240,.25),inset 10px 12px 30px rgba(255,255,255,.9),0 30px 60px -30px rgba(8,119,183,.35);opacity:0;transform:scale(.8);transition:opacity 1.6s ease,transform 1.8s cubic-bezier(.16,1,.3,1)}
.yd-cover.is-active .yd-melt i{opacity:1;transform:none;animation:ydFloat 9s ease-in-out infinite alternate}
.yd-melt i:nth-child(1){width:500px;height:500px;right:-70px;top:110px}
.yd-melt i:nth-child(2){width:230px;height:230px;right:380px;top:560px;animation-delay:-3s!important;transition-delay:.25s}
.yd-melt i:nth-child(3){width:130px;height:130px;right:330px;top:120px;animation-delay:-6s!important;transition-delay:.45s}
.yd-melt b{position:absolute;width:9px;height:14px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(69,180,238,.55));opacity:0}
.yd-cover.is-active .yd-melt b{animation:ydDrip 4.8s cubic-bezier(.55,0,.75,.4) infinite}
.yd-melt b:nth-of-type(1){right:300px;top:600px}
.yd-melt b:nth-of-type(2){right:520px;top:760px;animation-delay:1.6s!important}
.yd-melt b:nth-of-type(3){right:180px;top:610px;animation-delay:3.1s!important}
@keyframes ydFloat{from{transform:translateY(0)}to{transform:translateY(-22px)}}
@keyframes ydDrip{0%{opacity:0;transform:translateY(0) scale(.6)}15%{opacity:1;transform:translateY(4px) scale(1)}100%{opacity:0;transform:translateY(120px) scale(.9)}}
/* rê chuột: thẻ nhấc lên, số chạy lại, chú thích nổi */
.yd-hot{cursor:default;transition:transform .35s cubic-bezier(.16,1,.3,1),box-shadow .35s,border-color .35s,background .35s}
.yd-kpi.yd-hot:hover,.yd-card.yd-hot:hover{transform:translateY(-8px);box-shadow:0 26px 50px -26px rgba(8,119,183,.55);border-color:var(--clear)}
.yd-row.yd-hot{border-radius:14px;padding:6px 10px;margin:-6px -10px}
.yd-row.yd-hot:hover{background:rgba(220,241,254,.7)}
.yd-row.yd-hot:hover .fill{background:linear-gradient(90deg,var(--accent),var(--accent2))}
.yd-mon{cursor:default}.yd-mon .hit{fill:transparent}
.yd-mon:hover .bar{fill:var(--accent2)}
.yd-mon:hover .hit{fill:rgba(220,241,254,.55)}
.yd-ring svg{transition:transform .45s cubic-bezier(.16,1,.3,1)}.yd-ring:hover svg{transform:scale(1.06)}
.yd-tip{position:absolute;z-index:8;pointer-events:none;background:rgba(15,25,35,.92);color:#fff;font-size:15px;line-height:1.5;padding:10px 14px;border-radius:12px;white-space:pre-line;max-width:420px;opacity:0;transform:translateY(6px);transition:opacity .18s,transform .18s;box-shadow:0 14px 30px -12px rgba(15,25,35,.5)}
.yd-tip.show{opacity:1;transform:none}
/* con số */
.yd-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:56px}
.yd-kpi{padding:32px 30px;border-top:3px solid var(--accent);background:rgba(255,255,255,.66);backdrop-filter:blur(10px);border-radius:4px 4px 18px 18px;border-left:1px solid rgba(255,255,255,.9);border-right:1px solid rgba(255,255,255,.9);border-bottom:1px solid rgba(255,255,255,.9);box-shadow:0 14px 34px -24px rgba(8,119,183,.35)}
.yd-kpi b{display:block;font-size:76px;font-weight:650;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.yd-kpi b small{font-size:30px;color:var(--muted);font-weight:500;letter-spacing:0}
.yd-kpi>span{display:block;font-size:19px;color:var(--ink2);margin-top:14px;line-height:1.35}
.yd-kpi.alt{border-top-color:var(--accent2)}
.yd-strip{display:flex;gap:44px;margin-top:40px;font-size:21px;color:var(--ink2)}
.yd-strip b{color:var(--ink);font-weight:650}
/* biểu đồ */
.yd-chart{margin-top:40px}
.yd-chart svg{width:100%;height:520px;display:block;overflow:visible}
.yd-chart .bar{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(0);transition:transform .9s cubic-bezier(.16,1,.3,1)}
.is-active .yd-chart .bar{transform:scaleY(1)}
.yd-chart text{font-family:inherit}
.yd-legend{display:flex;gap:30px;font-size:18px;color:var(--ink2);margin-top:6px}
.yd-legend i{display:inline-block;width:16px;height:16px;border-radius:4px;margin-right:10px;vertical-align:-2px}
/* hàng ngang */
.yd-rows{margin-top:50px;display:flex;flex-direction:column;gap:20px}
.yd-row{display:grid;grid-template-columns:270px 1fr 110px 100px 120px 190px;align-items:center;gap:26px;font-size:21px}
.yd-row .lbl{font-weight:600}
.yd-row .track{height:22px;background:var(--ice);border-radius:12px;overflow:hidden}
.yd-row .fill{height:100%;background:var(--accent);border-radius:12px;transform-origin:0 50%;transform:scaleX(0);transition:transform 1s cubic-bezier(.16,1,.3,1)}
.is-active .yd-row .fill{transform:scaleX(var(--v))}
.yd-row .num{font-variant-numeric:tabular-nums;text-align:right;color:var(--ink2)}
.yd-row .num b{color:var(--ink);font-size:24px}
.yd-row.head{font-size:14px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
/* thước điểm */
.yd-two{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:44px}
.yd-meter{display:grid;grid-template-columns:1fr 78px;gap:6px 18px;align-items:center;margin-top:20px;font-size:20px}
.yd-meter .t{grid-column:1/3;display:none}
.yd-meter .track{height:12px;background:var(--ice);border-radius:8px;overflow:hidden;grid-column:1}
.yd-meter .fill{height:100%;background:var(--accent);transform-origin:0 50%;transform:scaleX(0);transition:transform 1.1s cubic-bezier(.16,1,.3,1)}
.is-active .yd-meter .fill{transform:scaleX(var(--v))}
.yd-meter .lbl{grid-column:1/3;color:var(--ink2);display:flex;justify-content:space-between}
.yd-meter .lbl b{color:var(--ink);font-variant-numeric:tabular-nums}
.yd-card h3{margin:0 0 6px;font-size:26px;font-weight:650;letter-spacing:-.01em}
.yd-card .sub{font-size:17px;color:var(--muted)}
.yd-note{font-size:17px;color:var(--muted);margin-top:18px;line-height:1.5}
/* vòng tròn */
.yd-rings{display:flex;gap:70px;margin-top:60px;justify-content:flex-start}
.yd-ring{text-align:center;width:280px}
.yd-ring svg{width:240px;height:240px;display:block;margin:0 auto}
.yd-ring .arc{stroke-dasharray:var(--c);stroke-dashoffset:var(--c);transition:stroke-dashoffset 1.6s cubic-bezier(.16,1,.3,1) .4s}
.is-active .yd-ring .arc{stroke-dashoffset:var(--o)}
.yd-ring .v{font-size:52px;font-weight:650;letter-spacing:-.03em}
.yd-ring .k{font-size:20px;color:var(--ink2);margin-top:12px}
/* dòng thời gian */
.yd-tl{position:relative;margin-top:110px;height:470px}
.yd-tl .axis{position:absolute;left:0;right:0;top:200px;height:2px;background:var(--line)}
.yd-tl .axis i{position:absolute;inset:0;background:var(--accent);transform-origin:0 50%;transform:scaleX(0);transition:transform 2.2s cubic-bezier(.45,0,.2,1) .3s}
.is-active .yd-tl .axis i{transform:scaleX(1)}
.yd-tl .node{position:absolute;top:0;height:100%;width:var(--w);margin-left:calc(var(--w) / -2);text-align:left}
.yd-tl .dot{position:absolute;top:192px;left:calc(50% - 9px);width:18px;height:18px;border-radius:50%;background:var(--bg);border:3px solid var(--accent)}
.yd-tl .box{position:absolute;left:0;right:0;padding:0 8px}
.yd-tl .node.up .box{bottom:290px}
.yd-tl .node.down .box{top:236px}
.yd-tl .when{font-size:16px;font-weight:650;color:var(--accent);letter-spacing:.06em}
.yd-tl .ttl{font-size:21px;font-weight:650;margin:4px 0 6px;line-height:1.25}
.yd-tl .txt{font-size:16px;color:var(--ink2);line-height:1.45}
/* thẻ lưới */
.yd-grid{display:grid;gap:22px;margin-top:44px}
.yd-grid.c4{grid-template-columns:repeat(4,1fr)}
.yd-grid.c2{grid-template-columns:repeat(2,1fr)}
.yd-grid .yd-card h3{margin:14px 0 10px}
.yd-grid ul{margin:0;padding-left:20px;font-size:18px;line-height:1.5;color:var(--ink2)}
.yd-grid li{margin:6px 0}
.yd-imp{display:grid;grid-template-columns:64px 1fr;gap:18px;align-items:start}
.yd-imp .n{font-size:44px;font-weight:650;color:var(--clear);line-height:1}
.yd-imp p{margin:8px 0 0;font-size:19px;line-height:1.5;color:var(--ink2)}
/* AI */
.yd-motto{font-size:40px;font-weight:600;letter-spacing:-.02em;line-height:1.25;margin-top:36px;max-width:1200px;padding-left:28px;border-left:4px solid var(--accent)}
.yd-steps{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:0;margin-top:50px;position:relative}
.yd-step{padding:0 26px 0 0;position:relative}
.yd-step .k{display:flex;align-items:center;gap:14px;font-size:15px;font-weight:650;color:var(--accent);letter-spacing:.1em}
.yd-step .k::after{content:"";flex:1;height:2px;background:var(--line)}
.yd-step h4{font-size:26px;margin:14px 0 8px;font-weight:650}
.yd-step p{margin:0;font-size:18px;line-height:1.5;color:var(--ink2)}
.yd-chips{display:flex;flex-wrap:wrap;gap:12px;margin-top:46px}
.yd-chip{font-size:18px;padding:10px 18px;border-radius:30px;background:rgba(255,255,255,.82);border:1px solid var(--line);color:var(--ink2)}
/* báo cáo kỳ: điểm sáng / tồn đọng / kế hoạch */
.yd-notes{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:44px}
.yd-notes .yd-card{border-top:3px solid var(--accent)}
.yd-notes .yd-card.b{border-top-color:#8FA3B5}.yd-notes .yd-card.c{border-top-color:var(--accent2)}
.yd-notes ul{margin:14px 0 0;padding-left:20px;font-size:18px;line-height:1.5;color:var(--ink2)}
.yd-notes li{margin:7px 0}
.yd-notes .none{font-size:18px;color:var(--muted);margin-top:14px}
/* kế hoạch */
.yd-plan{margin-top:46px;display:flex;flex-direction:column;gap:14px}
.yd-plan .it{display:grid;grid-template-columns:150px 380px 1fr;gap:26px;align-items:center;padding:20px 26px;background:rgba(255,255,255,.82);border:1px solid var(--line);border-radius:16px;font-size:20px}
.yd-plan .when{font-weight:650;color:var(--accent);font-size:18px;letter-spacing:.06em}
.yd-plan .ttl{font-weight:650;font-size:22px}
.yd-plan .txt{color:var(--ink2)}
.yd-empty{margin-top:60px;font-size:22px;color:var(--muted);padding:40px;border:1px dashed var(--clear);border-radius:18px;max-width:900px}
/* cảm ơn */
.yd-slide.yd-thanks{align-items:center;padding:0;text-align:center}.yd-thanks .yd-title{font-size:96px;max-width:none;background:linear-gradient(100deg,#0A2B45 0%,#0877B7 55%,#45B4EE 100%);-webkit-background-clip:text;background-clip:text;color:transparent;padding:0 20px 8px}
.yd-thanks .yd-rule{margin:0 auto 30px}.yd-thanks .yd-melt i:nth-child(1){right:-120px;top:-140px}.yd-thanks .yd-melt i:nth-child(2){left:90px;right:auto;top:600px}.yd-thanks .yd-melt i:nth-child(3){left:260px;right:auto;top:150px}
.yd-sign{position:absolute;right:34px;bottom:22px;font-size:13px;letter-spacing:.04em;color:rgba(79,100,120,.42);pointer-events:none;z-index:2}
.yd-end{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding-left:150px}
.yd-end .yd-title{font-size:88px}
/* thanh điều khiển */
.yd-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(169,218,247,.4);z-index:5}
.yd-bar i{display:block;height:100%;background:var(--accent);transition:width .5s ease}
.yd-tools{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:14px;background:rgba(255,255,255,.9);border:1px solid var(--line);box-shadow:0 10px 30px -14px rgba(15,25,35,.35);z-index:6;opacity:.25;transition:opacity .25s}
.yd-tools:hover,.yd-root.show-tools .yd-tools{opacity:1}
.yd-tools button,.yd-tools label{font:500 13px/1 inherit;font-family:inherit;color:var(--ink2);background:transparent;border:0;border-radius:9px;padding:9px 12px;cursor:pointer;white-space:nowrap}
.yd-tools button:hover,.yd-tools label:hover{background:var(--ice);color:var(--ink)}
.yd-tools button.on{background:var(--accent);color:#fff}
.yd-tools .cnt{font-variant-numeric:tabular-nums;font-size:13px;color:var(--muted);padding:0 8px;min-width:64px;text-align:center}
.yd-tools .sep{width:1px;height:20px;background:var(--line);margin:0 2px}
.yd-msg{position:absolute;left:50%;top:22px;transform:translateX(-50%);background:var(--ink);color:#fff;font-size:14px;padding:10px 16px;border-radius:10px;z-index:7;opacity:0;transition:opacity .3s;pointer-events:none;max-width:80%}
.yd-msg.show{opacity:1}
@media print{.yd-root [data-path]:empty::before{content:''}}
.yd-root.present [data-path]:empty::before{content:'–';font-style:normal}
.yd-cl{margin:6px 0 12px;font-size:19px;line-height:1.45;color:var(--ink);font-weight:500}
.yd-q{display:block;margin-top:6px;font-size:15px;line-height:1.45;color:var(--muted);font-style:italic;quotes:"“" "”"}
.yd-q::before{content:open-quote}.yd-q::after{content:close-quote}.yd-q:empty{display:none}
.yd-tg{display:grid;gap:22px;margin-top:26px}.yd-tg.c1{grid-template-columns:1fr}.yd-tg.c2{grid-template-columns:1fr 1fr}.yd-tg.c3{grid-template-columns:repeat(3,1fr)}
.yd-tc{padding:0;overflow:hidden;display:flex;flex-direction:column}
.yd-tc .bd{padding:18px 22px 20px;flex:1;display:flex;flex-direction:column}.yd-tc .bd>.yd-met,.yd-tc .bd>.lk{margin-top:auto}.yd-tc .bd>.yd-met+.lk{margin-top:12px}.yd-tc .bd>p{margin-bottom:12px}.yd-tc h3{margin:8px 0 6px;font-size:22px}.yd-tc p{margin:0;font-size:16px;line-height:1.5;color:var(--ink2)}
.yd-tc .yd-met{margin:10px 0 0;padding:2px 0 2px 10px;border-radius:0;background:none;border-left:2px solid var(--accent);display:flex;align-items:baseline;flex-wrap:wrap;gap:0 8px}
.yd-tc .yd-met b{display:inline;font-size:17px;font-weight:650;line-height:1.3}.yd-tc .yd-met span{font-size:13px;color:var(--muted)}
.yd-tc .lk{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.yd-tc .lk a{font-size:14px;font-weight:600;color:var(--accent);text-decoration:none;padding:7px 12px;border-radius:9px;background:var(--ice);border:1px solid var(--line)}
.yd-tc .lk a:hover{background:#fff}
.yd-shots{display:grid;gap:2px;background:var(--line)}.yd-shots.n2{grid-template-columns:1fr 1fr}
.yd-shots img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top left;cursor:zoom-in;transition:filter .2s}
.yd-shots img:hover{filter:brightness(1.05)}
.yd-tg.c3 .yd-shots img{aspect-ratio:auto;height:210px}.yd-tg.c2 .yd-shots img{aspect-ratio:auto;height:330px}
.yd-tg.c1 .yd-tc{display:grid;grid-template-columns:1.7fr 1fr;align-items:stretch}.yd-tg.c1 .yd-shots img{aspect-ratio:auto;height:560px}.yd-tg.c1 .yd-tc .bd{padding:30px 32px;align-self:center}
.yd-flip{position:relative;overflow:hidden;background:#0A2B45}.yd-flip img{position:absolute;left:0;top:0;opacity:0;transition:opacity .45s}.yd-flip img:first-child{position:relative}.yd-flip img.on{opacity:1}
.yd-play{position:absolute;right:10px;bottom:10px;font-size:12px;font-weight:650;color:#fff;background:rgba(10,43,69,.78);padding:5px 10px;border-radius:999px;pointer-events:none;transition:opacity .3s}.yd-flip.playing .yd-play{opacity:0}
.yd-dots{position:absolute;left:10px;bottom:13px;display:flex;gap:5px;pointer-events:none}.yd-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.45);box-shadow:0 0 0 1px rgba(10,43,69,.25)}.yd-dots i.on{background:#fff}
.yd-ins[hidden]{display:none}
.yd-ins.dense{gap:6px;margin-top:10px}.yd-ins.dense .yd-in1{padding:7px 14px 7px 10px}.yd-ins.dense .yd-in1 strong{font-size:16px}.yd-ins.dense .yd-in1 p{font-size:14.5px;line-height:1.36}.yd-ins.dense .yd-q{font-size:13px;margin-top:2px}
.yd-ins.dense2 .yd-in1 strong{font-size:15px}.yd-ins.dense2 .yd-in1 p{font-size:13.5px;line-height:1.33}.yd-ins.dense2 .yd-q{font-size:12.5px}
.yd-tabs{display:flex;gap:4px;padding:3px;border-radius:10px;background:var(--ice);border:1px solid var(--line)}
.yd-tabs button{font:600 13px/1 inherit;font-family:inherit;letter-spacing:.02em;text-transform:none;color:var(--ink2);background:transparent;border:0;border-radius:8px;padding:7px 14px;cursor:pointer}
.yd-tabs button.on{background:#fff;color:var(--accent);box-shadow:0 1px 3px rgba(10,43,69,.12)}
.yd-ichart[data-hl="0"] .seg:not([data-s="0"]),.yd-ichart[data-hl="1"] .seg:not([data-s="1"]){opacity:.22}.yd-ichart .seg{transition:opacity .3s}
.yd-lb{position:absolute;inset:0;z-index:20;background:rgba(10,20,30,.82);display:flex;align-items:center;justify-content:center;cursor:zoom-out;padding:40px}
.yd-lb img{max-width:100%;max-height:100%;border-radius:12px;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.yd-voice{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:22px}
.yd-vc{padding:22px 26px}.yd-vc .vh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px}
.yd-vc .vh h3{margin:0;font-size:24px}.yd-vc .vh span{font-size:14px;color:var(--muted)}
.yd-vc .pr,.yd-vc .th{display:grid;grid-template-columns:58px 1fr;gap:4px 14px;align-items:start;padding:12px 0;border-bottom:1px dashed var(--line)}
.yd-vc .pr{grid-template-columns:58px auto 1fr;align-items:baseline}.yd-vc .pr span{font-size:16px;color:var(--ink2)}.yd-vc .pr .yd-q{grid-column:1/4;margin:2px 0 0}
.yd-vc b{font-size:30px;font-weight:700;color:var(--accent);font-variant-numeric:tabular-nums;line-height:1}
.yd-vc .th:last-child{border-bottom:0}.yd-vc strong{font-size:17px}.yd-vc p{margin:3px 0 0;font-size:15px;line-height:1.45;color:var(--ink2)}
.yd-root.present .yd-met:has(b:empty),.yd-root.present .yd-ehint{display:none}
.yd-root.editing [data-path]{outline:1px dashed var(--accent2);outline-offset:4px;border-radius:4px;cursor:text}
.yd-root.editing [data-path]:focus{outline:2px solid var(--accent);background:rgba(255,255,255,.7)}
/* tổng quan gộp: thẻ số + biểu đồ tháng + bảng tỷ lệ khóa học đổi theo tháng đang rê chuột */
.yd-slide.yd-ov .yd-title,.yd-slide.yd-in .yd-title{font-size:46px}
.yd-mkpis{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:26px}
.yd-mkpis .yd-kpi{padding:18px 22px}
.yd-mkpis .yd-kpi b{font-size:50px}
.yd-mkpis .yd-kpi b small{font-size:22px}
.yd-mkpis .yd-kpi>span{font-size:16px;margin-top:8px}
.yd-mkpis .yd-kpi em{display:block;font-style:normal;font-size:14px;color:var(--muted);margin-top:4px;white-space:pre-line}
.yd-ovg{display:grid;grid-template-columns:1fr 430px;gap:22px;margin-top:20px}
.yd-ovg .yd-card{padding:20px 24px}
.yd-ovg svg{width:100%;height:400px;display:block;overflow:visible}
.yd-ovg .bar{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(0);transition:transform .9s cubic-bezier(.16,1,.3,1),opacity .3s}
.is-active .yd-ovg .bar{transform:scaleY(1)}
.yd-ovg svg.hovering .yd-mon:not(.on) .bar{opacity:.28}
.yd-ovg .yd-mon.on .bar{filter:brightness(1.08) saturate(1.15)}
.yd-mix h4{margin:0;font-size:24px;font-weight:650;letter-spacing:-.01em}
.yd-mix .sub{font-size:16px;color:var(--muted);margin-top:4px;min-height:22px}
.yd-mix .rows{margin-top:18px;display:flex;flex-direction:column;gap:15px}
.yd-mix .r{display:grid;grid-template-columns:14px 1fr 70px 66px;gap:10px;align-items:center;font-size:17px;transition:opacity .3s}
.yd-mix .r.zero{opacity:.35}
.yd-mix .r i{width:12px;height:12px;border-radius:3px}
.yd-mix .r .tr{grid-column:2/5;height:10px;background:var(--ice);border-radius:8px;overflow:hidden;margin-top:-6px}
.yd-mix .r .fl{height:100%;border-radius:8px;transform-origin:0 50%;transform:scaleX(var(--v,0));transition:transform .6s cubic-bezier(.16,1,.3,1)}
.yd-mix .r .lc{font-size:15px;color:var(--muted)}.yd-mix .r .n{text-align:right;font-variant-numeric:tabular-nums;color:var(--ink2)}
.yd-mix .r .n b{color:var(--ink)}
.yd-mix .hint{font-size:14px;color:var(--muted);margin-top:16px}
/* slide từng ngành */
.yd-ih{display:flex;align-items:center;gap:22px}
.yd-ih .ic{width:74px;height:74px;border-radius:20px;display:grid;place-items:center;background:linear-gradient(150deg,#fff,var(--ice));border:1px solid #fff;box-shadow:0 12px 26px -16px rgba(8,119,183,.6);color:var(--c,var(--accent));flex:none}
.yd-ih .ic svg{width:40px;height:40px}
.yd-ih .yd-title{margin:4px 0 0}
.yd-ih .sub{font-size:19px;color:var(--ink2);margin-top:6px}
.yd-ih .yd-tag{margin-left:auto;align-self:flex-start}
.yd-ig{display:grid;grid-template-columns:1fr 1.15fr;gap:22px;margin-top:26px}
.yd-ig .yd-card{padding:22px 26px;display:flex;flex-direction:column}.yd-ig .yd-ms{margin-top:auto}
.yd-ct{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;font-weight:650;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);padding-bottom:12px;border-bottom:1px solid var(--line)}
.yd-sel{font:600 15px/1 inherit;font-family:inherit;color:var(--accent);background:rgba(8,119,183,.07);border:1px solid rgba(8,119,183,.25);border-radius:10px;padding:8px 12px;cursor:pointer;letter-spacing:0;text-transform:none}
.yd-sel:focus{outline:2px solid var(--accent2)}
.yd-ichart{display:grid;gap:10px;height:250px;align-items:end;margin:22px 0 42px;position:relative;border-bottom:1px dashed var(--line)}
.yd-ib{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;cursor:pointer;border-radius:8px;transition:opacity .35s,filter .35s}
.yd-ib:hover{background:rgba(220,241,254,.55)}
.yd-ib .stk{display:flex;flex-direction:column-reverse;transform-origin:50% 100%;transform:scaleY(0);transition:transform .9s cubic-bezier(.16,1,.3,1);margin:0 18%}
.is-active .yd-ib .stk{transform:scaleY(1)}
.yd-ib .seg{border-radius:4px 4px 0 0}
.yd-ib .seg+.seg{margin-bottom:2px}
.yd-ib .v{text-align:center;font-size:15px;font-weight:650;color:var(--ink);margin-bottom:4px;font-variant-numeric:tabular-nums}
.yd-ib .ml{position:absolute;left:0;right:0;bottom:-28px;text-align:center;font-size:14px;color:var(--muted)}
.yd-ichart[hidden]{display:none}.yd-ib .nt{text-align:center;font-size:11.5px;line-height:1.2;color:#8FA3B5;font-weight:600;margin:0 2px 6px}.yd-ib.noted .stk{border-top-color:#DCE6EE}
.yd-ib.none .stk{height:2px;border-top:2px dashed #C3D5E2;margin:0 18%}
.yd-ib.dim{opacity:.18;filter:grayscale(1)}
.yd-ib.sel .ml{color:var(--accent);font-weight:700}
.yd-ileg{display:flex;gap:20px;font-size:14px;color:var(--ink2);margin:0 0 14px}
.yd-ileg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:7px;vertical-align:-1px}
.yd-ms{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.yd-ms .m{padding:14px 6px;text-align:center;border-radius:12px;background:rgba(255,255,255,.72);border:1px solid var(--line)}
.yd-ms .m:hover{border-color:var(--clear);box-shadow:0 10px 22px -16px rgba(8,119,183,.6)}
.yd-ms b{display:block;font-size:28px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums;transition:opacity .2s}
.yd-ms span{display:block;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-top:4px}
.yd-ins{display:flex;flex-direction:column;gap:11px;margin-top:16px}
.yd-in1{display:grid;grid-template-columns:30px 1fr;gap:12px;padding:11px 16px 11px 12px;border-radius:0 12px 12px 0;border-left:3px solid var(--k);background:linear-gradient(90deg,rgba(255,255,255,.92),rgba(255,255,255,.45));transition:transform .3s cubic-bezier(.16,1,.3,1),background .3s}
.yd-in1:hover{transform:translateX(6px);background:#fff}
.yd-in1 .g{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:15px;font-weight:700;color:#fff;background:var(--k)}
.yd-in1 strong{display:block;font-size:17px;font-weight:650;color:var(--ink)}
.yd-in1 p{margin:3px 0 0;font-size:16px;line-height:1.45;color:var(--ink2)}
.yd-in1.voice{--k:#8FA3B5}.yd-in1.voice p{font-style:italic}.yd-in1.good{--k:#0877B7}.yd-in1.info{--k:#45B4EE}.yd-in1.warn{--k:#526377}.yd-in1.plan{--k:#0A2B45}
/* 3 – 4 cột chữ (công việc, hoạt động, kế hoạch) */
.yd-cols{display:grid;gap:22px;margin-top:40px}
.yd-cols .yd-card{border-top:3px solid var(--accent);padding:26px 26px 20px}
.yd-cols .yd-card:nth-child(2){border-top-color:var(--accent2)}.yd-cols .yd-card:nth-child(3){border-top-color:#0A2B45}.yd-cols .yd-card:nth-child(4){border-top-color:#8FA3B5}
.yd-cols h3{display:flex;align-items:center;gap:12px;margin:0 0 14px;font-size:26px}
.yd-cols h3 i{font-style:normal;font-size:14px;font-weight:700;color:var(--accent);background:var(--ice);border-radius:8px;padding:4px 9px}
.yd-cols ul{list-style:none;margin:0;padding:0}
.yd-cols li{position:relative;padding:11px 0 11px 22px;font-size:19px;line-height:1.4;color:var(--ink2);border-bottom:1px dashed var(--line)}
.yd-cols li:last-child{border-bottom:0}
.yd-cols li::before{content:"";position:absolute;left:2px;top:20px;width:8px;height:8px;border-radius:50%;background:var(--accent2)}
/* mốc chuyển nền tảng */
.yd-pf{position:relative;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:auto auto auto auto;column-gap:34px;row-gap:0;margin-top:90px}
.yd-pf .ln{position:absolute;left:4%;right:4%;top:46px;height:3px;background:var(--line)}
.yd-pf .ln i{position:absolute;inset:0;background:linear-gradient(90deg,var(--accent),var(--accent2));transform-origin:0 50%;transform:scaleX(0);transition:transform 2s cubic-bezier(.45,0,.2,1) .4s}
.is-active .yd-pf .ln i{transform:scaleX(1)}
.yd-pf .st{position:relative;text-align:left;display:grid;grid-template-rows:subgrid;grid-row:span 4}.yd-pf .st>*{align-self:start}.yd-pf .st .res{align-self:stretch}
.yd-pf .dot{width:94px;height:94px;border-radius:50%;display:grid;place-items:center;font-size:28px;font-weight:700;color:var(--accent);background:radial-gradient(circle at 35% 30%,#fff,var(--ice) 70%);border:2px solid #fff;box-shadow:0 16px 34px -18px rgba(8,119,183,.7)}
.yd-pf h3{font-size:30px;margin:28px 0 10px;font-weight:650;letter-spacing:-.01em}
.yd-pf p{font-size:20px;line-height:1.5;color:var(--ink2);margin:0}.yd-pf ul{list-style:none;margin:0;padding:0}.yd-pf li{position:relative;padding:3px 0 3px 20px;font-size:19px;line-height:1.45;color:var(--ink2)}.yd-pf li::before{content:"";position:absolute;left:3px;top:14px;width:7px;height:7px;border-radius:50%;background:var(--accent2)}
.yd-pf .res div{font-weight:500}
.yd-pf .res{margin-top:26px;padding:18px 20px;border-radius:16px;background:rgba(255,255,255,.78);border:1px solid #fff;border-left:4px solid var(--accent);box-shadow:0 14px 30px -22px rgba(8,119,183,.6);font-size:19px;line-height:1.45;font-weight:600;color:var(--ink)}
.yd-pf .res span{display:block;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);margin-bottom:6px}
.yd-pf .res:hover{transform:translateY(-6px)}
/* trước / sau */
.yd-ph{display:grid;grid-template-columns:300px repeat(3,1fr);margin-top:28px;font-size:19px}
.yd-ph>div{padding:10px 14px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:10px}
.yd-ph .hd{flex-direction:column;align-items:flex-start;gap:2px;border-bottom:2px solid var(--accent);padding-bottom:12px}
.yd-ph .hd b{font-size:22px}.yd-ph .hd span{font-size:14px;color:var(--muted)}
.yd-ph .k{color:var(--ink2)}
.yd-ph .c{font-variant-numeric:tabular-nums}
.yd-ph .c>b{font-size:22px;font-weight:650;min-width:84px}
.yd-ph .c small{font-size:14px;color:var(--muted)}
.yd-d{font-size:13px;font-weight:650;border-radius:20px;padding:3px 9px;background:var(--ice);color:var(--muted)}
.yd-d.better{background:rgba(8,119,183,.12);color:#0877B7}.yd-d.worse{background:rgba(82,99,119,.12);color:#526377}
.yd-ph .rw{display:contents}
.yd-ph .rw:hover>div{background:rgba(220,241,254,.55)}
.yd-pn{display:flex;gap:16px;margin-top:22px}
.yd-pn>div{flex:1;font-size:17px;line-height:1.5;color:var(--ink2);padding:14px 18px;border-radius:14px;background:rgba(255,255,255,.72);border:1px solid var(--line)}
.yd-ph2{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:10px}
.yd-ph2 h3{font-size:24px;margin:22px 0 0;font-weight:650}
.yd-ph2 .yd-ph{grid-template-columns:170px repeat(3,1fr);font-size:17px;margin-top:12px}
.yd-ph2 .yd-ph .c>b{font-size:19px;min-width:62px}
.yd-ph2 .yd-pn{flex-direction:column;gap:10px}
.yd-ph2 .yd-pn>div{font-size:16px}
/* review cuối năm */
.yd-root [data-path]:empty::before{content:"Nhấn E để điền";color:#8FA3B5;font-weight:500;font-style:italic;font-size:.8em}
.yd-wins{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:40px}
.yd-win{border-top:3px solid var(--accent)}
.yd-win .n{font-size:15px;font-weight:700;color:var(--accent);letter-spacing:.1em}
.yd-win h3{font-size:32px;margin:12px 0 10px;letter-spacing:-.02em;line-height:1.15}
.yd-win p,.yd-sbox p{margin:0;font-size:19px;line-height:1.5;color:var(--ink2)}
.yd-sbox h3{font-size:24px;margin:12px 0 6px}
.yd-sbox.gap{border-left:4px solid #526377}.yd-sbox.gap .yd-tag{color:#526377;background:rgba(82,99,119,.1);border-color:rgba(82,99,119,.2)}
.yd-sbox.ask{border-left:4px solid #0A2B45}.yd-sbox.ask .yd-tag{color:#0A2B45;background:rgba(10,43,69,.08);border-color:rgba(10,43,69,.18)}
.yd-goals,.yd-pg{margin-top:22px;display:grid;font-size:20px}
.yd-goals{grid-template-columns:1.6fr 1fr 1fr 1fr}
.yd-pg{grid-template-columns:170px 1.1fr 1.5fr 150px}
.yd-goals .rw,.yd-pg .rw{display:contents}
.yd-goals .rw>div,.yd-pg .rw>div{padding:13px 16px;border-bottom:1px solid var(--line);display:flex;align-items:center}
.yd-goals .rw.hd>div,.yd-pg .rw.hd>div{font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);border-bottom:2px solid var(--accent)}
.yd-goals .rw:not(.hd):hover>div,.yd-pg .rw:not(.hd):hover>div{background:rgba(220,241,254,.55)}
.yd-goals .k{color:var(--ink);font-weight:600}
.yd-goals .tg{min-width:120px;font-weight:650;color:var(--accent)}
.yd-goals .act{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums}
.yd-st{font-size:15px;font-weight:700;border-radius:20px;padding:5px 12px;background:var(--ice);color:var(--muted)}
.yd-st.ok{background:rgba(8,119,183,.12);color:#0877B7}.yd-st.over{background:#0877B7;color:#fff}.yd-st.miss{background:rgba(82,99,119,.14);color:#526377}
.yd-pg .gl{font-weight:650}.yd-pg .mt{color:var(--ink2)}.yd-pg .wh{font-weight:700;color:var(--accent)}
.yd-pg .rw.first>div{border-top:2px solid var(--line)}
.yd-els{display:grid;gap:18px;margin-top:30px}
.yd-el .top{display:flex;align-items:center;gap:10px;font-size:18px}
.yd-el .top i{width:12px;height:12px;border-radius:3px}
.yd-el .big{margin:16px 0 8px;font-size:44px;font-weight:700;letter-spacing:-.03em}
.yd-el .big small{font-size:16px;font-weight:500;color:var(--muted);letter-spacing:0}
.yd-el .kv{display:flex;flex-direction:column;gap:6px;font-size:17px;color:var(--ink2);margin-bottom:12px}
.yd-el .kv b{color:var(--ink)}
.yd-el .yd-d{display:inline-block;margin-bottom:14px}
.yd-spark{display:flex;align-items:flex-end;gap:3px;height:50px;border-bottom:1px dashed var(--line)}
.yd-spark i{flex:1;border-radius:2px 2px 0 0}
.yd-lo{display:grid;grid-template-rows:auto auto 1fr;column-gap:26px;row-gap:0;margin-top:56px}
.yd-lo .yd-card{padding:34px 34px 36px;border-top:3px solid var(--accent);display:grid;grid-template-rows:subgrid;grid-row:span 3;align-content:start}
.yd-lo .yd-card:nth-child(2){border-top-color:var(--accent2)}.yd-lo .yd-card:nth-child(3){border-top-color:#0A2B45}
.yd-lo .n{font-size:15px;font-weight:700;color:var(--accent);background:var(--ice);border-radius:9px;padding:5px 11px;justify-self:start;align-self:start}
.yd-lo h3{font-size:28px;line-height:1.3;margin:20px 0 14px;align-self:start;letter-spacing:-.01em}
.yd-lo .tx{font-size:21px;line-height:1.55;color:var(--ink2);margin:0}
.yd-lg{display:grid;grid-template-columns:1fr 1.3fr;gap:22px;margin-top:30px}
.yd-pl{list-style:none;margin:48px 0 0;padding:0;display:flex;flex-direction:column;gap:18px;max-width:1300px}
.yd-pl li{position:relative;padding:22px 30px 22px 74px;font-size:30px;line-height:1.4;color:var(--ink);background:rgba(255,255,255,.7);border:1px solid #fff;border-radius:18px;box-shadow:0 14px 30px -24px rgba(8,119,183,.6)}
.yd-pl li::before{content:"";position:absolute;left:32px;top:50%;width:14px;height:14px;margin-top:-7px;border-radius:50%;background:var(--accent)}
.yd-lg h3{font-size:24px;margin:0 0 12px}
.yd-lg ul{list-style:none;margin:0;padding:0}
.yd-lg li{position:relative;padding:12px 0 12px 32px;font-size:19px;line-height:1.45;color:var(--ink2);border-bottom:1px dashed var(--line)}
.yd-lg li::before{content:"✓";position:absolute;left:0;top:12px;width:22px;height:22px;border-radius:7px;background:var(--accent);color:#fff;font-size:13px;font-weight:700;display:grid;place-items:center}
.yd-lg .gl{display:flex;flex-direction:column;gap:8px}.yd-lg .gl .g{padding:9px 16px}.yd-lg .gl .g p{font-size:16px;margin-top:2px}
.yd-lg .g{padding:12px 16px;border-left:3px solid #526377;border-radius:0 12px 12px 0;background:rgba(255,255,255,.7)}
.yd-lg .g .fx{color:var(--accent);margin-top:3px}.yd-lg .g .fx>span:first-child{font-weight:650}.yd-lg .g b{font-size:18px}.yd-lg .g p{margin:4px 0 0;font-size:17px;line-height:1.45;color:var(--ink2)}
.yd-met{margin:4px 0 12px;padding:10px 14px;border-radius:12px;background:var(--ice)}
.yd-met b{display:block;font-size:34px;font-weight:700;color:var(--accent);line-height:1.1}
.yd-met span{font-size:14px;color:var(--ink2)}
@media print{
  @page{size:${W}px ${H}px;margin:0}
  html,body{background:#fff!important}
  .yd-root{position:static;background:#fff}
  .yd-stage{position:static;transform:none!important;width:${W}px;height:auto;box-shadow:none;border-radius:0;overflow:visible;background:transparent}
  .yd-stage::before,.yd-tools,.yd-bar,.yd-msg{display:none!important}
  .yd-slide{position:relative;height:${H}px;opacity:1!important;visibility:visible!important;transform:none!important;break-after:page;background:var(--bg)}
  .yd-a{opacity:1!important;transform:none!important}
  .yd-chart .bar,.yd-row .fill,.yd-meter .fill{transform:none!important}
  .yd-row .fill,.yd-meter .fill{transform:scaleX(var(--v))!important}
  .yd-ring .arc{stroke-dashoffset:var(--o)!important}
  .yd-tl .axis i{transform:none!important}
  .yd-cover .yd-rule{width:260px}.yd-melt i{opacity:1!important;transform:none!important;animation:none!important}.yd-tip{display:none!important}
  .yd-ovg .bar,.yd-ib .stk,.yd-pf .ln i{transform:none!important}.yd-mix .r .fl{transform:scaleX(var(--v,0))!important}
}`;

  // ------------------------------------------------------------------ từng slide
  let NO = 0;
  function head(no, label, pack, titlePath, titleText) {
    const eb = h('div', { class: 'yd-eyebrow' }, [h('i', null, String(NO || no).padStart(2, '0')), label]);
    const t = titlePath ? T('h2', 'yd-title', pack, titlePath) : h('h2', { class: 'yd-title' }, titleText);
    return [A(eb, 0), A(t, 1)];
  }
  function slideCover(p) {
    ANI = 0;
    return h('section', { class: 'yd-slide yd-cover' }, [
      h('div', { class: 'yd-melt' }, [h('i'), h('i'), h('i'), h('b'), h('b'), h('b')]),
      A(T('div', 'yd-eyebrow', p, 'meta.eyebrow'), 0),
      A(T('h1', 'yd-title', p, 'meta.title'), 1),
      h('div', { class: 'yd-rule' }),
      A(T('div', 'yd-sub', p, 'meta.subtitle'), 3),
      A(T('div', 'yd-period', p, 'meta.period'), 4)]);
  }
  function slideNumbers(p) {
    const k = p.kpi || {};
    const mine = k.myClasses !== undefined;
    const cards = mine ? [
      [count(k.myClasses), 'lớp tôi trực tiếp đứng lớp'],
      [count(k.myTrainees), 'lượt học viên trực tiếp'],
      [count(k.myTrainees ? 100 * k.myPassed / k.myTrainees : 0, 1, '%'), 'học viên đạt'],
      [[count(k.csatSpcb, 1), h('small', null, '/5')], 'hài lòng khóa SPCB · ' + fmt(k.csatSpcbN) + ' phản hồi']
    ] : [
      [count(k.allClasses), P(p) ? 'lớp trong kỳ' : 'lớp trong năm', fmt(k.allClasses) + ' lớp đã đóng khóa'],
      [count(k.allTrainees), 'lượt học viên', fmt(k.allTrainees) + ' lượt học viên tham gia'],
      [count(k.allTrainees ? 100 * k.allPassed / k.allTrainees : 0, 1, '%'), 'học viên đạt', fmt(k.allPassed) + ' / ' + fmt(k.allTrainees) + ' học viên đạt chuẩn'],
      [[count(k.csatAll || 0, 1), h('small', null, '/5')], 'hài lòng trung bình', k.csatAll ? 'Trung bình có trọng số theo số học viên mỗi lớp' : 'Chưa có điểm hài lòng trong báo cáo đóng khóa']
    ];
    const G = (p.groups || []).filter(g => g.trainees);
    const top = G[0], best = G.slice().sort((a, b) => b.passed / b.trainees - a.passed / a.trainees)[0];
    const strip = !mine && top ? h('div', { class: 'yd-strip' }, [
      h('span', null, ['Khóa đông nhất: ', h('b', null, top.label), ' · ' + fmt(top.trainees) + ' lượt']),
      best ? h('span', null, ['Tỷ lệ đạt cao nhất: ', h('b', null, best.label), ' · ' + pct(best.passed, best.trainees)]) : null,
      h('span', null, ['Số khóa: ', h('b', null, fmt(G.length))])]) : mine ? h('div', { class: 'yd-strip' }, [
      h('span', null, ['Cả năm (gồm E-Learning): ', h('b', null, fmt(k.allClasses) + ' lớp · ' + fmt(k.allTrainees) + ' lượt'), ' · đạt ' + pct(k.allPassed, k.allTrainees)]),
      k.csatTax ? h('span', null, ['Hài lòng HĐĐT: ', h('b', null, fmt(k.csatTax, 1) + '/5'), ' · ' + fmt(k.csatTaxN) + ' phản hồi']) : null]) : null;
    return h('section', { class: 'yd-slide' }, [
      ...head(2, P(p) ? 'Kỳ này bằng con số' : 'Năm qua bằng con số', p, null, P(p) ? p.meta.subtitle : 'Một năm, đo bằng học viên'),
      h('div', { class: 'yd-kpis' }, cards.map((c, i) => A(h('div', { class: 'yd-kpi yd-hot' + (i > 1 ? ' alt' : ''), 'data-tip': c[2] || null }, [h('b', null, c[0]), h('span', null, c[1])]), 2 + i))),
      strip ? A(strip, 6) : null]);
  }
  function slideMonthly(p) {
    const M = p.monthly || [];
    const two = M.some(m => m.el > 0);
    const mx = Math.max(1, ...M.map(m => (m.vi || 0) + (m.el || 0)));
    const CW = 1380, CH = 500, PB = 44, PT = 30, bw = CW / Math.max(M.length, 1);
    const svg = s('svg', { viewBox: `0 0 ${CW} ${CH}`, role: 'img', 'aria-label': 'Lượt học viên theo tháng' });
    for (let g = 1; g <= 4; g++) {
      const y = CH - PB - (CH - PB - PT) * g / 4;
      svg.appendChild(s('line', { x1: 0, x2: CW, y1: y, y2: y, stroke: '#D3E6F2', 'stroke-dasharray': '2 6' }));
    }
    M.forEach((m, idx) => {
      const w = Math.min(bw * .6, 150), x = idx * bw + (bw - w) / 2, base = CH - PB;
      const g = s('g', { class: 'yd-mon', 'data-tip': 'Tháng ' + m.m + '\n' + fmt((m.vi || 0) + (m.el || 0)) + ' lượt học viên' + (m.classes ? ' · ' + fmt(m.classes) + ' lớp' : '') + (m.el ? '\n' + fmt(m.el) + ' qua E-Learning' : '') });
      g.appendChild(s('rect', { class: 'hit', x: idx * bw + 4, y: PT - 10, width: bw - 8, height: CH - PT + 4, rx: 12 }));
      svg.appendChild(g);
      const hv = (CH - PB - PT) * (m.vi || 0) / mx, he = (CH - PB - PT) * (m.el || 0) / mx;
      const d = `transition-delay:${300 + idx * 70}ms`;
      if (hv) g.appendChild(s('rect', { class: 'bar', x, y: base - hv, width: w, height: hv, rx: 5, fill: '#0877B7', style: d }));
      if (he) g.appendChild(s('rect', { class: 'bar', x, y: base - hv - he, width: w, height: he, rx: 5, fill: '#A9DAF7', style: `transition-delay:${380 + idx * 70}ms` }));
      const t = (m.vi || 0) + (m.el || 0);
      if (t) g.appendChild(A(s('text', { class: 'yd-count', 'data-count': t, 'data-dec': 0, 'data-suffix': '', x: x + w / 2, y: base - hv - he - 12, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 650, fill: '#0F1923', text: fmt(t) }), 3 + idx * .7));
      g.appendChild(s('text', { x: x + w / 2, y: CH - 12, 'text-anchor': 'middle', 'font-size': 18, fill: '#4F6478', text: 'T' + m.m }));
    });
    const legend = h('div', { class: 'yd-legend' }, two
      ? [h('span', null, [h('i', { style: 'background:#0877B7' }), 'Tôi trực tiếp đứng lớp']), h('span', null, [h('i', { style: 'background:#A9DAF7' }), 'Học qua E-Learning']), p.monthlyNote ? h('span', { style: 'margin-left:auto;color:#4F6478' }, p.monthlyNote) : null]
      : [h('span', null, [h('i', { style: 'background:#0877B7' }), 'Lượt học viên'])]);
    return h('section', { class: 'yd-slide' }, [...head(3, 'Theo tháng', p, null, 'Học viên qua từng tháng'), A(h('div', { class: 'yd-chart' }, [svg, legend]), 2)]);
  }
  function slideGroups(p) {
    const G = (p.groups || []).filter(g => g.classes);
    const mx = Math.max(1, ...G.map(g => g.trainees));
    const hasForm = G.some(g => g.byMe !== undefined);
    const rows = [A(h('div', { class: 'yd-row head' }, [h('span', null, 'Khóa'), h('span', null, ''), h('span', { class: 'num' }, 'Lượt HV'), h('span', { class: 'num' }, 'Số lớp'), h('span', { class: 'num' }, 'Tỷ lệ đạt'), h('span', { class: 'num' }, hasForm ? 'Hình thức' : '')]), 2)];
    G.forEach((g, i) => {
      const form = g.byMe === undefined ? '' : g.byMe === g.classes ? 'Trực tiếp' : g.byMe === 0 ? 'E-Learning' : g.byMe + '/' + g.classes + ' trực tiếp';
      rows.push(A(h('div', { class: 'yd-row yd-hot', 'data-tip': (g.label || GROUP_LABEL[g.key] || g.key) + '\n' + fmt(g.classes) + ' lớp · ' + fmt(g.trainees) + ' lượt học viên\n' + fmt(g.passed) + ' đạt (' + pct(g.passed, g.trainees) + ')' }, [
        h('span', { class: 'lbl' }, g.label || GROUP_LABEL[g.key] || g.key),
        h('div', { class: 'track' }, h('div', { class: 'fill', style: `--v:${(g.trainees / mx).toFixed(3)};transition-delay:${400 + i * 110}ms` })),
        h('span', { class: 'num' }, h('b', null, count(g.trainees))),
        h('span', { class: 'num' }, fmt(g.classes)),
        h('span', { class: 'num' }, pct(g.passed, g.trainees)),
        h('span', { class: 'num', style: 'font-size:18px' }, form)]), 3 + i));
    });
    return h('section', { class: 'yd-slide' }, [...head(4, 'Theo khóa học', p, null, P(p) ? 'Các khóa trong kỳ' : 'Các khóa trong năm'), h('div', { class: 'yd-rows' }, rows)]);
  }
  function meter(label, v, i) {
    return h('div', { class: 'yd-meter' }, [
      h('div', { class: 'lbl' }, [h('span', null, label), h('b', null, fmt(v, 1))]),
      h('div', { class: 'track', style: 'grid-column:1/3' }, h('div', { class: 'fill', style: `--v:${(v / 5).toFixed(3)};transition-delay:${500 + i * 120}ms` }))]);
  }
  function slideSurvey(p) {
    const S = p.survey;
    if (!S) return h('section', { class: 'yd-slide' }, [...head(5, 'Học viên đánh giá', p, null, 'Học viên nói gì'), A(h('div', { class: 'yd-empty' }, 'Chưa có dữ liệu khảo sát chi tiết. Nạp gói báo cáo năm (.json) để hiện phần này.'), 2)]);
    const sp = S.spcb, tx = S.tax;
    const left = sp ? h('div', { class: 'yd-card' }, [h('h3', null, 'Khóa SPCB'), h('div', { class: 'sub' }, fmt(sp.responses) + ' phản hồi · ' + fmt(sp.classes) + ' lớp · thang 5'),
      ...sp.criteria.map((c, i) => meter(c[0], c[1], i)),
      sp.best ? h('div', { class: 'yd-note' }, 'Cao nhất: ' + sp.best[0] + ' (' + fmt(sp.best[1], 1) + ') · thấp nhất: ' + sp.lowest[0] + ' (' + fmt(sp.lowest[1], 1) + ')') : null]) : null;
    const right = tx ? h('div', { class: 'yd-card' }, [h('h3', null, 'Khóa HĐĐT – Kế toán'), h('div', { class: 'sub' }, fmt(tx.responses) + ' phản hồi · các tháng tôi dạy · chung ' + fmt(tx.overall, 1) + '/5'),
      ...(tx.tools || []).slice(0, 5).map((c, i) => meter(c[0], c[1], i + 4))]) : null;
    return h('section', { class: 'yd-slide' }, [...head(5, 'Học viên đánh giá', p, null, 'Học viên chấm bao nhiêu điểm'), h('div', { class: 'yd-two' }, [left && A(left, 2), right && A(right, 3)])]);
  }
  function ring(v, label, i) {
    const R = 100, C = 2 * Math.PI * R, off = C * (1 - Math.min(100, v) / 100);
    const svg = s('svg', { viewBox: '0 0 240 240' }, [
      s('circle', { cx: 120, cy: 120, r: R, fill: 'none', stroke: '#E3F3FC', 'stroke-width': 16 }),
      s('circle', { class: 'arc', cx: 120, cy: 120, r: R, fill: 'none', stroke: '#0877B7', 'stroke-width': 16, 'stroke-linecap': 'round', transform: 'rotate(-90 120 120)', style: `--c:${C.toFixed(1)};--o:${off.toFixed(1)};transition-delay:${400 + i * 200}ms` }),
      s('text', { x: 120, y: 136, 'text-anchor': 'middle', class: 'v', 'font-size': 50, 'font-weight': 650, fill: '#0F1923', text: fmt(v, 1) + '%' })]);
    return h('div', { class: 'yd-ring' }, [svg, h('div', { class: 'k' }, label)]);
  }
  function slideDaily(p) {
    const D = p.daily;
    if (!D) return h('section', { class: 'yd-slide' }, [...head(6, 'Tiến độ hằng ngày', p, null, 'Theo dõi từng buổi học'), A(h('div', { class: 'yd-empty' }, 'Chưa có dữ liệu quiz hằng ngày. Nạp gói báo cáo năm (.json) để hiện phần này.'), 2)]);
    return h('section', { class: 'yd-slide' }, [...head(6, 'Tiến độ hằng ngày · SPCB', p, null, 'Biết sớm ai cần kèm, không chờ cuối khóa'),
      A(h('p', { class: 'yd-lead' }, 'Tỷ lệ trả lời đúng trung bình của quiz sau mỗi buổi, trên ' + fmt(D.classes) + ' lớp. Báo cáo gửi sau từng buổi giúp thấy học viên dưới 80% ngay trong tuần học.'), 2),
      h('div', { class: 'yd-rings' }, [A(ring(D.B1, 'Buổi 1', 0), 3), A(ring(D.B2, 'Buổi 2', 1), 4), A(ring(D.B3, 'Buổi 3', 2), 5)])]);
  }
  function slideTimeline(p) {
    const L = (p.narrative && p.narrative.timeline) || [];
    const n = Math.max(1, L.length), w = 1380 / n;
    const nodes = L.map((t, i) => A(h('div', { class: 'node ' + (i % 2 ? 'down' : 'up'), style: `left:${w * i + w / 2}px;--w:${Math.min(330, w * 1.7)}px` }, [
      h('div', { class: 'dot' }),
      h('div', { class: 'box' }, [T('div', 'when', p, `narrative.timeline.${i}.when`), T('div', 'ttl', p, `narrative.timeline.${i}.title`), T('div', 'txt', p, `narrative.timeline.${i}.text`)])]), 2 + i * 1.6));
    return h('section', { class: 'yd-slide' }, [...head(7, 'Hoạt động trong năm', p, null, 'Mười hai tháng, những mốc chính'), h('div', { class: 'yd-tl' }, [h('div', { class: 'axis' }, h('i')), ...nodes])]);
  }
  function slideAchieve(p) {
    const L = (p.narrative && p.narrative.achievements) || [];
    return h('section', { class: 'yd-slide' }, [...head(8, 'Đã làm được gì', p, null, 'Ngoài giờ đứng lớp'),
      h('div', { class: 'yd-grid ' + (L.length > 2 ? 'c4' : 'c2') }, L.map((a, i) => A(h('div', { class: 'yd-card' }, [
        T('span', 'yd-tag', p, `narrative.achievements.${i}.tag`), T('h3', '', p, `narrative.achievements.${i}.title`),
        h('ul', null, (a.points || []).map((_, j) => T('li', '', p, `narrative.achievements.${i}.points.${j}`)))]), 2 + i)))]);
  }
  function slideLearn(p) {
    const Lr = (p.narrative && p.narrative.learning) || {};
    return h('section', { class: 'yd-slide' }, [...head(9, 'Học hỏi được gì', p, null, 'Học AI để phục vụ lớp học'),
      A(T('div', 'yd-motto', p, 'narrative.learning.motto'), 2),
      h('div', { class: 'yd-steps' }, (Lr.stages || []).map((st, i) => A(h('div', { class: 'yd-step' }, [h('div', { class: 'k' }, 'GIAI ĐOẠN ' + (i + 1)),
        T('h4', '', p, `narrative.learning.stages.${i}.title`), T('p', '', p, `narrative.learning.stages.${i}.text`)]), 3 + i))),
      h('div', { class: 'yd-chips' }, (Lr.outcomes || []).map((o, i) => A(T('span', 'yd-chip', p, `narrative.learning.outcomes.${i}`), 8 + i * .5)))]);
  }
  function slideImprove(p) {
    const L = (p.narrative && p.narrative.improvements) || [];
    return h('section', { class: 'yd-slide' }, [...head(10, 'Cần cải thiện gì', p, null, 'Những chỗ tôi muốn làm tốt hơn'),
      h('div', { class: 'yd-grid c2' }, L.map((x, i) => A(h('div', { class: 'yd-card yd-imp' }, [h('div', { class: 'n' }, String(i + 1).padStart(2, '0')),
        h('div', null, [T('h3', '', p, `narrative.improvements.${i}.title`, { style: 'margin:0' }), T('p', '', p, `narrative.improvements.${i}.text`)])]), 2 + i)))]);
  }
  function slidePlan(p) {
    const L = (p.narrative && p.narrative.plan) || [];
    return h('section', { class: 'yd-slide' }, [...head(11, 'Kế hoạch ' + ((p.year || 0) + 1), p, null, 'Năm tới tôi tập trung vào'),
      h('div', { class: 'yd-plan' }, L.map((x, i) => A(h('div', { class: 'it' }, [T('span', 'when', p, `narrative.plan.${i}.when`), T('span', 'ttl', p, `narrative.plan.${i}.title`), T('span', 'txt', p, `narrative.plan.${i}.text`)]), 2 + i)))]);
  }
  function slideEnd(p) {
    const k = p.kpi || {};
    const mine = k.myClasses !== undefined;
    if (p.narrative && p.narrative.thanks) return h('section', { class: 'yd-slide yd-cover yd-thanks' }, [h('div', { class: 'yd-melt' }, [h('i'), h('i'), h('i'), h('b'), h('b'), h('b')]),
      A(h('div', { class: 'yd-rule' }), 0), A(T('h2', 'yd-title', p, 'narrative.thanks'), 1)]);
    return h('section', { class: 'yd-slide yd-end' }, [
      A(h('div', { class: 'yd-eyebrow' }, 'Năm ' + p.year), 0),
      A(T('h2', 'yd-title', p, 'narrative.thanks'), 1),
      A(h('p', { class: 'yd-lead' }, mine
        ? fmt(k.myClasses) + ' lớp, ' + fmt(k.myTrainees) + ' lượt học viên, hài lòng ' + fmt(k.csatSpcb, 1) + '/5.'
        : fmt(k.allClasses) + ' lớp · ' + fmt(k.allTrainees) + ' lượt học viên.'), 2)]);
  }
  function slideNotes(p) {
    const N = p.notes || {};
    const col = (cls, title, sub, L) => h('div', { class: 'yd-card yd-hot ' + cls }, [h('h3', null, title), h('div', { class: 'sub' }, sub),
      L && L.length ? h('ul', null, L.map(x => h('li', null, x))) : h('div', { class: 'none' }, 'Chưa ghi nhận trong báo cáo đóng khóa.')]);
    return h('section', { class: 'yd-slide' }, [...head(5, 'Từ báo cáo đóng khóa', p, null, 'Điểm sáng, tồn đọng và việc tiếp theo'),
      h('div', { class: 'yd-notes' }, [A(col('a', 'Điểm sáng', 'Những gì làm tốt', N.highlights), 2), A(col('b', 'Tồn đọng', 'Chỗ cần xử lý', N.issues), 3), A(col('c', 'Kế hoạch', 'Việc kỳ tới', N.plans), 4)])]);
  }
  function slideEndPeriod(p) {
    const k = p.kpi || {};
    return h('section', { class: 'yd-slide yd-cover' }, [
      h('div', { class: 'yd-melt' }, [h('i'), h('i'), h('i')]),
      A(h('div', { class: 'yd-eyebrow', style: 'position:relative' }, p.meta.subtitle), 0),
      A(T('h2', 'yd-title', p, 'narrative.thanks'), 1),
      A(h('p', { class: 'yd-lead', style: 'position:relative' }, fmt(k.allClasses) + ' lớp · ' + fmt(k.allTrainees) + ' lượt học viên · ' + pct(k.allPassed, k.allTrainees) + ' đạt'), 2)]);
  }
  // ================================================================== bộ slide báo cáo giảng dạy (gói có industries)
  function setStat(el, v, dec, suf) {
    if (v === null || v === undefined || isNaN(v)) { el.classList.remove('yd-count'); el.textContent = '–'; return; }
    el.classList.add('yd-count');
    if (Number.isInteger(v)) dec = 0;  // 100% thay vì 100,0%
    el.setAttribute('data-count', v); el.setAttribute('data-dec', dec || 0); el.setAttribute('data-suffix', suf || '');
    el.textContent = fmt(v, dec) + (suf || '');
  }
  // các khóa (SPCB, KV1, FNB…) lấy từ industries: mỗi series là một khóa
  function courseList(p) {
    const out = [];
    (p.industries || []).filter(ind => !ind.overlay).forEach(ind => (ind.series || []).forEach((lab, s) => {
      const key = (ind.groups && ind.groups[s]) || (s ? ind.key + s : ind.key);
      out.push({ ind, s, key, label: ind.key === 'TAX' ? 'HĐĐT – Kế toán' : lab, color: COURSE_COLOR[key] || SERIES_COLOR[s % 2] });
    }));
    return out;
  }
  function slideOverview(p) {
    const k = p.kpi || {};
    const mine = k.myClasses !== undefined;
    const months = (p.monthly || []).map(m => m.m);
    const C = courseList(p);
    const md = {};
    months.forEach(m => { md[m] = { total: 0, classes: 0, by: {} }; });
    C.forEach(c => c.ind.months.forEach(mo => {
      const d = md[mo.m]; if (!d) return;
      d.nc = d.nc || {};
      mo.cls.filter(r => r.s === c.s).forEach(r => { d.by[c.key] = (d.by[c.key] || 0) + r.hv; d.nc[c.key] = (d.nc[c.key] || 0) + 1; d.total += r.hv; d.classes++; });
    }));
    if (!C.length) (p.monthly || []).forEach(m => { md[m.m] = { total: (m.vi || 0) + (m.el || 0), classes: m.classes || 0, by: {} }; });
    const yr = { total: 0, classes: 0, by: {}, nc: {} };
    months.forEach(m => { const d = md[m]; yr.total += d.total; yr.classes += d.classes; for (const key in d.by) yr.by[key] = (yr.by[key] || 0) + d.by[key]; for (const key in d.nc || {}) yr.nc[key] = (yr.nc[key] || 0) + d.nc[key]; });
    const allScore = aggClasses((p.industries || []).filter(i => !i.overlay).flatMap(i => i.months.flatMap(m => m.cls))).score;
    const csat = mine ? k.csatSpcb : k.csatAll;
    const cards = [
      [count(k.allClasses || 0), 'lớp đã đóng khóa', mine ? (k.myHours ? fmt(k.myClasses) + ' lớp tôi đứng · ' + fmt(k.myHours) + ' giờ' + (k.elHours ? '\n' + fmt(k.elClasses) + ' khóa E-Learning · ' + fmt(k.elHours) + ' giờ' : '') : 'trong đó ' + fmt(k.myClasses) + ' lớp tôi đứng lớp') : fmt(C.length) + ' khóa học'],
      [count(k.allTrainees || 0), 'lượt học viên', mine ? fmt(k.myTrainees) + ' lượt tôi trực tiếp dạy' : (allScore ? 'điểm TB ' + fmt(allScore, 1) + '%' : '')],
      [count(k.allTrainees ? 100 * k.allPassed / k.allTrainees : 0, 1, '%'), 'học viên đạt', fmt(k.allPassed) + ' / ' + fmt(k.allTrainees) + ' học viên'],
      [[count(csat || 0, 1), h('small', null, '/5')], 'hài lòng', mine ? 'SPCB · ' + fmt(k.csatSpcbN) + ' phản hồi' : 'TB theo số học viên']];
    const kpis = h('div', { class: 'yd-mkpis' }, cards.map((c, i) => A(h('div', { class: 'yd-kpi yd-hot' + (i > 1 ? ' alt' : '') }, [h('b', null, c[0]), h('span', null, c[1]), c[2] ? h('em', null, c[2]) : null]), 2 + i)));
    // biểu đồ cột chồng theo khóa
    const CW = 880, CH = 400, PB = 36, PT = 26, bw = CW / Math.max(months.length, 1);
    const mx = Math.max(1, ...months.map(m => md[m].total));
    const svg = s('svg', { viewBox: `0 0 ${CW} ${CH}`, role: 'img', 'aria-label': 'Lượt học viên theo tháng, chia theo khóa học' });
    for (let g = 1; g <= 4; g++) { const y = CH - PB - (CH - PB - PT) * g / 4; svg.appendChild(s('line', { x1: 0, x2: CW, y1: y, y2: y, stroke: '#D3E6F2', 'stroke-dasharray': '2 6' })); }
    const groups = [];
    months.forEach((m, idx) => {
      const d = md[m], w = Math.min(bw * .62, 62), x = idx * bw + (bw - w) / 2, base = CH - PB;
      const top = C.filter(c => d.by[c.key]).sort((a, b) => d.by[b.key] - d.by[a.key]).map(c => '• ' + c.label + ': ' + fmt(d.by[c.key]) + ' HV · ' + fmt((d.nc || {})[c.key] || 0) + ' lớp');
      const g = s('g', { class: 'yd-mon', 'data-m': m, 'data-tip': 'Tháng ' + m + ' · ' + fmt(d.total) + ' lượt HV · ' + fmt(d.classes) + ' lớp' + (top.length ? '\n' + top.join('\n') : '') });
      g.appendChild(s('rect', { class: 'hit', x: idx * bw + 2, y: PT - 10, width: bw - 4, height: CH - PT + 4, rx: 10 }));
      let y = base;
      (C.length ? C : [{ key: '_', color: '#0877B7' }]).forEach((c, ci) => {
        const v = C.length ? d.by[c.key] || 0 : d.total; if (!v) return;
        const hh = (CH - PB - PT) * v / mx; y -= hh;
        g.appendChild(s('rect', { class: 'bar', x, y, width: w, height: Math.max(hh - 1, 1), rx: 3, style: `fill:${c.color};transition-delay:${300 + idx * 60 + ci * 25}ms` }));
      });
      if (d.total) g.appendChild(A(s('text', { class: 'yd-count', 'data-count': d.total, 'data-dec': 0, 'data-suffix': '', x: x + w / 2, y: y - 9, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 650, fill: '#0F1923', text: fmt(d.total) }), 4 + idx * .5));
      g.appendChild(s('text', { x: x + w / 2, y: CH - 8, 'text-anchor': 'middle', 'font-size': 15, fill: '#4F6478', text: 'T' + m }));
      svg.appendChild(g); groups.push(g);
    });
    // bảng tỷ lệ khóa học — đổi theo tháng đang rê chuột
    const ttl = h('h4'), sub = h('div', { class: 'sub' });
    const rows = C.map(c => {
      const n = h('b', null, '0'), pc = h('span', { class: 'n lc' }, '0 lớp'), fl = h('div', { class: 'fl', style: 'background:' + c.color });
      const r = h('div', { class: 'r' }, [h('i', { style: 'background:' + c.color }), h('span', null, c.label), h('span', { class: 'n' }, n), pc, h('div', { class: 'tr' }, fl)]);
      return { c, r, n, pc, fl };
    });
    const mix = h('div', { class: 'yd-card yd-mix' }, [ttl, sub, h('div', { class: 'rows' }, rows.map(x => x.r)),
      h('div', { class: 'hint' }, C.length ? 'Số học viên và số lớp theo khóa. Rê chuột vào cột tháng để xem riêng tháng đó.' : 'Nạp gói số liệu để xem tỷ lệ theo khóa.')]);
    function show(m) {
      const d = m ? md[m] : yr;
      ttl.textContent = m ? 'Tháng ' + m : (P(p) ? (p.meta && p.meta.subtitle) || 'Cả kỳ' : 'Cả năm ' + p.year);
      sub.textContent = fmt(d.total) + ' lượt học viên · ' + fmt(d.classes) + ' lớp';
      rows.forEach(x => {
        const v = d.by[x.c.key] || 0, share = d.total ? 100 * v / d.total : 0;
        setStat(x.n, v, 0, ''); x.pc.textContent = fmt((d.nc || {})[x.c.key] || 0) + ' lớp';
        x.fl.style.setProperty('--v', (share / 100).toFixed(3));
        x.r.classList.toggle('zero', !v);
      });
      runCounts(mix, true);
      groups.forEach(g => g.classList.toggle('on', Number(g.getAttribute('data-m')) === m));
      svg.classList.toggle('hovering', !!m);
    }
    groups.forEach(g => g.addEventListener('mouseenter', () => show(Number(g.getAttribute('data-m')))));
    svg.addEventListener('mouseleave', () => show(null));
    show(null);
    return h('section', { class: 'yd-slide yd-ov' }, [...head(2, P(p) ? 'Kỳ này bằng con số' : 'Năm qua bằng con số', p, hp(p, 'overview'), 'Học viên qua từng tháng'), A(kpis, 2),
      h('div', { class: 'yd-ovg' }, [A(h('div', { class: 'yd-card' }, svg), 6), A(mix, 7)])]);
  }

  const IND_ICON = {
    TAIKY: 'M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4',
    SPCB: 'M5 8h14l-1.2 12H6.2L5 8zM9 8V6a3 3 0 0 1 6 0v2',
    KV1: 'M4 9h16l-1 11H5L4 9zM8 9V7a4 4 0 0 1 8 0v2M9 14l2 2 4-4',
    FNB: 'M4 8h12v4a6 6 0 0 1-6 6 6 6 0 0 1-6-6V8zM16 9.5h1.5a2.5 2.5 0 0 1 0 5H15.5M7 3v2.5M10 3v2.5M13 3v2.5M3 21h14',
    SALON: 'M9 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8.2 8.8 20 18M8.2 15.2 20 6',
    HOTEL: 'M3 19V6M3 14h18v5M21 14v-2.5A3.5 3.5 0 0 0 17.5 8H11v6M7 12.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z',
    TAX: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'
  };
  function slideIndustry(p, ind) {
    const SER = ind.segs || ind.series || [];
    const color = s_ => SER.length > 1 ? SERIES_COLOR[s_ % 2] : COURSE_COLOR[(ind.groups || [ind.key])[0]] || COURSE_COLOR[ind.key] || '#0877B7';
    const months = ind.months || [];
    const MA = {}; months.forEach(mo => { MA[mo.m] = aggClasses(mo.cls); });
    // tab (vd SPCB: Sales | Tái ký): số liệu và nhận xét theo tab, biểu đồ giữ chung
    const TABS = (ind.tabs || []).map(t => Object.assign({}, t, { src: (p.industries || []).find(x => x.key === t.key) })).filter(t => t.src);
    let cur = 0;
    const DATA = (TABS.length ? TABS.map(t => t.src) : [ind]).map(sx => { const M_ = {}; (sx.months || []).forEach(mo => { M_[mo.m] = aggClasses(mo.cls); }); return { MA: M_, all: aggClasses((sx.months || []).flatMap(mo => mo.cls)), src: sx }; });
    const icon = s('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [s('path', { d: IND_ICON[ind.key] || IND_ICON.TAX })]);
    const hd = h('div', { class: 'yd-ih' }, [h('div', { class: 'ic', style: '--c:' + color(0) }, icon),
      h('div', null, [h('div', { class: 'yd-eyebrow' }, [h('i', null, String(NO).padStart(2, '0')), hp(p, ind.key) ? ind.label : 'Theo ngành']),
        hp(p, ind.key) ? T('h2', 'yd-title', p, hp(p, ind.key)) : h('h2', { class: 'yd-title' }, ind.label), ind.sub ? h('div', { class: 'sub' }, ind.sub) : null]),
      ind.mode ? h('span', { class: 'yd-tag' }, ind.mode) : null]);
    // biểu đồ cột theo tháng. Có tab (vd SPCB: Sales | Tái ký) thì mỗi tab một biểu đồ riêng, số liệu khớp đúng tab.
    // narrative.monthNotes.<KEY>: lý do tháng trống, dạng "chữ ngắn|giải thích" (khóa "*" = mặc định)
    const MN = (p.narrative && p.narrative.monthNotes && p.narrative.monthNotes[ind.key]) || null;
    const yy = String((p.year || 0) % 100).padStart(2, '0');
    // mã lớp kiểu HT-2511: tháng mở lớp khác tháng chốt điểm thì ghi rõ để khỏi hiểu nhầm
    const opened = (r, m) => { const x = /-(\d{2})(\d{2})(?:\D|$)/.exec(r.id || ''); return x && (x[1] !== yy || Number(x[2]) !== m) ? ' (mở T' + Number(x[2]) + '/20' + x[1] + ')' : ''; };
    const SRC = TABS.length ? TABS.map(t => t.src) : [ind];
    const mkBars = (src, ti) => {
      const MS = {}; (src.months || []).forEach(mo => { MS[mo.m] = mo; });
      const get = m => MS[m] || { m, cls: [] };
      const top = Math.max(1, ...months.map(mo => aggClasses(get(mo.m).cls).hv));
      return months.map(mo0 => {
        const mo = get(mo0.m), a = aggClasses(mo.cls);
        const lines = mo.cls.slice().sort((x, y) => y.hv - x.hv).slice(0, 8).map(r => '• ' + r.id + opened(r, mo.m) + ': ' + fmt(r.hv) + ' HV' + (r.score != null ? ' · điểm ' + fmt(r.score) + '%' : ''));
        if (mo.cls.length > 8) lines.push('… và ' + (mo.cls.length - 8) + ' lớp khác');
        const nt = !a.hv && MN ? String(MN[mo.m] || MN['*'] || '').split('|') : null;
        const stk = h('div', { class: 'stk', style: `transition-delay:${350 + mo.m * 45}ms` }, a.hv ? Object.keys(a.bySeries).sort().map(k => h('div', { class: 'seg', 'data-s': k, style: `height:${(200 * a.bySeries[k] / top).toFixed(1)}px;background:${color(TABS.length ? ti : Number(k))}` })) : []);
        const who = TABS.length ? ' · ' + TABS[ti].label : '';
        return h('div', { class: 'yd-ib' + (a.hv ? '' : ' none') + (nt && nt[0] ? ' noted' : ''), 'data-m': mo.m,
          'data-tip': a.hv ? 'Tháng ' + mo.m + who + ' · ' + fmt(a.hv) + ' HV · ' + fmt(a.classes) + ' lớp\n' + lines.join('\n') + (lines.some(l => l.includes('(mở T')) ? '\nCột tính theo tháng chốt điểm đóng khóa.' : '') : 'Tháng ' + mo.m + who + ': ' + (nt && nt[0] ? (nt[1] || nt[0]) : 'chưa có lớp') },
          [a.hv ? h('div', { class: 'v' }, fmt(a.hv)) : nt && nt[0] ? h('div', { class: 'nt' }, nt[0]) : null, stk, h('span', { class: 'ml' }, 'T' + mo.m)]);
      });
    };
    const BARS = SRC.map(mkBars);
    const charts = BARS.map((bs, i) => { const c = h('div', { class: 'yd-ichart', style: `grid-template-columns:repeat(${Math.max(months.length, 1)},1fr)` }, bs); if (i) c.hidden = true; return c; });
    let bars = BARS[0];
    const legend = !TABS.length && SER.length > 1 ? h('div', { class: 'yd-ileg' }, SER.map((l, i) => h('span', null, [h('i', { style: 'background:' + color(i) }), l]))) : null;
    // ô số nhỏ
    const ST = [['classes', 'Lớp', 0, ''], ['hv', 'Học viên', 0, ''], ['score', 'Điểm TB', 1, '%'], ['pass', 'Tỷ lệ đạt', 1, '%'], ['csat', 'Hài lòng', 1, '']];
    const cells = ST.map(st => { const b = h('b'); const box = h('div', { class: 'm yd-hot' }, [b, h('span', null, st[1])]); return { st, b, box }; });
    let curM = 'all';
    function apply(m) {
      curM = m;
      const D = DATA[cur], src = D.src;
      const a = m === 'all' ? D.all : (D.MA[m] || aggClasses([]));
      BARS.forEach(bs => bs.forEach(b => { const bm = Number(b.getAttribute('data-m')); b.classList.toggle('dim', m !== 'all' && bm !== m); b.classList.toggle('sel', bm === m); }));
      const scope = m === 'all' ? (P(p) ? 'cả kỳ' : 'cả năm') : 'tháng ' + m;
      const ser = TABS.length ? '' : Object.keys(a.bySeries).map(k => (SER[k] || '') + ' ' + fmt(a.bySeries[k])).join(' · ');
      const val = { classes: a.classes, hv: a.hv, score: a.score, pass: a.hv ? 100 * a.passed / a.hv : null, csat: a.csat };
      const tip = {
        classes: fmt(a.classes) + ' lớp đóng khóa trong ' + scope,
        hv: (ser ? fmt(a.hv) + ' lượt học viên\n' + ser : fmt(a.hv) + ' lượt học viên'),
        score: a.score == null ? 'Chưa có điểm kiểm tra trong báo cáo' : 'Điểm bài kiểm tra cuối khóa, trung bình theo số học viên',
        pass: fmt(a.passed) + ' / ' + fmt(a.hv) + ' HV đạt' + (a.retake ? '\n' + fmt(a.retake) + ' HV đạt ở lần thi lại' : ''),
        csat: a.csat ? (a.n ? fmt(a.n) + ' phản hồi khảo sát · thang 5' + (TABS.length ? '\nKhảo sát chung cả lớp, chưa tách theo tuyến' : '') : 'Theo báo cáo đóng khóa · thang 5') : src.overlay ? 'Khảo sát chưa tách riêng học viên Tái ký' : 'Khóa học trên E-Learning chưa có khảo sát' };
      const who = TABS.length ? TABS[cur].label + ' · ' : '';
      cells.forEach(c => { setStat(c.b, val[c.st[0]], c.st[2], c.st[3]); c.box.setAttribute('data-tip', who + c.st[1] + ' · ' + scope + '\n' + tip[c.st[0]]); });
      runCounts(statsBox, true);
    }
    const statsBox = h('div', { class: 'yd-ms' }, cells.map(c => c.box));
    const sel = h('select', { class: 'yd-sel', 'aria-label': 'Lọc theo tháng' }, [h('option', { value: 'all' }, P(p) ? 'Cả kỳ' : 'Cả năm'),
      ...months.filter(mo => MA[mo.m].hv).map(mo => h('option', { value: mo.m }, 'Tháng ' + mo.m))]);
    sel.addEventListener('change', () => apply(sel.value === 'all' ? 'all' : Number(sel.value)));
    BARS.forEach(bs => bs.forEach(b => b.addEventListener('click', () => {
      const bm = Number(b.getAttribute('data-m')); if (!(DATA[cur].MA[bm] || {}).hv) return;
      const v = sel.value === String(bm) ? 'all' : String(bm); sel.value = v; apply(v === 'all' ? 'all' : bm);
    })));
    apply('all');
    const stTitle = h('span', null, TABS.length ? 'Thống kê · ' + TABS[0].label : 'Thống kê chi tiết');
    const left = h('div', { class: 'yd-card yd-noclick' }, [h('div', { class: 'yd-ct' }, [stTitle, sel]), ...charts, legend, statsBox]);
    // nhận xét: lấy từ narrative.insights (sửa được), không có thì tự rút từ số liệu
    const GL = { good: '✓', info: 'i', warn: '!', plan: '→', voice: '“' };
    const insList = key => {
      const NI = p.narrative && p.narrative.insights && p.narrative.insights[key];
      return (NI || []).map((x, i) => [x.kind || 'info', T('strong', '', p, `narrative.insights.${key}.${i}.title`), T('p', '', p, `narrative.insights.${key}.${i}.text`),
        x.quote ? T('q', 'yd-q', p, `narrative.insights.${key}.${i}.quote`) : null]);
    };
    const insBox = (items, hid) => {
      // nhận xét dài: thu gọn khoảng cách / cỡ chữ cho vừa slide
      const len = items.reduce((n, x) => n + x.slice(1).reduce((m, e) => m + ((e && e.textContent) || '').length, 0), 0);
      const b = h('div', { class: 'yd-ins' + (len > 1150 ? ' dense dense2' : len > 750 || (items.length >= 5 && items.filter(x => x[3]).length >= 3) ? ' dense' : '') }, items.map((x, i) => A(h('div', { class: 'yd-in1 ' + x[0] }, [h('span', { class: 'g' }, GL[x[0]] || 'i'), h('div', null, [x[1], x[2], x[3] || null])]), 4 + i * .6))); if (hid) b.hidden = true; return b; };
    if (TABS.length) {
      const boxes = TABS.map((t, i) => insBox(insList(t.ins || t.key), i > 0));
      const btns = TABS.map((t, i) => h('button', { type: 'button', class: 'yd-noclick' + (i ? '' : ' on') }, t.label));
      const pick = i => {
        cur = i; btns.forEach((b, j) => b.classList.toggle('on', j === i)); boxes.forEach((b, j) => { b.hidden = j !== i; });
        stTitle.textContent = 'Thống kê · ' + TABS[i].label;
        bars = BARS[i]; charts.forEach((c, j) => { c.hidden = j !== i; });
        apply(curM);
      };
      btns.forEach((b, i) => b.addEventListener('click', e => { e.stopPropagation(); pick(i); }));
      const right = h('div', { class: 'yd-card yd-noclick' }, [h('div', { class: 'yd-ct' }, [h('span', null, 'Phân tích & nhận xét'), h('div', { class: 'yd-tabs' }, btns)]), ...boxes]);
      pick(0);
      return h('section', { class: 'yd-slide yd-in' }, [A(hd, 0), h('div', { class: 'yd-ig' }, [A(left, 2), A(right, 3)])]);
    }
    let items = insList(ind.key);
    if (!items.length) {
      const all = DATA[0].all;
      const pk = months.slice().sort((a, b) => MA[b.m].hv - MA[a.m].hv)[0];
      const auto = [];
      if (pk && MA[pk.m].hv) auto.push(['info', 'Tháng đông nhất', 'Tháng ' + pk.m + ': ' + fmt(MA[pk.m].hv) + ' HV · ' + fmt(MA[pk.m].classes) + ' lớp.']);
      auto.push(['good', 'Kết quả', 'Đạt ' + pct(all.passed, all.hv) + (all.score != null ? ' · điểm TB ' + fmt(all.score, 1) + '%' : '') + '.']);
      if (all.retake) auto.push(['warn', 'Thi lại', fmt(all.retake) + ' HV đạt ở lần thi lại.']);
      if (all.csat) auto.push(['good', 'Hài lòng', fmt(all.csat, 1) + '/5.']);
      items = auto.map(x => [x[0], h('strong', null, x[1]), h('p', null, x[2])]);
    }
    const right = h('div', { class: 'yd-card' }, [h('div', { class: 'yd-ct' }, h('span', null, 'Phân tích & nhận xét')), insBox(items)]);
    return h('section', { class: 'yd-slide yd-in' }, [A(hd, 0), h('div', { class: 'yd-ig' }, [A(left, 2), A(right, 3)])]);
  }
  function slideIndustries(p, only) {
    const inTab = new Set((p.industries || []).flatMap(i => (i.tabs || []).map(t => t.key)));
    const L = (p.industries || []).filter(ind => !inTab.has(ind.key) && (ind.months || []).some(mo => mo.cls.length) && (!only || only(ind)));
    const base = NO;
    return L.map((ind, i) => { NO = base + i; ANI = 0; return slideIndustry(p, ind); });
  }
  // cột chữ: công việc / hoạt động / kế hoạch
  function slideCols(p, path, label, title, hk) {
    const L = getPath(p, path) || [];
    return h('section', { class: 'yd-slide' }, [...head(0, label, p, hk ? hp(p, hk) : null, title),
      h('div', { class: 'yd-cols', style: `grid-template-columns:repeat(${Math.max(L.length, 1)},1fr)` }, L.map((c, i) => A(h('div', { class: 'yd-card yd-hot' }, [
        h('h3', null, [h('i', null, String(i + 1).padStart(2, '0')), T('span', '', p, `${path}.${i}.title`)]),
        c.text !== undefined ? T('p', 'yd-cl', p, `${path}.${i}.text`) : null,
        h('ul', null, (c.points || []).map((_, j) => T('li', '', p, `${path}.${i}.points.${j}`)))]), 2 + i)))]);
  }
  const slideWork = p => slideCols(p, 'narrative.work', 'Công việc hằng ngày', 'Hoạt động hiện tại', 'work');
  const slideActivities = p => slideCols(p, 'narrative.activities', 'Hoạt động trong năm', 'Giảng dạy · học hỏi · nâng cấp · cải thiện');
  const slidePlanCols = p => slideCols(p, 'narrative.planCols', 'Kế hoạch ' + ((p.year || 0) + 1), 'Năm tới: giảng dạy · học hỏi · nâng cấp');
  function slidePlatform(p) {
    const L = (p.narrative && p.narrative.platform) || [];
    return h('section', { class: 'yd-slide' }, [...head(0, 'Thay đổi trải nghiệm học tập', p, hp(p, 'platform'), 'Thay đổi và nâng cấp khóa học'),
      h('div', { class: 'yd-pf' }, [h('div', { class: 'ln' }, h('i')), ...L.map((x, i) => A(h('div', { class: 'st' }, [
        T('div', 'dot', p, `narrative.platform.${i}.when`), T('h3', '', p, `narrative.platform.${i}.title`), (x.points || []).length ? h('ul', null, x.points.map((_, j) => T('li', '', p, `narrative.platform.${i}.points.${j}`))) : T('p', '', p, `narrative.platform.${i}.text`),
        x.result ? h('div', { class: 'res yd-hot' }, [h('span', null, 'Kết quả'), T('div', '', p, `narrative.platform.${i}.result`)]) : null]), 2 + i * 1.5))])]);
  }
  // bảng trước / sau: hàng = chỉ số, cột = giai đoạn; nhãn ▲▼ so với giai đoạn trước
  function phaseTable(PH, rows) {
    const cells = [h('div', { class: 'hd' }, [h('b', null, 'Chỉ số'), h('span', null, 'theo giai đoạn')]),
      ...PH.map(x => h('div', { class: 'hd' }, [h('b', null, x.label), h('span', null, x.name)]))];
    rows.forEach(r => {
      const vals = PH.map(x => typeof r.get === 'function' ? r.get(x) : x[r.key]);
      if (vals.every(v => v == null)) return;
      const rw = h('div', { class: 'rw yd-hot', 'data-tip': r.tip || null }, [h('div', { class: 'k' }, r.label), ...vals.map((v, i) => {
        const kids = [h('b', null, v == null ? '–' : count(v, r.dec, r.suf))];
        if (r.small) { const sm = r.small(PH[i]); if (sm) kids.push(h('small', null, sm)); }
        const pv = vals[i - 1];
        if (i && v != null && pv != null) {
          const d = v - pv, z = Math.abs(d) < Math.pow(10, -r.dec) / 2;
          const good = r.dir === 'up' ? d > 0 : r.dir === 'down' ? d < 0 : null;
          kids.push(h('span', { class: 'yd-d ' + (z || good === null ? '' : good ? 'better' : 'worse') }, z ? '=' : (d > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(d), r.dec)));
        }
        return h('div', { class: 'c' }, kids);
      })]);
      cells.push(rw);
    });
    return h('div', { class: 'yd-ph' }, cells);
  }
  const lowAvg = x => { const v = [x.B1low, x.B2low, x.B3low].filter(y => y != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const PH_BASE = [
    { label: 'Số lớp', key: 'classes', dec: 0 },
    { label: 'Lượt học viên', key: 'hv', dec: 0 },
    { label: 'HV mỗi lớp', key: 'perClass', dec: 1, tip: 'Lớp ít người thì tỷ lệ % dễ lên xuống, nên chỉ xem là xu hướng.' },
    { label: 'Tỷ lệ đạt', key: 'pass', dec: 1, suf: '%', dir: 'up' }];
  const CSAT_ROW = { label: 'Hài lòng chung', key: 'overall', dec: 1, dir: 'up', small: x => x.n ? x.n + ' phản hồi' : '', tip: 'Điểm khảo sát cuối khóa, thang 5, trung bình theo số phản hồi.' };
  function slidePhaseSpcb(p) {
    const PH = (p.phases && p.phases.SPCB) || [];
    const rows = PH_BASE.concat([
      { label: 'Quiz Buổi 1', key: 'B1', dec: 1, suf: '%', dir: 'up' }, { label: 'Quiz Buổi 2', key: 'B2', dec: 1, suf: '%', dir: 'up' }, { label: 'Quiz Buổi 3', key: 'B3', dec: 1, suf: '%', dir: 'up' },
      { label: 'HV dưới 80% (TB 3 buổi)', get: lowAvg, dec: 1, suf: '%', dir: 'down', tip: 'Tỷ lệ học viên có điểm quiz buổi dưới 80%, trung bình Buổi 1–3.' },
      CSAT_ROW, { label: 'Tài liệu – nền tảng', key: 'material', dec: 1, dir: 'up' }]);
    const notes = (p.narrative && p.narrative.phaseNotes && p.narrative.phaseNotes.SPCB) || [];
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Trước / sau chuyển nền tảng · SPCB', p, null, 'Kết quả SPCB qua ba giai đoạn'),
      A(phaseTable(PH, rows), 2), notes.length ? A(h('div', { class: 'yd-pn' }, notes.map((_, i) => T('div', '', p, `narrative.phaseNotes.SPCB.${i}`))), 3) : null]);
  }
  function slidePhaseKv1Tax(p) {
    const ph = p.phases || {};
    const block = (key, title, rows) => {
      const notes = (p.narrative && p.narrative.phaseNotes && p.narrative.phaseNotes[key]) || [];
      return h('div', null, [h('h3', null, title), phaseTable(ph[key] || [], rows), notes.length ? h('div', { class: 'yd-pn' }, notes.map((_, i) => T('div', '', p, `narrative.phaseNotes.${key}.${i}`))) : null]);
    };
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Trước / sau chuyển nền tảng · KV1 & HĐĐT', p, null, 'KV1 và Hóa đơn điện tử'),
      A(h('div', { class: 'yd-ph2' }, [block('KV1', 'KV1 nâng cao · E-Learning', PH_BASE), block('TAX', 'Hóa đơn điện tử · tôi đứng lớp', [PH_BASE[0], PH_BASE[1], PH_BASE[3], CSAT_ROW])]), 2)]);
  }
  function flip(frames) {
    const dots = frames.map((_, k) => h('i', { class: k ? '' : 'on' }));
    const box = h('div', { class: 'yd-flip yd-noclick' }, [...frames, h('div', { class: 'yd-dots' }, dots), h('span', { class: 'yd-play' }, '▶ Rê chuột để xem demo')]);
    let k = 0, tm = null;
    const show = n => { k = n; frames.forEach((f, j) => f.classList.toggle('on', j === k)); dots.forEach((d, j) => d.classList.toggle('on', j === k)); };
    box.addEventListener('mouseenter', () => { box.classList.add('playing'); clearInterval(tm); show((k + 1) % frames.length); tm = setInterval(() => show((k + 1) % frames.length), 1300); });
    box.addEventListener('mouseleave', () => { box.classList.remove('playing'); clearInterval(tm); tm = null; show(0); });
    return box;
  }
  function slideToolsAI(p) {
    const L = (p.narrative && p.narrative.tools) || [];
    const shots = p.shots || {};
    const groups = [];
    L.forEach((t, i) => { const g = t.group || ''; let G = groups.find(x => x.g === g); if (!G) groups.push(G = { g, idx: [] }); G.idx.push(i); });
    const base = NO;
    return groups.map((G, gi) => {
      NO = base + gi; ANI = 0;
      const cards = G.idx.map((i, k) => {
        const t = L[i];
        // ảnh: id = ảnh tĩnh; mảng id = chuỗi khung hình, rê chuột vào thì tự chạy demo
        const imgs = (t.imgs || []).map(id => Array.isArray(id) ? id.filter(x => shots[x]) : id).filter(id => Array.isArray(id) ? id.length : shots[id]);
        const im = (id, cls) => h('img', { src: shots[id], alt: t.title || '', class: 'yd-noclick' + (cls ? ' ' + cls : ''), 'data-zoom': '1' });
        const pics = imgs.length ? h('div', { class: 'yd-shots n' + imgs.length }, imgs.map(id => Array.isArray(id) && id.length > 1 ? flip(id.map((x, k) => im(x, k ? '' : 'on'))) : im(Array.isArray(id) ? id[0] : id))) : null;
        const links = (t.links || []).filter(l => /^https:\/\//.test(l.url || ''));
        return A(h('div', { class: 'yd-card yd-tc' }, [pics,
          h('div', { class: 'bd' }, [T('span', 'yd-tag', p, `narrative.tools.${i}.tag`), T('h3', '', p, `narrative.tools.${i}.title`),
            t.text !== undefined ? T('p', '', p, `narrative.tools.${i}.text`) : null,
            t.metric ? h('div', { class: 'yd-met' }, [T('b', '', p, `narrative.tools.${i}.metric`), T('span', '', p, `narrative.tools.${i}.metricLabel`)]) : null,
            (t.points || []).length ? h('ul', null, t.points.map((_, j) => T('li', '', p, `narrative.tools.${i}.points.${j}`))) : null,
            links.length ? h('div', { class: 'lk' }, links.map(l => h('a', { href: l.url, target: '_blank', rel: 'noopener', class: 'yd-noclick' }, (l.label || 'Mở') + ' ↗'))) : null])]), 2 + k);
      });
      return h('section', { class: 'yd-slide' }, [...head(0, G.g ? 'Ứng dụng AI · ' + G.g : 'Ứng dụng AI', p, null, ((ht => ht && ht !== 'Công cụ AI' ? ht : 'Công cụ AI' + (G.g ? ' ' + G.g.toLowerCase() : ''))(getPath(p, 'narrative.heads.tools')))),
        h('div', { class: 'yd-tg c' + Math.min(G.idx.length, 3) }, cards)]);
    });
  }
  // lời học viên tự viết trong khảo sát
  function slideVoice(p) {
    const V = NR(p, 'voice');
    if (!V || !V.length) return [];
    const col = (v, i) => A(h('div', { class: 'yd-card yd-vc' }, [
      h('div', { class: 'vh' }, [T('h3', '', p, `narrative.voice.${i}.course`), h('span', null, fmt(v.n) + ' ý kiến có nội dung / ' + fmt(v.total) + ' phiếu')]),
      v.praise ? h('div', { class: 'pr yd-hot', 'data-tip': 'Ý kiến có các từ như dễ hiểu, rõ ràng, chi tiết, nhiệt tình, hữu ích…' }, [
        h('b', null, count(v.praise.n, 0)), h('span', null, 'ý kiến khen'), T('q', 'yd-q', p, `narrative.voice.${i}.praise.quote`)]) : null,
      ...(v.themes || []).map((t, j) => h('div', { class: 'th yd-hot' }, [h('b', null, count(t.n, 0)),
        h('div', null, [T('strong', '', p, `narrative.voice.${i}.themes.${j}.title`),
          t.quote ? T('q', 'yd-q', p, `narrative.voice.${i}.themes.${j}.quote`) : null])]))]), 2 + i);
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Khảo sát cuối khóa · ý kiến tự viết', p, hp(p, 'voice'), 'Học viên nói gì'),
      h('div', { class: 'yd-voice' }, V.map(col))]);
  }

  // ---- bài review cuối năm: tiêu đề là câu kết luận (narrative.heads.*, sửa được)
  const hp = (p, key) => (p.narrative && p.narrative.heads && p.narrative.heads[key] != null ? 'narrative.heads.' + key : null);
  const NR = (p, k) => (p.narrative && p.narrative[k]) || null;
  function slideSummary(p) {
    const S = NR(p, 'summary');
    if (!S) return [];
    const win = (i) => A(h('div', { class: 'yd-card yd-hot yd-win' }, [h('span', { class: 'n' }, String(i + 1).padStart(2, '0')),
      T('h3', '', p, `narrative.summary.wins.${i}.title`), T('p', '', p, `narrative.summary.wins.${i}.text`)]), 2 + i);
    const box = (k, cls, tag) => S[k] ? A(h('div', { class: 'yd-card yd-hot yd-sbox ' + cls }, [h('span', { class: 'yd-tag' }, tag),
      T('h3', '', p, `narrative.summary.${k}.title`), T('p', '', p, `narrative.summary.${k}.text`)]), 6) : null;
    return h('section', { class: 'yd-slide' }, [...head(0, 'Tóm tắt năm', p, hp(p, 'summary'), 'Năm qua trong một trang'),
      h('div', { class: 'yd-wins' }, (S.wins || []).map((_, i) => win(i))),
      h('div', { class: 'yd-two' }, [box('gap', 'gap', 'Chưa tốt'), box('ask', 'ask', 'Cần hỗ trợ')])]);
  }
  function goalStatus(target, v) {
    const m = String(target || '').replace(/\s/g, '').match(/(≥|>=|>|≤|<=|<)?(\d+(?:[.,]\d+)?)/);
    if (!m || v == null) return ['wait', 'Chờ mục tiêu'];
    const n = parseFloat(m[2].replace(',', '.')), lower = /≤|<=|</.test(m[1] || '');
    const ok = lower ? v <= n : v >= n;
    if (!ok) return ['miss', '▽ Chưa đạt'];
    return !lower && n && (v - n) / n >= 0.02 ? ['over', '▲ Vượt'] : ['ok', '✓ Đạt'];
  }
  function slideGoals(p) {
    const G = NR(p, 'goals');
    if (!G) return [];
    const rows = G.map((g, i) => {
      const tgt = T('span', 'tg', p, `narrative.goals.${i}.target`);
      const chip = h('span', { class: 'yd-st' });
      const upd = () => { const st = goalStatus(tgt.textContent, g.v); chip.className = 'yd-st ' + st[0]; chip.textContent = st[1]; };
      tgt.addEventListener('input', upd); upd();
      return A(h('div', { class: 'rw yd-hot' }, [T('div', 'k', p, `narrative.goals.${i}.name`), h('div', null, tgt), h('div', { class: 'act' }, g.actual), h('div', null, chip)]), 3 + i * .5);
    });
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Mục tiêu và thực tế', p, hp(p, 'goals'), 'Mục tiêu đầu năm và kết quả'),
      A(h('p', { class: 'yd-lead yd-ehint', style: 'font-size:19px;margin-top:10px' }, 'Nhấn E rồi điền cột Mục tiêu, ví dụ ≥ 95% hoặc ≥ 4,8. Cột Kết quả sẽ tự chấm.'), 2),
      h('div', { class: 'yd-goals' }, [h('div', { class: 'rw hd' }, [h('div', null, 'Chỉ số'), h('div', null, 'Mục tiêu'), h('div', null, 'Thực tế'), h('div', null, 'Kết quả')]), ...rows])]);
  }
  function slideElearning(p) {
    const L = (p.industries || []).filter(i => i.mode === 'E-Learning' && i.months.some(m => m.cls.length));
    if (!L.length) return [];
    const cards = L.map((ind, k) => {
      const all = aggClasses(ind.months.flatMap(m => m.cls));
      const pre = aggClasses(ind.months.filter(m => m.m < 9).flatMap(m => m.cls)), post = aggClasses(ind.months.filter(m => m.m >= 9).flatMap(m => m.cls));
      const MA = ind.months.map(m => [m.m, m.cls.reduce((s, r) => s + r.hv, 0)]), mx = Math.max(1, ...MA.map(x => x[1]));
      const col = COURSE_COLOR[(ind.groups || [ind.key])[0]] || '#0877B7';
      const spark = h('div', { class: 'yd-spark' }, MA.map(x => h('i', { style: `height:${Math.max(2, 46 * x[1] / mx).toFixed(0)}px;background:${x[1] ? col : '#D3E6F2'}`, 'data-tip': 'Tháng ' + x[0] + ': ' + fmt(x[1]) + ' HV' })));
      return A(h('div', { class: 'yd-card yd-hot yd-el' }, [h('div', { class: 'top' }, [h('i', { style: 'background:' + col }), h('b', null, ind.label)]),
        h('div', { class: 'big' }, [count(all.hv), h('small', null, ' lượt HV · ' + fmt(all.classes) + ' lớp')]),
        h('div', { class: 'kv' }, [h('span', null, ['Đạt ', h('b', null, pct(all.passed, all.hv))]), h('span', null, ['Điểm TB ', h('b', null, all.score == null ? '–' : fmt(all.score, 1) + '%')]), h('span', null, ['Thi lại ', h('b', null, fmt(all.retake))])]),
        pre.score != null && post.score != null ? h('div', { class: 'yd-d ' + (post.score >= pre.score ? 'better' : 'worse') }, 'Điểm TB: trước T9 ' + fmt(pre.score, 1) + '%, từ T9 ' + fmt(post.score, 1) + '%') : null,
        spark]), 2 + k);
    });
    const notes = NR(p, 'elearning') || [];
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Khóa E-Learning tôi vận hành', p, hp(p, 'elearning'), 'Các khóa E-Learning'),
      h('div', { class: 'yd-els', style: `grid-template-columns:repeat(${L.length},1fr)` }, cards),
      notes.length ? A(h('div', { class: 'yd-pn' }, notes.map((_, i) => T('div', '', p, `narrative.elearning.${i}`))), 7) : null]);
  }
  function slideLearnGaps(p) {
    const Ld = NR(p, 'learned'), Gp = NR(p, 'gaps');
    if (!Ld && !Gp) return [];
    if (!Gp) {
      // chỉ còn "Học được": mỗi ý một thẻ, phần trước dấu ":" là tiêu đề
      const L = (Ld || []).map((t, i) => [i, String(t)]).filter(x => x[1].trim());
      return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Học hỏi & cải thiện', p, hp(p, 'learnGaps'), 'Học được gì'),
        h('div', { class: 'yd-lo', style: `grid-template-columns:repeat(${Math.min(Math.max(L.length, 1), 3)},1fr)` }, L.map(([i, t], k) => {
          const c = t.indexOf(':'), has = c > 0 && c < 90;
          const P_ = `narrative.learned.${i}`;
          return A(h('div', { class: 'yd-card yd-hot' }, [h('span', { class: 'n' }, String(k + 1).padStart(2, '0')),
            ...(has ? [h('h3', { 'data-path': P_, 'data-split': 'h' }, t.slice(0, c).trim()), h('p', { 'data-path': P_, class: 'tx', 'data-split': 'b' }, t.slice(c + 1).trim())] : [T('p', 'tx', p, P_)])]), 2 + k * .6);
        }))]);
    }
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Học hỏi & cải thiện', p, hp(p, 'learnGaps'), 'Học được gì, chỗ nào chưa tốt'),
      h('div', { class: 'yd-lg' }, [
        A(h('div', { class: 'yd-card' }, [h('h3', null, 'Học được'), h('ul', { class: 'ok' }, (Ld || []).map((_, i) => T('li', '', p, `narrative.learned.${i}`)))]), 2),
        A(h('div', { class: 'yd-card' }, [h('h3', null, 'Chưa tốt và cách xử lý'), h('div', { class: 'gl' }, (Gp || []).map((_, i) => h('div', { class: 'g yd-hot' }, [T('b', '', p, `narrative.gaps.${i}.title`), T('p', '', p, `narrative.gaps.${i}.text`), Gp[i].fix ? h('p', { class: 'fx' }, [h('span', null, 'Xử lý: '), T('span', '', p, `narrative.gaps.${i}.fix`)]) : null])))]), 3)])]);
  }
  function slidePlanGoals(p) {
    const PL = NR(p, 'planList');
    if (PL) return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Kế hoạch ' + ((p.year || 0) + 1), p, hp(p, 'plan'), 'Năm tới'),
      h('ul', { class: 'yd-pl' }, PL.map((_, i) => A(T('li', 'yd-hot', p, `narrative.planList.${i}`), 2 + i * .6)))]);
    const L = NR(p, 'planGoals');
    if (!L) return slidePlanCols(p);
    let last = null;
    const rows = L.map((x, i) => {
      const first = x.group !== last; last = x.group;
      return A(h('div', { class: 'rw yd-hot' + (first ? ' first' : '') }, [h('div', { class: 'grp' }, first ? T('span', 'yd-tag', p, `narrative.planGoals.${i}.group`) : ''),
        T('div', 'gl', p, `narrative.planGoals.${i}.goal`), T('div', 'mt', p, `narrative.planGoals.${i}.metric`), T('div', 'wh', p, `narrative.planGoals.${i}.when`)]), 2 + i * .4);
    });
    return h('section', { class: 'yd-slide yd-ov' }, [...head(0, 'Kế hoạch ' + ((p.year || 0) + 1), p, hp(p, 'plan'), 'Năm tới tôi tập trung vào'),
      h('div', { class: 'yd-pg' }, [h('div', { class: 'rw hd' }, [h('div', null, 'Nhóm'), h('div', null, 'Mục tiêu'), h('div', null, 'Đo bằng'), h('div', null, 'Mốc')]), ...rows])]);
  }
  function slideAsks(p) {
    const L = NR(p, 'asks');
    if (!L) return [];
    return h('section', { class: 'yd-slide' }, [...head(0, 'Đề xuất', p, hp(p, 'asks'), 'Để làm được, tôi cần hỗ trợ'),
      h('div', { class: 'yd-grid c2' }, L.map((x, i) => A(h('div', { class: 'yd-card yd-hot yd-imp' }, [h('div', { class: 'n' }, String(i + 1).padStart(2, '0')),
        h('div', null, [T('h3', '', p, `narrative.asks.${i}.title`, { style: 'margin:0' }), T('p', '', p, `narrative.asks.${i}.text`)])]), 2 + i)))]);
  }
  function slideAppendix(p) {
    return h('section', { class: 'yd-slide yd-cover' }, [h('div', { class: 'yd-melt' }, [h('i'), h('i'), h('i')]),
      A(h('div', { class: 'yd-eyebrow', style: 'position:relative' }, 'Phụ lục'), 0),
      A(h('h2', { class: 'yd-title', style: 'position:relative' }, 'Số liệu chi tiết'), 1),
      A(h('p', { class: 'yd-lead', style: 'position:relative' }, 'Bảng trước và sau từng giai đoạn, chi tiết từng khóa E-Learning, toàn cảnh hoạt động và hành trình học AI.'), 2)]);
  }

  const P = p => !!p && p.mode === 'period';
  const slideDirect = p => slideIndustries(p, i => i.mode !== 'E-Learning');
  const slideElDetails = p => slideIndustries(p, i => i.mode === 'E-Learning');
  const TEACH_SLIDES = [slideCover, slideSummary, slideGoals, slideOverview, slideIndustries, slideVoice, slidePlatform, slideToolsAI, slideWork, slideLearnGaps, slidePlanGoals, slideAsks, slideEnd];
  const PERIOD_SLIDES = [slideCover, slideOverview, slideIndustries, slideNotes, slideEndPeriod];
  const SLIDES = [slideCover, slideNumbers, slideMonthly, slideGroups, slideSurvey, slideDaily, slideTimeline, slideAchieve, slideLearn, slideImprove, slidePlan, slideEnd];

  // ------------------------------------------------------------------ đếm số chạy
  function runCounts(slide, quick) {
    slide.querySelectorAll('.yd-count').forEach(el => {
      const to = Number(el.getAttribute('data-count')) || 0, dec = Number(el.getAttribute('data-dec')) || 0, suf = el.getAttribute('data-suffix') || '';
      const t0 = performance.now() + (quick ? 0 : 300), dur = quick ? 700 : 1400;
      const step = now => {
        const t = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - t, 3);
        el.textContent = fmt(to * e, dec) + suf;
        if (t < 1) requestAnimationFrame(step);
      };
      el.textContent = fmt(0, dec) + suf;
      requestAnimationFrame(step);
    });
  }

  // ------------------------------------------------------------------ dựng bộ slide
  function mount(container, pack, opts) {
    opts = opts || {};
    if (!document.getElementById('yd-style')) document.head.appendChild(h('style', { id: 'yd-style' }, CSS));
    container.textContent = '';
    const root = h('div', { class: 'yd-root', tabindex: '0' });
    const stage = h('div', { class: 'yd-stage' });
    const list = P(pack) ? PERIOD_SLIDES : Array.isArray(pack.industries) && pack.industries.length ? TEACH_SLIDES : SLIDES;
    const slides = [];
    list.forEach(fn => { ANI = 0; NO = slides.length + 1; [].concat(fn(pack)).forEach(sl => slides.push(sl)); });
    NO = 0;
    const sign = pack.meta && pack.meta.sign;
    if (sign) slides.forEach((sl, i) => { if (i) sl.appendChild(h('div', { class: 'yd-sign' }, String(sign))); });
    slides.forEach(sl => stage.appendChild(sl));
    const bar = h('div', { class: 'yd-bar' }, h('i'));
    stage.appendChild(bar);
    const msg = h('div', { class: 'yd-msg' });
    const cnt = h('span', { class: 'cnt' });
    const btn = (label, title, fn) => { const b = h('button', { type: 'button', title }, label); b.addEventListener('click', e => { e.stopPropagation(); fn(b); }); return b; };
    let idx = 0, editing = false, editBtn = null;
    const present = !!opts.present; // bản xuất gửi người xem: không thanh công cụ, không sửa chữ
    if (present) root.classList.add('present');
    const tools = present ? null : h('div', { class: 'yd-tools' }, [
      btn('←', 'Slide trước (←)', () => go(idx - 1)), cnt, btn('→', 'Slide sau (→)', () => go(idx + 1)), h('span', { class: 'sep' }),
      opts.onChange ? (editBtn = btn('Sửa chữ', 'Sửa chữ trên slide (E)', () => toggleEdit())) : null,
      btn('Toàn màn hình', 'Toàn màn hình (F)', () => fullscreen()),
      btn('In PDF', 'In / lưu PDF (P)', () => window.print()),
      btn('Xuất HTML', 'Tải 1 file HTML có hiệu ứng để gửi người xem (không có thanh công cụ)', () => downloadHtml(pack, flash)),
      ...(opts.extraTools || []).map(t => btn(t.label, t.title || t.label, () => t.onClick({ flash, pack }))),
      opts.onClose ? btn('Đóng', 'Đóng trình chiếu (Esc)', () => opts.onClose()) : null]);
    const tip = h('div', { class: 'yd-tip' });
    stage.appendChild(tip);
    root.append(stage, msg); if (tools) root.insertBefore(tools, msg);
    // rê chuột: số trong thẻ chạy lại, chú thích nổi theo con trỏ
    stage.addEventListener('mouseover', e => {
      const hot = e.target.closest && e.target.closest('.yd-hot,.yd-mon');
      if (hot && !hot.contains(e.relatedTarget)) runCounts(hot, true);
    });
    stage.addEventListener('mousemove', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (!t || editing) { tip.classList.remove('show'); return; }
      tip.textContent = t.getAttribute('data-tip');
      const r = stage.getBoundingClientRect(), k = r.width / W;
      let x = (e.clientX - r.left) / k + 18, y = (e.clientY - r.top) / k + 18;
      if (x > W - 440) x -= 460;
      if (y > H - 140) y -= 150;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      tip.classList.add('show');
    });
    stage.addEventListener('mouseleave', () => tip.classList.remove('show'));
    container.appendChild(root);

    function flash(text) { msg.textContent = text; msg.classList.add('show'); clearTimeout(flash.t); flash.t = setTimeout(() => msg.classList.remove('show'), 2600); }
    function fit() {
      const r = root.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H) * 0.96;
      stage.style.transform = `translate(${-W * k / 2}px, ${-H * k / 2}px) scale(${k})`;
    }
    function go(n) {
      n = Math.max(0, Math.min(slides.length - 1, n));
      root.querySelectorAll('.yd-lb').forEach(x => x.remove());
      slides.forEach((sl, i) => { sl.classList.toggle('is-active', i === n); sl.classList.toggle('is-prev', i < n); });
      if (n !== idx || !go.started) runCounts(slides[n]);
      go.started = true; idx = n;
      cnt.textContent = String(n + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      bar.firstChild.style.width = (100 * (n + 1) / slides.length) + '%';
      if (opts.onSlide) opts.onSlide(n);
    }
    function toggleEdit() {
      editing = !editing;
      root.classList.toggle('editing', editing);
      editBtn.classList.toggle('on', editing);
      root.querySelectorAll('[data-path]').forEach(el => { if (editing) el.setAttribute('contenteditable', 'plaintext-only'); else el.removeAttribute('contenteditable'); });
      flash(editing ? 'Đang sửa: bấm vào chữ có viền nét đứt để sửa. Nhấn E (ngoài ô chữ) hoặc nút Sửa chữ để xong.' : 'Đã lưu nội dung trên máy này.');
    }
    function fullscreen() {
      const d = document;
      if (d.fullscreenElement) d.exitFullscreen && d.exitFullscreen();
      else if (root.requestFullscreen) root.requestFullscreen().catch(() => flash('Trình duyệt không cho toàn màn hình.'));
    }
    root.addEventListener('input', e => {
      const el = e.target.closest && e.target.closest('[data-path]');
      if (!el) return;
      const path = el.getAttribute('data-path');
      if (!EDITABLE.test(path)) return;
      const sp = el.getAttribute('data-split'); // ý dạng "Tiêu đề: nội dung" hiển thị tách 2 dòng
      const text = (sp === 'b' ? el.previousElementSibling.textContent + ': ' + el.textContent : sp === 'h' ? el.textContent + ': ' + el.nextElementSibling.textContent : el.textContent).slice(0, 600);
      if (findPersonalData(text)) { flash('Không lưu: nội dung có email / mã nhân viên.'); return; }
      setPath(pack, path, text);
      if (opts.onChange) opts.onChange(pack, path);
    });
    const onKey = e => {
      if (e.target && /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const inText = e.target && e.target.isContentEditable;
      if (inText) { if (e.key === 'Escape') e.target.blur(); return; }
      const k = e.key;
      if (k === 'Escape' && opts.onClose && !document.fullscreenElement) { e.preventDefault(); opts.onClose(); return; }
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); go(idx + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(idx - 1); }
      else if (k === 'Home') go(0);
      else if (k === 'End') go(slides.length - 1);
      else if (k === 'f' || k === 'F') fullscreen();
      else if ((k === 'e' || k === 'E') && !present && editBtn) toggleEdit();
      else if (k === 'p' || k === 'P') window.print();
    };
    document.addEventListener('keydown', onKey);
    // bấm ảnh minh họa: phóng to; bấm lần nữa hoặc Esc để đóng
    let lb = null;
    const closeLb = () => { if (lb) { lb.remove(); lb = null; } };
    stage.addEventListener('click', e => {
      const fb = e.target.closest && e.target.closest('.yd-flip');
      const im = fb ? fb.querySelector('img.on') : e.target.closest && e.target.closest('img[data-zoom]');
      if (!im || editing) return;
      e.stopPropagation(); closeLb();
      lb = h('div', { class: 'yd-lb' }, h('img', { src: im.src, alt: im.alt || '' }));
      lb.addEventListener('click', ev => { ev.stopPropagation(); closeLb(); });
      root.appendChild(lb);
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLb(); });
    stage.addEventListener('click', e => {
      if (editing || (e.target.closest && e.target.closest('[contenteditable],.yd-hot,.yd-mon,.yd-noclick,select'))) return;
      const r = stage.getBoundingClientRect();
      go(e.clientX - r.left > r.width * 0.33 ? idx + 1 : idx - 1);
    });
    let tHide;
    root.addEventListener('mousemove', () => { root.classList.add('show-tools'); clearTimeout(tHide); tHide = setTimeout(() => root.classList.remove('show-tools'), 1800); });
    window.addEventListener('resize', fit);
    fit();
    setTimeout(() => go(Math.max(0, Math.min(slides.length - 1, opts.start || 0))), 60);
    if (present) setTimeout(() => flash('Bấm phím ← → hoặc bấm vào slide để chuyển trang. Phím F để xem toàn màn hình.'), 900);
    root.focus();
    return {
      go, next: () => go(idx + 1), prev: () => go(idx - 1), index: () => idx, count: slides.length, flash,
      destroy() { document.removeEventListener('keydown', onKey); window.removeEventListener('resize', fit); container.textContent = ''; }
    };
  }

  // ------------------------------------------------------------------ lưu trên máy
  function loadSaved(year) {
    try { const raw = localStorage.getItem(STORE(year)); if (!raw) return null; const p = JSON.parse(raw); return validatePack(p).ok ? p : null; } catch (e) { return null; }
  }
  function save(pack) {
    try { localStorage.setItem(STORE(pack.year), JSON.stringify(pack)); return true; } catch (e) { return false; }
  }

  // ------------------------------------------------------------------ xuất 1 file HTML độc lập (có hiệu ứng, không thanh công cụ)
  function exportHtml(pack) {
    if (findPersonalData(pack)) throw new Error('Gói có email / mã nhân viên — không xuất.');
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const title = ((pack.meta && pack.meta.title) || 'Báo cáo') + ((pack.meta && pack.meta.subtitle) ? ' · ' + pack.meta.subtitle : '');
    const src = String(API.SOURCE).replace(/<\/(script)/gi, '<\\/$1');
    const data = JSON.stringify(pack).replace(/</g, '\\u003c');
    return '<!DOCTYPE html>\n<html lang="vi">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>' + esc(title) + '</title>\n' +
      '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">\n' +
      '<style>html,body{margin:0;height:100%;background:#E9EFF3}#deck{position:fixed;inset:0}</style>\n</head>\n<body>\n<div id="deck"></div>\n' +
      '<script>window.YearDeck = (' + src + ')();<\/script>\n' +
      '<script>YearDeck.mount(document.getElementById("deck"), ' + data + ', { present: true });<\/script>\n</body>\n</html>\n';
  }
  function downloadHtml(pack, flash) {
    let html;
    try { html = exportHtml(pack); } catch (e) { flash(e.message); return; }
    const name = ((pack.meta && pack.meta.subtitle && pack.mode === 'period' ? 'bao-cao-' + pack.meta.subtitle : 'bao-cao-giang-day-' + pack.year) || 'bao-cao')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    a.download = name + '.html';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    flash('Đã xuất ' + a.download + '. Mở bằng trình duyệt là trình chiếu được.');
  }

  const API = { exportHtml, goalStatus, KIND, fmt, pct, findPersonalData, validatePack, packFromMaster, packFromItems, monthOf, industriesFrom, aggClasses, TEACH_SLIDE_BASE: TEACH_SLIDES.length - 1, getPath, setPath, mount, loadSaved, save, SLIDE_COUNT: SLIDES.length, DEFAULT_NARRATIVE };
  return API;
});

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
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YearDeck = factory();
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
    const [i, f] = Math.abs(n).toFixed(d).split('.');
    return (n < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : '');
  }
  const pct = (a, b, d) => (b ? fmt(100 * a / b, d === undefined ? 1 : d) + '%' : '–');

  // ------------------------------------------------------------------ kiểm tra gói
  function findPersonalData(obj) {
    const s = typeof obj === 'string' ? obj : JSON.stringify(obj || {});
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
  function yearOf(item) {
    const s = String(item.startDate || item.finishDate || '');
    const m = s.match(/(20\d{2})/);
    return m ? Number(m[1]) : null;
  }
  function packFromMaster(items, year) {
    const all = Array.isArray(items) ? items : [];
    let L = all.filter(i => yearOf(i) === year);
    if (!L.length) L = all.filter(i => yearOf(i) === null);
    const num = v => Math.max(0, Number(v) || 0);
    const sum = (A, k) => A.reduce((s, i) => s + num(i[k]), 0);
    const monthly = [];
    for (let m = 1; m <= 12; m++) {
      const M = L.filter(i => Number(i.month) === m);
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
.yd-root{--ink:#1B2733;--ink2:#3C5263;--muted:#5E7F96;--line:#D5DEE5;--bg:#F4F7F9;--ice:#E3EBF0;--clear:#B9CCD8;--accent:#2F6F8C;--accent2:#5A8299;--sage:#4E8A72;--sand:#A8834A;
  position:fixed;inset:0;background:#E9EFF3;font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink);overflow:hidden;-webkit-font-smoothing:antialiased}
.yd-stage{position:absolute;left:50%;top:50%;width:${W}px;height:${H}px;transform-origin:0 0;background:var(--bg);box-shadow:0 30px 80px -40px rgba(27,39,51,.35);border-radius:6px;overflow:hidden}
.yd-stage::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(94,127,150,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(94,127,150,.06) 1px,transparent 1px);background-size:40px 40px;pointer-events:none}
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
.yd-card{background:rgba(255,255,255,.82);border:1px solid var(--line);border-radius:18px;padding:28px 30px}
.yd-tag{display:inline-block;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);background:rgba(47,111,140,.08);border:1px solid rgba(47,111,140,.16);border-radius:30px;padding:4px 12px}
/* bìa */
.yd-cover{display:flex;flex-direction:column;justify-content:center;padding-left:150px}
.yd-cover .yd-title{font-size:96px;max-width:1200px;letter-spacing:-.035em}
.yd-cover .yd-rule{width:0;height:3px;background:var(--accent);margin:34px 0 26px;transition:width 1.2s cubic-bezier(.16,1,.3,1) .5s}
.yd-cover.is-active .yd-rule{width:220px}
.yd-cover .yd-sub{font-size:26px;color:var(--ink2)}
.yd-cover .yd-period{font-size:18px;color:var(--muted);margin-top:8px}
.yd-lens{position:absolute;right:120px;top:50%;width:360px;height:360px;margin-top:-180px;border-radius:50%;border:2px solid var(--clear);opacity:0;transform:scale(.85);transition:all 1.4s cubic-bezier(.16,1,.3,1) .3s}
.yd-lens::after{content:"";position:absolute;inset:44px;border-radius:50%;border:1px solid var(--line);background:rgba(227,235,240,.5)}
.yd-cover.is-active .yd-lens{opacity:1;transform:none}
/* con số */
.yd-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:56px}
.yd-kpi{padding:32px 30px;border-top:3px solid var(--accent);background:rgba(255,255,255,.82);border-radius:4px 4px 18px 18px;border-left:1px solid var(--line);border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
.yd-kpi b{display:block;font-size:76px;font-weight:650;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.yd-kpi b small{font-size:30px;color:var(--muted);font-weight:500;letter-spacing:0}
.yd-kpi>span{display:block;font-size:19px;color:var(--ink2);margin-top:14px;line-height:1.35}
.yd-kpi.alt{border-top-color:var(--clear)}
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
/* kế hoạch */
.yd-plan{margin-top:46px;display:flex;flex-direction:column;gap:14px}
.yd-plan .it{display:grid;grid-template-columns:150px 380px 1fr;gap:26px;align-items:center;padding:20px 26px;background:rgba(255,255,255,.82);border:1px solid var(--line);border-radius:16px;font-size:20px}
.yd-plan .when{font-weight:650;color:var(--accent);font-size:18px;letter-spacing:.06em}
.yd-plan .ttl{font-weight:650;font-size:22px}
.yd-plan .txt{color:var(--ink2)}
.yd-empty{margin-top:60px;font-size:22px;color:var(--muted);padding:40px;border:1px dashed var(--clear);border-radius:18px;max-width:900px}
/* cảm ơn */
.yd-end{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding-left:150px}
.yd-end .yd-title{font-size:88px}
/* thanh điều khiển */
.yd-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(185,204,216,.4);z-index:5}
.yd-bar i{display:block;height:100%;background:var(--accent);transition:width .5s ease}
.yd-tools{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:14px;background:rgba(255,255,255,.9);border:1px solid var(--line);box-shadow:0 10px 30px -14px rgba(27,39,51,.35);z-index:6;opacity:.25;transition:opacity .25s}
.yd-tools:hover,.yd-root.show-tools .yd-tools{opacity:1}
.yd-tools button,.yd-tools label{font:500 13px/1 inherit;font-family:inherit;color:var(--ink2);background:transparent;border:0;border-radius:9px;padding:9px 12px;cursor:pointer;white-space:nowrap}
.yd-tools button:hover,.yd-tools label:hover{background:var(--ice);color:var(--ink)}
.yd-tools button.on{background:var(--accent);color:#fff}
.yd-tools .cnt{font-variant-numeric:tabular-nums;font-size:13px;color:var(--muted);padding:0 8px;min-width:64px;text-align:center}
.yd-tools .sep{width:1px;height:20px;background:var(--line);margin:0 2px}
.yd-msg{position:absolute;left:50%;top:22px;transform:translateX(-50%);background:var(--ink);color:#fff;font-size:14px;padding:10px 16px;border-radius:10px;z-index:7;opacity:0;transition:opacity .3s;pointer-events:none;max-width:80%}
.yd-msg.show{opacity:1}
.yd-root.editing [data-path]{outline:1px dashed var(--accent2);outline-offset:4px;border-radius:4px;cursor:text}
.yd-root.editing [data-path]:focus{outline:2px solid var(--accent);background:rgba(255,255,255,.7)}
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
  .yd-cover .yd-rule{width:220px}.yd-lens{opacity:1!important;transform:none!important}
}`;

  // ------------------------------------------------------------------ từng slide
  function head(no, label, pack, titlePath, titleText) {
    const eb = h('div', { class: 'yd-eyebrow' }, [h('i', null, String(no).padStart(2, '0')), label]);
    const t = titlePath ? T('h2', 'yd-title', pack, titlePath) : h('h2', { class: 'yd-title' }, titleText);
    return [A(eb, 0), A(t, 1)];
  }
  function slideCover(p) {
    ANI = 0;
    return h('section', { class: 'yd-slide yd-cover' }, [
      h('div', { class: 'yd-lens' }),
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
      [[count(k.csatSpcb, 2), h('small', null, '/5')], 'hài lòng khóa SPCB · ' + fmt(k.csatSpcbN) + ' phản hồi']
    ] : [
      [count(k.allClasses), 'lớp trong năm'],
      [count(k.allTrainees), 'lượt học viên'],
      [count(k.allTrainees ? 100 * k.allPassed / k.allTrainees : 0, 1, '%'), 'học viên đạt'],
      [[count(k.csatAll || 0, 2), h('small', null, '/5')], 'hài lòng trung bình']
    ];
    const strip = mine ? h('div', { class: 'yd-strip' }, [
      h('span', null, ['Cả năm (gồm E-Learning): ', h('b', null, fmt(k.allClasses) + ' lớp · ' + fmt(k.allTrainees) + ' lượt'), ' · đạt ' + pct(k.allPassed, k.allTrainees)]),
      k.csatTax ? h('span', null, ['Hài lòng HĐĐT: ', h('b', null, fmt(k.csatTax, 2) + '/5'), ' · ' + fmt(k.csatTaxN) + ' phản hồi']) : null]) : null;
    return h('section', { class: 'yd-slide' }, [
      ...head(2, 'Năm qua bằng con số', p, null, 'Một năm, đo bằng học viên'),
      h('div', { class: 'yd-kpis' }, cards.map((c, i) => A(h('div', { class: 'yd-kpi' + (i > 1 ? ' alt' : '') }, [h('b', null, c[0]), h('span', null, c[1])]), 2 + i))),
      strip ? A(strip, 6) : null]);
  }
  function slideMonthly(p) {
    const M = p.monthly || [];
    const two = M.some(m => m.el > 0);
    const mx = Math.max(1, ...M.map(m => (m.vi || 0) + (m.el || 0)));
    const CW = 1380, CH = 500, PB = 44, PT = 30, bw = CW / 12;
    const svg = s('svg', { viewBox: `0 0 ${CW} ${CH}`, role: 'img', 'aria-label': 'Lượt học viên theo tháng' });
    for (let g = 1; g <= 4; g++) {
      const y = CH - PB - (CH - PB - PT) * g / 4;
      svg.appendChild(s('line', { x1: 0, x2: CW, y1: y, y2: y, stroke: '#D5DEE5', 'stroke-dasharray': '2 6' }));
    }
    M.forEach((m, idx) => {
      const x = idx * bw + bw * .2, w = bw * .6, base = CH - PB;
      const hv = (CH - PB - PT) * (m.vi || 0) / mx, he = (CH - PB - PT) * (m.el || 0) / mx;
      const d = `transition-delay:${300 + idx * 70}ms`;
      if (hv) svg.appendChild(s('rect', { class: 'bar', x, y: base - hv, width: w, height: hv, rx: 5, fill: '#2F6F8C', style: d }));
      if (he) svg.appendChild(s('rect', { class: 'bar', x, y: base - hv - he, width: w, height: he, rx: 5, fill: '#B9CCD8', style: `transition-delay:${380 + idx * 70}ms` }));
      const t = (m.vi || 0) + (m.el || 0);
      if (t) svg.appendChild(A(s('text', { x: x + w / 2, y: base - hv - he - 12, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 650, fill: '#1B2733', text: fmt(t) }), 3 + idx * .7));
      svg.appendChild(s('text', { x: x + w / 2, y: CH - 12, 'text-anchor': 'middle', 'font-size': 18, fill: '#5E7F96', text: 'T' + m.m }));
    });
    const legend = h('div', { class: 'yd-legend' }, two
      ? [h('span', null, [h('i', { style: 'background:#2F6F8C' }), 'Tôi trực tiếp đứng lớp']), h('span', null, [h('i', { style: 'background:#B9CCD8' }), 'Học qua E-Learning']), p.monthlyNote ? h('span', { style: 'margin-left:auto;color:#5E7F96' }, p.monthlyNote) : null]
      : [h('span', null, [h('i', { style: 'background:#2F6F8C' }), 'Lượt học viên'])]);
    return h('section', { class: 'yd-slide' }, [...head(3, 'Theo tháng', p, null, 'Học viên qua từng tháng'), A(h('div', { class: 'yd-chart' }, [svg, legend]), 2)]);
  }
  function slideGroups(p) {
    const G = (p.groups || []).filter(g => g.classes);
    const mx = Math.max(1, ...G.map(g => g.trainees));
    const rows = [A(h('div', { class: 'yd-row head' }, [h('span', null, 'Khóa'), h('span', null, ''), h('span', { class: 'num' }, 'Lượt HV'), h('span', { class: 'num' }, 'Số lớp'), h('span', { class: 'num' }, 'Tỷ lệ đạt'), h('span', { class: 'num' }, 'Hình thức')]), 2)];
    G.forEach((g, i) => {
      const form = g.byMe === undefined ? '' : g.byMe === g.classes ? 'Trực tiếp' : g.byMe === 0 ? 'E-Learning' : g.byMe + '/' + g.classes + ' trực tiếp';
      rows.push(A(h('div', { class: 'yd-row' }, [
        h('span', { class: 'lbl' }, g.label || GROUP_LABEL[g.key] || g.key),
        h('div', { class: 'track' }, h('div', { class: 'fill', style: `--v:${(g.trainees / mx).toFixed(3)};transition-delay:${400 + i * 110}ms` })),
        h('span', { class: 'num' }, h('b', null, fmt(g.trainees))),
        h('span', { class: 'num' }, fmt(g.classes)),
        h('span', { class: 'num' }, pct(g.passed, g.trainees)),
        h('span', { class: 'num', style: 'font-size:18px' }, form)]), 3 + i));
    });
    return h('section', { class: 'yd-slide' }, [...head(4, 'Theo khóa học', p, null, 'Các khóa trong năm'), h('div', { class: 'yd-rows' }, rows)]);
  }
  function meter(label, v, i) {
    return h('div', { class: 'yd-meter' }, [
      h('div', { class: 'lbl' }, [h('span', null, label), h('b', null, fmt(v, 2))]),
      h('div', { class: 'track', style: 'grid-column:1/3' }, h('div', { class: 'fill', style: `--v:${(v / 5).toFixed(3)};transition-delay:${500 + i * 120}ms` }))]);
  }
  function slideSurvey(p) {
    const S = p.survey;
    if (!S) return h('section', { class: 'yd-slide' }, [...head(5, 'Học viên đánh giá', p, null, 'Học viên nói gì'), A(h('div', { class: 'yd-empty' }, 'Chưa có dữ liệu khảo sát chi tiết. Nạp gói báo cáo năm (.json) để hiện phần này.'), 2)]);
    const sp = S.spcb, tx = S.tax;
    const left = sp ? h('div', { class: 'yd-card' }, [h('h3', null, 'Khóa SPCB'), h('div', { class: 'sub' }, fmt(sp.responses) + ' phản hồi · ' + fmt(sp.classes) + ' lớp · thang 5'),
      ...sp.criteria.map((c, i) => meter(c[0], c[1], i)),
      sp.best ? h('div', { class: 'yd-note' }, 'Cao nhất: ' + sp.best[0] + ' (' + fmt(sp.best[1], 2) + ') · thấp nhất: ' + sp.lowest[0] + ' (' + fmt(sp.lowest[1], 2) + ')') : null]) : null;
    const right = tx ? h('div', { class: 'yd-card' }, [h('h3', null, 'Khóa HĐĐT – Kế toán'), h('div', { class: 'sub' }, fmt(tx.responses) + ' phản hồi · các tháng tôi dạy · chung ' + fmt(tx.overall, 2) + '/5'),
      ...(tx.tools || []).slice(0, 5).map((c, i) => meter(c[0], c[1], i + 4))]) : null;
    return h('section', { class: 'yd-slide' }, [...head(5, 'Học viên đánh giá', p, null, 'Học viên chấm bao nhiêu điểm'), h('div', { class: 'yd-two' }, [left && A(left, 2), right && A(right, 3)])]);
  }
  function ring(v, label, i) {
    const R = 100, C = 2 * Math.PI * R, off = C * (1 - Math.min(100, v) / 100);
    const svg = s('svg', { viewBox: '0 0 240 240' }, [
      s('circle', { cx: 120, cy: 120, r: R, fill: 'none', stroke: '#E3EBF0', 'stroke-width': 16 }),
      s('circle', { class: 'arc', cx: 120, cy: 120, r: R, fill: 'none', stroke: '#2F6F8C', 'stroke-width': 16, 'stroke-linecap': 'round', transform: 'rotate(-90 120 120)', style: `--c:${C.toFixed(1)};--o:${off.toFixed(1)};transition-delay:${400 + i * 200}ms` }),
      s('text', { x: 120, y: 136, 'text-anchor': 'middle', class: 'v', 'font-size': 50, 'font-weight': 650, fill: '#1B2733', text: fmt(v, 1) + '%' })]);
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
    return h('section', { class: 'yd-slide yd-end' }, [
      A(h('div', { class: 'yd-eyebrow' }, 'Năm ' + p.year), 0),
      A(T('h2', 'yd-title', p, 'narrative.thanks'), 1),
      A(h('p', { class: 'yd-lead' }, mine
        ? fmt(k.myClasses) + ' lớp · ' + fmt(k.myTrainees) + ' lượt học viên · ' + fmt(k.csatSpcb, 2) + '/5 hài lòng · và một hệ thống để năm sau làm tốt hơn.'
        : fmt(k.allClasses) + ' lớp · ' + fmt(k.allTrainees) + ' lượt học viên.'), 2)]);
  }
  const SLIDES = [slideCover, slideNumbers, slideMonthly, slideGroups, slideSurvey, slideDaily, slideTimeline, slideAchieve, slideLearn, slideImprove, slidePlan, slideEnd];

  // ------------------------------------------------------------------ đếm số chạy
  function runCounts(slide) {
    slide.querySelectorAll('.yd-count').forEach(el => {
      const to = Number(el.getAttribute('data-count')) || 0, dec = Number(el.getAttribute('data-dec')) || 0, suf = el.getAttribute('data-suffix') || '';
      const t0 = performance.now() + 300, dur = 1400;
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
    const slides = SLIDES.map(fn => { ANI = 0; return fn(pack); });
    slides.forEach(sl => stage.appendChild(sl));
    const bar = h('div', { class: 'yd-bar' }, h('i'));
    stage.appendChild(bar);
    const msg = h('div', { class: 'yd-msg' });
    const cnt = h('span', { class: 'cnt' });
    const btn = (label, title, fn) => { const b = h('button', { type: 'button', title }, label); b.addEventListener('click', e => { e.stopPropagation(); fn(b); }); return b; };
    let idx = 0, editing = false, editBtn = null;
    const tools = h('div', { class: 'yd-tools' }, [
      btn('←', 'Slide trước (←)', () => go(idx - 1)), cnt, btn('→', 'Slide sau (→)', () => go(idx + 1)), h('span', { class: 'sep' }),
      (editBtn = btn('Sửa chữ', 'Sửa chữ trên slide (E)', () => toggleEdit())),
      btn('Toàn màn hình', 'Toàn màn hình (F)', () => fullscreen()),
      btn('In PDF', 'In / lưu PDF (P)', () => window.print()),
      ...(opts.extraTools || []).map(t => btn(t.label, t.title || t.label, () => t.onClick({ flash, pack })))]);
    root.append(stage, tools, msg);
    container.appendChild(root);

    function flash(text) { msg.textContent = text; msg.classList.add('show'); clearTimeout(flash.t); flash.t = setTimeout(() => msg.classList.remove('show'), 2600); }
    function fit() {
      const r = root.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H) * 0.96;
      stage.style.transform = `translate(${-W * k / 2}px, ${-H * k / 2}px) scale(${k})`;
    }
    function go(n) {
      n = Math.max(0, Math.min(slides.length - 1, n));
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
      const text = el.textContent.slice(0, 600);
      if (findPersonalData(text)) { flash('Không lưu: nội dung có email / mã nhân viên.'); return; }
      setPath(pack, path, text);
      if (opts.onChange) opts.onChange(pack, path);
    });
    const onKey = e => {
      const inText = e.target && e.target.isContentEditable;
      if (inText) { if (e.key === 'Escape') e.target.blur(); return; }
      const k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); go(idx + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(idx - 1); }
      else if (k === 'Home') go(0);
      else if (k === 'End') go(slides.length - 1);
      else if (k === 'f' || k === 'F') fullscreen();
      else if (k === 'e' || k === 'E') toggleEdit();
      else if (k === 'p' || k === 'P') window.print();
    };
    document.addEventListener('keydown', onKey);
    stage.addEventListener('click', e => {
      if (editing || (e.target.closest && e.target.closest('[contenteditable]'))) return;
      const r = stage.getBoundingClientRect();
      go(e.clientX - r.left > r.width * 0.33 ? idx + 1 : idx - 1);
    });
    let tHide;
    root.addEventListener('mousemove', () => { root.classList.add('show-tools'); clearTimeout(tHide); tHide = setTimeout(() => root.classList.remove('show-tools'), 1800); });
    window.addEventListener('resize', fit);
    fit();
    setTimeout(() => go(Math.max(0, Math.min(slides.length - 1, opts.start || 0))), 60);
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

  return { KIND, fmt, pct, findPersonalData, validatePack, packFromMaster, getPath, setPath, mount, loadSaved, save, SLIDE_COUNT: SLIDES.length, DEFAULT_NARRATIVE };
});

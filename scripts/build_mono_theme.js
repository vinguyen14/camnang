/*
 * Sinh file theme-mono.css — giao diện "FROST LAB": trắng sương, xanh băng, một màu nhấn teal thép.
 * Lấy cảm hứng từ ảnh trong folder "vibe màu sắc" (phòng lab nhựa trong, tông xanh lạnh).
 * Nguyên tắc: nền phẳng (không loang, không aura), thẻ trắng viền mảnh, MỘT màu nhấn #2F6F8C;
 * màu trang trí (tím, hồng, chàm, xanh…) đều quy về dải xanh băng; màu trạng thái (đạt / cảnh báo / lỗi)
 * giữ sắc độ để còn đọc được ý nghĩa nhưng hạ độ rực.
 *
 *   node scripts/build_mono_theme.js        (hoặc Antigravity.exe với ELECTRON_RUN_AS_NODE=1)
 *
 * Lớp html.mono do system-config.js gắn sớm trong <head>. Toàn bộ luật nằm trong @layer mono:
 * với !important, luật trong layer thắng mọi luật !important ngoài layer (Aurora, CSS riêng từng trang).
 * Quay lại giao diện Aurora rực: localStorage.setItem('kv_ui_theme', 'aurora') rồi tải lại trang.
 *
 * THEO MÙA: màu nhấn và màu nền là biến CSS (--ac-50…950, --s-*). system-config.js gắn html[data-season]
 * theo tháng (Xuân T1–3, Hạ T4–6, Thu T7–9, Đông T10–12); mỗi mùa một bộ biến ở cuối file.
 * Mặc định (không có data-season) = Đông / Frost Lab. Hiệu ứng rơi theo mùa nằm ở season-fx.js.
 * Sửa bảng màu ở dưới rồi chạy lại script — KHÔNG sửa tay theme-mono.css.
 */
const fs = require('fs');
const path = require('path');

const P = '.mono';
const L = '.mono:not([data-aurora="dark"])';
const D = '.mono[data-aurora="dark"]';
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

// Dải xanh băng (Frost) — mọi màu trang trí quy về đây. 600 là màu nhấn duy nhất của hệ thống.
// Xanh băng trong (Ice glass) — sáng, trong, kiểu công nghệ; 600 vẫn đạt tương phản 4.5:1 với chữ trắng.
const FROST = { 50: '#EFF9FF', 100: '#DCF1FE', 200: '#B6E3FC', 300: '#82CFF7', 400: '#45B4EE', 500: '#1A9AE0',
  600: '#0877B7', 700: '#0A6399', 800: '#0E5381', 900: '#10436A', 950: '#0A2B45' };
const INK = '#0F1923';          // chữ đậm / nền tối
const DECOR = ['purple', 'violet', 'indigo', 'blue', 'sky', 'fuchsia', 'pink', 'cyan', 'teal', 'orange'];
// Màu trạng thái: giữ sắc độ, giảm độ bão hòa (1 = nguyên bản)
const STATUS_SAT = 0.42;
const STATUS = ['emerald', 'green', 'lime', 'amber', 'yellow', 'rose', 'red'];

const TW = JSON.parse(fs.readFileSync(path.join(__dirname, 'tw-palette.json'), 'utf8'));

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hsl2hex(h, s, l) {
  const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}
function mute(rgbStr, k) {
  const [r, g, b] = rgbStr.match(/\d+/g).map(Number);
  const [h, s, l] = rgb2hsl(r, g, b);
  return hsl2hex(h, s * k, l);
}
const hex2rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// rgba(): nhận mã hex hoặc biến màu mùa "rgb(var(--ac-600))" -> "rgb(var(--ac-600) / a)"
const rgba = (c, a) => c.startsWith('rgb(var(') ? c.replace(/\)\)$/, `) / ${a})`) : `rgba(${hex2rgb(c).join(',')},${a})`;

// ---- Bốn mùa: dải màu nhấn + màu nền. Dải sinh theo sắc độ (hue) với độ sáng giống dải Frost.
const LIGHT = { 50: .965, 100: .915, 200: .84, 300: .74, 400: .60, 500: .48, 600: .37, 700: .31, 800: .25, 900: .19, 950: .13 };
const SATC = { 50: .30, 100: .30, 200: .28, 300: .26, 400: .27, 500: .27, 600: .50, 700: .50, 800: .47, 900: .44, 950: .40 };
const makeRamp = (h, k) => Object.fromEntries(SHADES.map(sh => [sh, hsl2hex(h / 360, Math.min(1, SATC[sh] * k), LIGHT[sh])]));
const SEASONS = {
  winter: { name: 'Đông', ramp: FROST, bg: '#F5F9FC', side: 'rgba(239,246,251,.92)', head: 'rgba(245,249,252,.8)', dbg: '#111A22', dside: 'rgba(17,26,34,.94)', dhead: 'rgba(17,26,34,.82)', dpanel: '#18232D' },
  // Bốn mùa trong bảng màu hợp mệnh Thủy: trắng, kem, bạc, xanh nước, đen (chế độ tối). Không đỏ/hồng/cam/vàng/nâu.
  // Xuân: xanh ngọc nước, nền trắng sương — tươi, trong
  spring: { name: 'Xuân', ramp: { 50: '#EEFBFD', 100: '#D5F4F9', 200: '#ABE7F1', 300: '#72D3E4', 400: '#33B8D0', 500: '#129CB8', 600: '#0A7F98', 700: '#0B657A', 800: '#0E5263', 900: '#104453', 950: '#062C38' },
    bg: '#F7FCFD', side: 'rgba(238,250,252,.9)', head: 'rgba(247,252,253,.78)', dbg: '#0D191C', dside: 'rgba(13,25,28,.94)', dhead: 'rgba(13,25,28,.82)', dpanel: '#142327' },
  // Hạ: xanh biển sâu, nền trắng
  summer: { name: 'Hạ', ramp: { 50: '#F0F6FF', 100: '#DCEAFF', 200: '#BCD6FF', 300: '#8EBAFD', 400: '#5B95F7', 500: '#3674EC', 600: '#225BD4', 700: '#1D49AB', 800: '#1D3F8A', 900: '#1C376F', 950: '#132346' },
    bg: '#F7FAFF', side: 'rgba(240,245,255,.9)', head: 'rgba(247,250,255,.78)', dbg: '#0C1220', dside: 'rgba(12,18,32,.94)', dhead: 'rgba(12,18,32,.82)', dpanel: '#141C2D' },
  // Thu: bạc ánh xanh, nền kem
  autumn: { name: 'Thu', ramp: { 50: '#F6F8FA', 100: '#ECEFF3', 200: '#D8DEE6', 300: '#B9C3CF', 400: '#8F9DAE', 500: '#6B7C90', 600: '#526377', 700: '#435163', 800: '#384453', 900: '#2F3946', 950: '#1E252E' },
    bg: '#FBF9F4', side: 'rgba(247,244,236,.9)', head: 'rgba(251,249,244,.78)', dbg: '#121518', dside: 'rgba(18,21,24,.94)', dhead: 'rgba(18,21,24,.82)', dpanel: '#1B1F24' }
};
const seasonVars = S => SHADES.map(sh => `--ac-${sh}:${hex2rgb(S.ramp[sh]).join(' ')}`).join(';') +
  `;--s-bg:${S.bg};--s-side:${S.side};--s-head:${S.head};--s-dbg:${S.dbg};--s-dside:${S.dside};--s-dhead:${S.dhead};--s-dpanel:${S.dpanel}`;
// F[600] -> "rgb(var(--ac-600))": mọi luật bên dưới tự đổi màu theo mùa
const ACV = Object.fromEntries(SHADES.map(sh => [sh, `rgb(var(--ac-${sh}))`]));
// Nút "kính trong": nền màu nhấn hơi trong + vệt sáng mảnh phía trên + bóng màu nhẹ
const GLASS = 'linear-gradient(180deg, rgb(var(--ac-400) / .8) 0%, rgb(var(--ac-600) / .93) 42%, rgb(var(--ac-700) / .95) 100%)';
const GLASS_HOVER = 'linear-gradient(180deg, rgb(var(--ac-500) / .95) 0%, rgb(var(--ac-700)) 100%)';
const GLASS_SHADOW = 'inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgb(var(--ac-700) / .25),0 6px 18px -8px rgb(var(--ac-500) / .6)';
const muted = {};
DECOR.forEach(n => { muted[n] = Object.assign({}, ACV); });
STATUS.forEach(n => { muted[n] = {}; SHADES.forEach(s => muted[n][s] = mute(TW[n][s], STATUS_SAT)); });
const F = ACV;

const out = [];
// Chỉ sinh luật cho lớp màu thật sự có trong mã (HTML + JS ở thư mục gốc) để file nhẹ.
const ROOT = path.join(__dirname, '..');
const used = new Set();
fs.readdirSync(ROOT).filter(f => /\.(html|js)$/i.test(f)).forEach(f => {
  fs.readFileSync(path.join(ROOT, f), 'utf8').split(/[^\w:\/.-]+/).forEach(t => used.add(t));
});
const COLOR_TOKEN = /(?:^|:)(?:bg|text|border|border-[lrtb]|ring|from|via|to|accent)-[a-z]+-\d{2,3}(?:\/\d+)?$/;
const rule = (sel, body) => {
  const kept = sel.split(',').filter(one => {
    const tokens = [...one.matchAll(/\.((?:[\w-]|\\[:\/])+)/g)].map(m => m[1].replace(/\\/g, ''));
    return tokens.filter(t => COLOR_TOKEN.test(t)).every(t => used.has(t));
  });
  if (kept.length) out.push(`${kept.join(',')}{${body}}`);
};

// Chế độ sáng: ghi đè mọi mức. Chế độ tối: mức nhạt (50–200) thành lớp phủ trong suốt, mức đặc giữ màu,
// chữ mức đậm (500+) đổi sang mức sáng để đọc được trên nền tối.
const DARK_SOLID = ['400', '500', '600', '700'];
const DARK_TINT = ['50', '100', '200'];
function emit(name, ramp) {
  for (const s of SHADES) {
    const c = `${name}-${s}`, v = ramp[s];
    const bgSel = S => `${S} .bg-${c},${S} .hover\\:bg-${c}:hover,${S} .group:hover .group-hover\\:bg-${c}`;
    const bdSel = S => `${S} .border-${c},${S} .hover\\:border-${c}:hover,${S} .focus\\:border-${c}:focus,${S} .border-l-${c},${S} .border-b-${c},${S} .border-t-${c},${S} .border-r-${c},${S} .hover\\:border-l-${c}:hover`;
    rule(bgSel(L), `background-color:${v}!important`);
    rule(bdSel(L), `border-color:${v}!important`);
    if (DARK_SOLID.includes(s)) { rule(bgSel(D), `background-color:${v}!important`); rule(bdSel(D), `border-color:${v}!important`); }
    if (DARK_TINT.includes(s)) { rule(bgSel(D), `background-color:${rgba(ramp['500'], 0.14)}!important`); rule(bdSel(D), `border-color:${rgba(ramp['400'], 0.28)}!important`); }
    for (const S of [L, D]) {
      rule(`${S} .ring-${c},${S} .focus\\:ring-${c}:focus`, `--tw-ring-color:${v}!important`);
      rule(`${S} .from-${c}`, `--tw-gradient-from:${v} var(--tw-gradient-from-position)!important;--tw-gradient-to:transparent var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)!important`);
      rule(`${S} .via-${c}`, `--tw-gradient-stops:var(--tw-gradient-from),${v} var(--tw-gradient-via-position),var(--tw-gradient-to)!important`);
      rule(`${S} .to-${c}`, `--tw-gradient-to:${v} var(--tw-gradient-to-position)!important`);
      rule(`${S} .accent-${c}`, `accent-color:${v}!important`);
    }
    const tSel = S => `${S} .text-${c},${S} .hover\\:text-${c}:hover,${S} .group:hover .group-hover\\:text-${c}`;
    rule(tSel(L), `color:${v}!important`);
    rule(tSel(D), `color:${Number(s) >= 500 ? ramp['300'] : ramp[s]}!important`);
  }
  // các mức trong suốt (bg-purple-500/10, border-purple-200/60 …): giữ độ trong, đổi sang màu mới
  for (const s of SHADES) for (const a of ['5', '10', '15', '20', '25', '30', '40', '50', '60', '70', '80', '90']) {
    const v = rgba(ramp[s], Number(a) / 100);
    rule(`${P} .bg-${name}-${s}\\/${a},${P} .hover\\:bg-${name}-${s}\\/${a}:hover`, `background-color:${v}!important`);
    rule(`${P} .border-${name}-${s}\\/${a}`, `border-color:${v}!important`);
    rule(`${P} .text-${name}-${s}\\/${a}`, `color:${v}!important`);
  }
}
Object.entries(muted).forEach(([n, r]) => emit(n, r));

const base = `
/* ======================================================================
   FROST LAB — trắng sương, xanh băng, một màu nhấn teal thép
   File SINH TỰ ĐỘNG bởi scripts/build_mono_theme.js — đừng sửa tay.
   ====================================================================== */

/* Một font cho toàn hệ thống: Inter. Giữ font riêng cho icon, vùng code/console, phím tắt, mẫu in biên bản. */
${P} body,${P} body :not(i):not([class*="fa-"]):not(pre):not(pre *):not(code):not(code *):not(kbd):not(.CodeMirror):not(.CodeMirror *):not(.code-textarea):not(#consoleBody):not(#consoleBody *):not(#memoPrintArea *){font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif!important;}
${P} .markmap foreignObject *{font-family:'Inter',system-ui,sans-serif!important;}

/* Bề mặt: nền phẳng, thẻ trắng viền mảnh, bóng rất nhẹ — không loang, không aura */
${P}{--aurora-glass-bg:rgba(255,255,255,.62);--aurora-glass-hover:rgba(255,255,255,.82);--aurora-glass-border:rgba(255,255,255,.85);--aurora-glass-ring:transparent;
  --aurora-glass-shadow:0 1px 2px ${rgba(INK, .04)},0 4px 14px -8px ${rgba(INK, .08)};--aurora-header-bg:var(--s-head);--aurora-header-border:${F[100]};}
${D}{--aurora-glass-bg:rgba(255,255,255,.045);--aurora-glass-hover:rgba(30,43,55,.92);--aurora-glass-border:rgba(255,255,255,.07);--aurora-glass-ring:transparent;
  --aurora-glass-shadow:0 1px 2px rgba(0,0,0,.3),0 8px 24px -12px rgba(0,0,0,.5);--aurora-header-bg:var(--s-dhead);--aurora-header-border:rgba(255,255,255,.06);}
${L} body{background-color:var(--s-bg)!important;background-image:radial-gradient(1100px 620px at 8% -10%,rgb(var(--ac-100) / .9),transparent 60%),radial-gradient(900px 560px at 100% 0%,rgb(var(--ac-50)),transparent 65%),radial-gradient(800px 600px at 60% 110%,rgb(var(--ac-100) / .55),transparent 60%)!important;background-attachment:fixed!important;color:${INK};}
${D} body{background-color:var(--s-dbg)!important;background-image:radial-gradient(1000px 600px at 8% -10%,rgb(var(--ac-500) / .14),transparent 60%),radial-gradient(800px 520px at 100% 100%,rgb(var(--ac-400) / .08),transparent 60%)!important;background-attachment:fixed!important;}
${P} .aurora-blob{display:none!important;}
${P} .aurora-picon{filter:grayscale(.75) saturate(.8)!important;}
${P} .saas-card,${P} .tool-card,${P} .feature-card,${P} .stepper-container{outline:none!important;}

/* Menu trái */
${P} #sidebar{background:var(--s-side)!important;border-right:1px solid ${F[100]}!important;box-shadow:none!important;}
${P} #sidebar .sb-divider-line{background:${F[100]}!important;}
${L} #sidebar .sb-group-title{color:#4A586A!important;}
${D} #sidebar .sb-group-title{color:#A3B1C2!important;}
${P} #sidebar a.sidebar-item:not(.active-menu-item):hover,${P} #sidebar .sb-accordion-trigger:not(.sb-accordion-active):hover,${P} #sidebar .sb-footer-item:hover,${P} #sidebar #btn-sidebar-toggle:hover{background:${rgba(F[600], .08)}!important;color:${F[700]}!important;}
${P} #sidebar a.active-menu-item,${P} #sidebar .sb-accordion-active{background:${GLASS}!important;color:#fff!important;border:1px solid ${rgba(F[600], .45)}!important;box-shadow:${GLASS_SHADOW}!important;}
${P} #sidebar .sb-footer-box{background:rgba(255,255,255,.5)!important;border-top-color:${F[100]}!important;}
${D} #sidebar,.mono.aurora-sidebar-force-dark #sidebar{background:var(--s-dside)!important;border-right:1px solid rgba(255,255,255,.06)!important;box-shadow:none!important;}
${D} #sidebar .sb-divider-line{background:rgba(255,255,255,.06)!important;}
${D} #sidebar .sb-group-title{color:${F[500]}!important;}
${D} #sidebar a.sidebar-item:not(.active-menu-item):hover,${D} #sidebar .sb-accordion-trigger:not(.sb-accordion-active):hover,${D} #sidebar #btn-sidebar-toggle:hover{background:rgba(255,255,255,.06)!important;color:${F[200]}!important;}
${D} #sidebar #sb-theme-pill{background:${rgba(F[500], .18)}!important;color:${F[200]}!important;border-color:${rgba(F[400], .3)}!important;}
${D} #sidebar .sb-footer-box{background:rgba(17,26,34,.6)!important;border-top-color:rgba(255,255,255,.06)!important;}
${P} #kv-mobile-menu{background:${F[600]}!important;box-shadow:0 6px 18px -8px ${rgba(INK, .4)}!important;}

/* Nút chính: phẳng, một màu */
${P} .btn-primary{background:${GLASS}!important;border:1px solid ${rgba(F[600], .45)}!important;color:#fff!important;box-shadow:${GLASS_SHADOW}!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);}
${P} .btn-primary:hover{background:${GLASS_HOVER}!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 8px 20px -8px ${rgba(F[600], .6)}!important;}
${P} .aurora-cta-btn{background:${F[600]}!important;box-shadow:none!important;}

/* Huy hiệu tiêu đề trang / lời chào */
${P} .aurora-page-badge,${P} .aurora-greet-badge{background:${rgba(F[600], .08)}!important;border-color:${rgba(F[600], .16)}!important;box-shadow:none!important;}
${D} .aurora-page-badge,${D} .aurora-greet-badge{background:${rgba(F[400], .14)}!important;border-color:${rgba(F[400], .24)}!important;}

/* Bước tiến trình, thẻ đang chọn, chuông thông báo */
${P} .step-wrap.active .step-circle{background:${F[600]}!important;border-color:${F[600]}!important;color:#fff!important;box-shadow:0 0 0 4px ${rgba(F[600], .12)}!important;}
${P} .step-wrap.completed .step-circle{background:${F[100]}!important;border-color:${F[300]}!important;color:${F[700]}!important;}
${P} .stepper-line-fill,${P} .progress-bar-fill{background:${F[600]}!important;}
${P} #elearning-health-card .er-bar i{filter:saturate(.35)!important;}
${P} .feature-card.selected{border-color:${F[400]}!important;box-shadow:0 0 0 1px ${rgba(F[400], .35)}!important;}
${D} .feature-card.selected{background:${rgba(F[500], .14)}!important;}
${D} .step-wrap.completed .step-circle{background:${rgba(F[500], .2)}!important;border-color:${F[400]}!important;color:${F[100]}!important;}
${D} .step-wrap.completed .step-label{color:${F[300]}!important;}
${P} .kvb-btn:hover{background:${rgba(F[600], .08)}!important;color:${F[700]}!important;}
${P} .kvb-read{color:${F[600]}!important;}
${D} .kvb-panel{background:var(--s-dpanel)!important;}
${D} .kvb-head{background:#1E2B36!important;}
${D} .kvb-ico{background:${rgba(F[400], .16)}!important;color:${F[200]}!important;}
/* Màu nhấn riêng của từng module (điểm danh, báo cáo E-Learning, Knowledge Hub, trang SPCB, Aurora) */
${P} *{--aa-accent:${F[600]}!important;--er-accent:${F[600]}!important;--kh-accent:${F[600]}!important;--kh-accent-soft:${rgba(F[600], .08)}!important;
  --kh-accent-ink:${F[700]}!important;--pa-accent:${F[600]}!important;--aurora-accent:${F[600]}!important;--aurora-accent-grad:linear-gradient(${F[600]},${F[600]})!important;}
${D} *{--aa-accent:${F[300]}!important;--er-accent:${F[300]}!important;--kh-accent:${F[300]}!important;--kh-accent-soft:${rgba(F[400], .14)}!important;
  --kh-accent-ink:${F[200]}!important;--pa-accent:${F[300]}!important;--aurora-accent:${F[300]}!important;}

/* Thanh tìm kiếm, phím tắt, nút đổi sáng/tối trên đầu trang */
${L} .aurora-search-shell{background:rgba(255,255,255,.86)!important;border-color:${F[100]}!important;box-shadow:none!important;}
${L} .aurora-search-shell:focus-within{border-color:${F[400]}!important;box-shadow:0 0 0 3px ${rgba(F[600], .1)}!important;}
${D} .aurora-search-shell:focus-within{border-color:${F[400]}!important;box-shadow:0 0 0 3px ${rgba(F[400], .16)}!important;}
${L} .aurora-kbd{background:${F[50]}!important;color:${F[600]}!important;border-color:${F[100]}!important;}
${L} .aurora-theme-btn{border-color:${F[100]}!important;}
${L} .aurora-theme-btn:hover{border-color:${F[400]}!important;color:${F[600]}!important;}
${P} .universal-sop-trigger{background:${F[600]}!important;box-shadow:none!important;filter:none!important;}
${L} .btn-outline{background:rgba(255,255,255,.62)!important;border-color:${F[200]}!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.9)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);}
${L} .btn-outline:hover{background:${rgba(F[50], .9)}!important;border-color:${F[300]}!important;color:${F[700]}!important;}
/* Mục đang chọn trong menu phụ của từng trang (ngành, chuyên đề, cài đặt, kho tài liệu…) */
${L} main .sidebar-item.active,${L} .set-menu.active,${L} .industry-pill.active,${L} .tree-node.active{background:${F[50]}!important;color:${F[700]}!important;border-color:${F[200]}!important;box-shadow:none!important;}
${P} main .sidebar-item.active i,${P} .set-menu.active i,${P} .industry-pill.active i,${P} .tree-node.active i,${P} main .sidebar-item.active .aurora-picon,${P} .set-menu.active .aurora-picon,${P} .tree-node.active span{color:inherit!important;}
${D} main .sidebar-item.active,${D} .set-menu.active,${D} .industry-pill.active,${D} .tree-node.active{background:${rgba(F[500], .16)}!important;color:${F[200]}!important;border-color:${rgba(F[400], .3)}!important;}
${P} .ckpi-empty a{color:${F[600]}!important;}
${D} .ckpi-empty a{color:${F[300]}!important;}
${L} .kv-i:hover,${L} .kv-i:focus{color:${F[600]}!important;border-color:${F[300]}!important;background:${rgba(F[600], .08)}!important;}
${D} .kv-i:hover,${D} .kv-i:focus{color:${F[200]}!important;border-color:${F[400]}!important;background:${rgba(F[400], .16)}!important;}
${D} .kvb-btn:hover,${D} .kvb-read{color:${F[200]}!important;}
/* Chữ xám đậm hơn cho dễ đọc (chế độ sáng ≥ 4.5:1 trên nền trắng); chế độ tối sáng hơn */
${L} .text-slate-900,${L} .text-gray-900,${L} .text-slate-800,${L} .text-gray-800{color:#0F1923!important;}
${L} .text-slate-700,${L} .text-gray-700{color:#1E2A38!important;}
${L} .text-slate-600,${L} .text-gray-600{color:#2E3B4B!important;}
${L} .text-slate-500,${L} .text-gray-500{color:#425062!important;}
${L} .text-slate-400,${L} .text-gray-400{color:#4D5B6D!important;}
${L} .text-slate-300,${L} .text-gray-300{color:#7A899B!important;}
${D} .text-slate-600,${D} .text-gray-600{color:#C2CDD9!important;}
${D} .text-slate-500,${D} .text-gray-500{color:#B6C2D0!important;}
${D} .text-slate-400,${D} .text-gray-400{color:#ADBACA!important;}
${D} .text-slate-300,${D} .text-gray-300{color:#C6D0DC!important;}
${P} .btn-primary,${P} #sidebar a.active-menu-item{text-shadow:0 1px 1px rgb(var(--ac-800) / .35);}
${L} .kvb-txt small{color:#536275!important;}
/* Chế độ tối: nút nền màu nhấn luôn dùng mức đậm để chữ trắng đọc được */
${D} .er-btn.er-primary,${D} .kh-btn.kh-primary,${D} button.bg-kiot-blue,${D} #sidebar-btn-home.kh-home-active,${D} .pa-btn,${D} .pa-chip{background:${F[600]}!important;color:#fff!important;}
${D} .industry-pill:not(.active){background:rgba(255,255,255,.05)!important;border-color:rgba(255,255,255,.12)!important;color:#C3CDD9!important;}
${D} .btn-outline{background:rgba(255,255,255,.05)!important;}
${D} #sb-season-fx[style*="transparent"]{color:#A3B1C2!important;border-color:rgba(255,255,255,.16)!important;}
${D} .ckpi-empty{color:#A3B1C2!important;border-color:rgba(255,255,255,.14)!important;}
${L} .step-label{color:#536275!important;}
${D} .step-label{color:#A3B1C2!important;}
${L} .step-wrap.active .step-label{color:${F[700]}!important;}
${D} .step-wrap.active .step-label{color:${F[300]}!important;}
${D} .step-wrap.completed .step-label{color:#D5DDE6!important;}
${D} #sop-source-badge{color:#D5DDE6!important;}
${P} .wb-tool-btn.active{color:${F[600]}!important;}
${P} ::selection{background:${rgba(F[400], .3)};}
`;

const seasonCss = '\n/* ---- Bộ màu theo mùa (mặc định = Đông) ---- */\n' + `${P}{${seasonVars(SEASONS.winter)}}\n` +
  Object.entries(SEASONS).map(([k, S]) => `${P}[data-season="${k}"]{${seasonVars(S)}}`).join('\n') + '\n';
const css = '@layer mono {\n' + seasonCss + base + '\n/* ---- Ghi đè lớp màu Tailwind (bản dịu) ---- */\n' + out.join('\n') + '\n}\n';
const dest = path.join(ROOT, 'theme-mono.css');
fs.writeFileSync(dest, css);
console.log('Đã ghi', dest, Math.round(css.length / 1024) + ' KB,', out.length, 'luật màu');

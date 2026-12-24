/*
 * Sinh file theme-mono.css — giao diện "TỐI GIẢN" (24/12/2026) dùng chung cho mọi trang.
 * Nguyên tắc: nền trắng – bạc phẳng, chữ mực đen, MỘT màu nhấn xanh nước, viền mảnh thay cho bóng,
 * không loang màu, không kính mờ, không chuyển sắc. Màu trang trí (tím, hồng, cam, ngọc…) quy về xám bạc;
 * họ xanh dương là màu nhấn (liên kết, mục đang chọn); nút đặc màu là mực đen (chế độ tối: xanh nhấn).
 * Màu trạng thái (đạt / cảnh báo / lỗi) giữ sắc độ nhưng hạ độ rực.
 *
 *   node scripts/build_mono_theme.js        (hoặc Antigravity.exe với ELECTRON_RUN_AS_NODE=1)
 *
 * Lớp html.mono do system-config.js gắn sớm trong <head>. Toàn bộ luật nằm trong @layer mono:
 * với !important, luật trong layer thắng mọi luật !important ngoài layer (CSS cũ, CSS riêng từng trang).
 *
 * THEO MÙA: chỉ màu nhấn (--ac-50…950) đổi theo mùa, nền luôn trung tính.
 * Sửa bảng màu ở dưới rồi chạy lại script — KHÔNG sửa tay theme-mono.css.
 */
const fs = require('fs');
const path = require('path');

const P = '.mono';
const L = '.mono:not([data-aurora="dark"])';
const D = '.mono[data-aurora="dark"]';
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

// Màu nhấn mặc định: xanh nước sâu. 600 đạt tương phản > 5:1 với nền trắng.
const WATER = { 50: '#F3F7FC', 100: '#E6EFF9', 200: '#CBDDF2', 300: '#9DC0E8', 400: '#5E97DA', 500: '#2F74CB',
  600: '#1E5FB4', 700: '#1A4F95', 800: '#194277', 900: '#17375F', 950: '#0F2340' };
// Bạc – mực: bề mặt, viền, chữ
const SILVER = { 50: '#F6F7F8', 100: '#EFF1F3', 200: '#E3E6EA', 300: '#CBD0D7', 400: '#8A939E', 500: '#5F6873',
  600: '#3D4650', 700: '#2A3138', 800: '#1C2127', 900: '#14181C', 950: '#0C0F12' };
const INK = '#14181C';
const SILVER_SOLID = { 600: '#14181C', 700: '#2A3138', 800: '#14181C', 900: '#0C0F12', 950: '#0C0F12' }; // nút đặc: mực đen
const ACCENT = ['blue', 'sky'];                                                        // liên kết, mục đang chọn
const DECOR = ['purple', 'violet', 'indigo', 'fuchsia', 'pink', 'cyan', 'teal', 'orange']; // trang trí -> xám bạc
// Màu trạng thái: giữ sắc độ, giảm độ bão hòa (1 = nguyên bản)
const STATUS_SAT = 0.5;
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

// ---- Bốn mùa: chỉ đổi màu nhấn, trong bảng màu hợp mệnh Thủy (xanh nước, bạc). Không đỏ/hồng/cam/vàng/nâu.
const SEASONS = {
  winter: WATER,
  spring: { 50: '#F1F8FA', 100: '#E1F0F4', 200: '#C2E0E8', 300: '#90C6D3', 400: '#4FA3B6', 500: '#23849A', 600: '#176C80', 700: '#165A6B', 800: '#164A57', 900: '#153D48', 950: '#0C272F' },
  summer: { 50: '#F2F6FE', 100: '#E4ECFD', 200: '#C8D8FB', 300: '#9BB8F6', 400: '#658FEE', 500: '#3B6CE0', 600: '#2856C6', 700: '#2347A1', 800: '#203D83', 900: '#1D336A', 950: '#131F40' },
  autumn: { 50: '#F5F7F9', 100: '#EBEEF2', 200: '#D7DDE5', 300: '#B5C0CC', 400: '#8495A8', 500: '#5F7389', 600: '#4A5D72', 700: '#3E4E60', 800: '#35424F', 900: '#2D3742', 950: '#1C232B' }
};
const seasonVars = ramp => SHADES.map(sh => `--ac-${sh}:${hex2rgb(ramp[sh]).join(' ')}`).join(';');
// F[600] -> "rgb(var(--ac-600))": mọi luật bên dưới tự đổi màu theo mùa
const ACV = Object.fromEntries(SHADES.map(sh => [sh, `rgb(var(--ac-${sh}))`]));
const F = ACV;
const muted = {};
STATUS.forEach(n => { muted[n] = {}; SHADES.forEach(sh => muted[n][sh] = mute(TW[n][sh], STATUS_SAT)); });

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
// solid: nền đặc 600–900 (nút) ở chế độ sáng; dsolid: nền đặc ở chế độ tối.
const DARK_SOLID = ['400', '500', '600', '700'];
const DARK_TINT = ['50', '100', '200'];
function emit(name, ramp, solid, dsolid, dark, bd) {
  const lbg = s => (solid && Number(s) >= 600 ? solid[s] : ramp[s]);
  const dbg = s => (dsolid || ramp)[s];
  const d = dark || ramp;
  for (const s of SHADES) {
    const c = `${name}-${s}`, v = ramp[s];
    const bgSel = S => `${S} .bg-${c},${S} .hover\\:bg-${c}:hover,${S} .group:hover .group-hover\\:bg-${c}`;
    const bdSel = S => `${S} .border-${c},${S} .hover\\:border-${c}:hover,${S} .focus\\:border-${c}:focus,${S} .border-l-${c},${S} .border-b-${c},${S} .border-t-${c},${S} .border-r-${c},${S} .hover\\:border-l-${c}:hover`;
    rule(bgSel(L), `background-color:${lbg(s)}!important`);
    rule(bdSel(L), `border-color:${(bd || ramp)[s]}!important`);
    if (bd && Number(s) >= 400) rule(`${L} .border-b-2.border-${c},${L} .border-b-2.border-b-${c}`, `border-bottom-color:${INK}!important`);
    if (DARK_SOLID.includes(s)) { rule(bgSel(D), `background-color:${dbg(s)}!important`); rule(bdSel(D), `border-color:${d[s]}!important`); }
    if (DARK_TINT.includes(s)) { rule(bgSel(D), `background-color:${rgba(d['400'], 0.13)}!important`); rule(bdSel(D), `border-color:${rgba(d['400'], 0.26)}!important`); }
    for (const [S, bg] of [[L, lbg(s)], [D, DARK_TINT.includes(s) ? rgba(d['400'], 0.13) : dbg(s)]]) {
      rule(`${S} .ring-${c},${S} .focus\\:ring-${c}:focus`, `--tw-ring-color:${v}!important`);
      rule(`${S} .from-${c}`, `--tw-gradient-from:${bg} var(--tw-gradient-from-position)!important;--tw-gradient-to:transparent var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)!important`);
      rule(`${S} .via-${c}`, `--tw-gradient-stops:var(--tw-gradient-from),${bg} var(--tw-gradient-via-position),var(--tw-gradient-to)!important`);
      rule(`${S} .to-${c}`, `--tw-gradient-to:${bg} var(--tw-gradient-to-position)!important`);
      rule(`${S} .accent-${c}`, `accent-color:${F[600]}!important`);
    }
    const tSel = S => `${S} .text-${c},${S} .hover\\:text-${c}:hover,${S} .group:hover .group-hover\\:text-${c}`;
    rule(tSel(L), `color:${v}!important`);
    rule(tSel(D), `color:${Number(s) >= 500 ? d['300'] : d[s]}!important`);
  }
  // các mức trong suốt (bg-purple-500/10, border-purple-200/60 …): giữ độ trong, đổi sang màu mới
  for (const s of SHADES) for (const a of ['5', '10', '15', '20', '25', '30', '40', '50', '60', '70', '80', '90']) {
    for (const [S, r] of [[L, ramp], [D, d]]) {
      // chế độ tối: mức nhạt (50–200) mà giữ nguyên độ trong sẽ sáng chói -> hạ về lớp phủ mờ
      const v = S === D && DARK_TINT.includes(s) ? rgba(d['400'], Math.round(Number(a) * 0.26) / 100) : rgba(r[s], Number(a) / 100);
      rule(`${S} .bg-${name}-${s}\\/${a},${S} .hover\\:bg-${name}-${s}\\/${a}:hover`, `background-color:${v}!important`);
      rule(`${S} .border-${name}-${s}\\/${a}`, `border-color:${v}!important`);
      rule(`${S} .text-${name}-${s}\\/${a}`, `color:${v}!important`);
    }
  }
}
ACCENT.forEach(n => emit(n, ACV, SILVER_SOLID, ACV));
const SILVER_LINE = Object.fromEntries(SHADES.map(sh => [sh, SILVER[Math.min(Number(sh), 300)]]));
DECOR.forEach(n => emit(n, SILVER, SILVER_SOLID, ACV, null, SILVER_LINE));
STATUS.forEach(n => emit(n, muted[n]));

// Slide trình chiếu và mẫu in biên bản có thiết kế riêng -> không áp phông / độ đậm / bo góc của giao diện
const X = ':not(#presentation-overlay *):not(#memoPrintArea *)';
const base = `
/* ======================================================================
   TỐI GIẢN — trắng bạc, chữ mực, một màu nhấn xanh nước
   File SINH TỰ ĐỘNG bởi scripts/build_mono_theme.js — đừng sửa tay.
   ====================================================================== */
${P}{--m-bg:#FFFFFF;--m-side:#FAFAFB;--m-panel:#FFFFFF;--m-soft:#F6F7F8;--m-hover:#EFF1F3;--m-line:#E8EAED;--m-line-2:#D9DDE2;
  --m-ink:${INK};--m-text:#3D4650;--m-mute:#626B76;--m-solid:${INK};--m-solid-h:#2A3138;--m-solid-t:#FFFFFF;--m-accent:${F[600]};
  --m-pop:0 1px 2px rgba(20,24,28,.04),0 12px 32px -12px rgba(20,24,28,.18);}
${D}{--m-bg:#0F1113;--m-side:#0C0E10;--m-panel:#15181B;--m-soft:#1A1D21;--m-hover:#1F2327;--m-line:rgba(255,255,255,.08);--m-line-2:rgba(255,255,255,.15);
  --m-ink:#F1F3F5;--m-text:#C6CCD3;--m-mute:#99A2AD;--m-solid:${F[500]};--m-solid-h:${F[400]};--m-solid-t:#FFFFFF;--m-accent:${F[300]};
  --m-pop:0 1px 2px rgba(0,0,0,.4),0 16px 40px -12px rgba(0,0,0,.7);}
${P}{--aurora-glass-bg:var(--m-panel);--aurora-glass-hover:var(--m-panel);--aurora-glass-border:var(--m-line);--aurora-glass-ring:transparent;
  --aurora-glass-shadow:none;--aurora-header-bg:var(--m-bg);--aurora-header-border:var(--m-line);}

/* ---- Chữ: một phông Geist. Giữ phông riêng cho icon, vùng code/console, phím tắt, mẫu in, slide ---- */
${P} body,${P} body :not(i):not([class*="fa-"]):not(pre):not(pre *):not(code):not(code *):not(kbd):not(.CodeMirror):not(.CodeMirror *):not(.code-textarea):not(#consoleBody):not(#consoleBody *)${X}{font-family:'Geist','Inter',system-ui,-apple-system,'Segoe UI',sans-serif!important;}
${P} .markmap foreignObject *{font-family:'Geist','Inter',system-ui,sans-serif!important;}
${P} body{-webkit-font-smoothing:antialiased;letter-spacing:-.003em;}
${P} .font-black${X},${P} .font-extrabold${X},${P} .font-bold${X}{font-weight:600!important;}
${P} .font-semibold${X}{font-weight:500!important;}
${P} :is(h1,h2,h3,h4)${X}{letter-spacing:-.015em;}
/* Nhãn viết hoa toàn bộ -> viết thường, cỡ dễ đọc */
${P} .uppercase${X},${P} table th${X},${P} .form-label{text-transform:none!important;letter-spacing:0!important;}
${P} table th${X}{font-weight:500!important;font-size:12px!important;}
${P} .tracking-wider${X},${P} .tracking-widest${X},${P} .tracking-wide${X}{letter-spacing:0!important;}

/* ---- Bề mặt phẳng ---- */
${P} body{background-color:var(--m-bg)!important;background-image:none!important;color:var(--m-ink);}
${P} .aurora-blob{display:none!important;}
${P} :is(.saas-card,.tool-card,.feature-card,.stepper-container,.aurora-toolbar-glass){background:var(--m-panel)!important;border:1px solid var(--m-line)!important;border-radius:12px!important;
  outline:none!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}
${P} :is(.saas-card,.tool-card,.feature-card):hover{transform:none!important;box-shadow:none!important;}
${P} :is(a.saas-card,.tool-card,.feature-card):hover{border-color:var(--m-line-2)!important;background:var(--m-soft)!important;}
${P} .saas-card .saas-card{border:0!important;}
${P} .aurora-toolbar-glass{border:0!important;background:none!important;padding:0!important;}
${L} body.bg-slate-50,${L} body.bg-slate-100,${L} main.bg-slate-50,${L} main.bg-slate-100{background-color:var(--m-bg)!important;}
${P} main{background-color:transparent!important;}
/* chỉ nút: khối nền tối (console, khung xem thử) giữ nguyên thiết kế của trang */
.mono.aurora-ui:not([data-aurora="dark"]) :is(button,a):is(.bg-slate-900,.bg-slate-800):not(.floating-tool *):not(#hub-sidebar *)${X}{background-color:var(--m-solid)!important;}
.mono.aurora-ui .bg-slate-950:not(#hub-sidebar *)${X}{background-color:#0F1113!important;}
.mono.aurora-ui .bg-slate-900:not(button):not(a):not(#hub-sidebar):not(#hub-sidebar *)${X}{background-color:#14181C!important;}
.mono.aurora-ui .bg-slate-800:not(button):not(a):not(#hub-sidebar *)${X}{background-color:#1F2429!important;}
.mono.aurora-ui[data-aurora="dark"] :is(button,a):is(.bg-slate-900,.bg-slate-800):not(#hub-sidebar *)${X}{background-color:#2A3037!important;}
/* Knowledge Hub: cùng nền, cùng viền với các trang khác */
.mono.kh-academic{--kh-paper:var(--m-bg)!important;--kh-card:var(--m-panel)!important;--kh-card-solid:var(--m-panel)!important;--kh-ink:var(--m-ink)!important;--kh-muted:var(--m-mute)!important;--kh-faint:var(--m-mute)!important;--kh-line:var(--m-line)!important;--kh-shadow:none!important;}
.mono.kh-academic #pane-primary{background-color:var(--m-bg)!important;}
${L} :is(.radar-container,.radar-list-pane,#radarFeatureList,.vault-main){background-color:var(--m-bg)!important;}
${L} .vault-sidebar{background-color:var(--m-side)!important;}
${P} :is(.resizer,.resizer-divider){background-color:var(--m-line)!important;}
${P} :is(.resizer,.resizer-divider):hover{background-color:${F[300]}!important;}
${P} :is(.radar-list-pane,.vault-sidebar,hr){border-color:var(--m-line)!important;}
${P} .ckpi-bar{background:var(--m-hover)!important;}
${L} [class*="bg-slate-50/"]${X}{background-color:transparent!important;}
${P} :is(.shadow-2xs,.shadow-xs,.shadow-sm,.shadow,.shadow-md,.shadow-inner,.hover\\:shadow:hover,.hover\\:shadow-sm:hover,.hover\\:shadow-md:hover)${X}{box-shadow:none!important;}
${P} :is(.shadow-lg,.shadow-xl,.shadow-2xl)${X}{box-shadow:var(--m-pop)!important;}
${P} .rounded-2xl${X},${P} .rounded-3xl${X}{border-radius:12px!important;}
${P} .rounded-xl${X}{border-radius:10px!important;}
${P} .group:hover :is(.group-hover\\:scale-110,.group-hover\\:scale-105,.group-hover\\:scale-125){transform:none!important;}
${L} .border-slate-100${X},${L} .border-slate-200${X},${L} .border-gray-200${X}{border-color:var(--m-line)!important;}
${L} .bg-slate-50:not(body):not(main)${X},${L} .bg-gray-50:not(body):not(main)${X}{background-color:var(--m-soft)!important;}
${L} .bg-slate-100:not(body):not(main)${X}{background-color:#F1F3F5!important;}
${P} .skeleton{background-color:var(--m-hover)!important;}
${D} .skeleton::after{opacity:.06;}
${P} ::-webkit-scrollbar-thumb{background:var(--m-line-2)!important;}

/* Logo bông hoa đã tách nền (assets/logo-bong-hoa.png): khung chứa để trong suốt ở cả nền sáng và tối */
${P} :is(#sidebar,header) :is(div,span,a):has(> img[src*="logo-bong-hoa"]){background:transparent!important;border-color:transparent!important;box-shadow:none!important;}

/* ---- Icon nét mảnh, một màu theo chữ ---- */
${P} .aurora-picon{filter:none!important;transform:none!important;color:inherit;vertical-align:-.2em;}
${P} .tree-node .aurora-picon{margin-right:8px;}
${P} :is(h2,h3,h4,label,p):not(.flex)>.aurora-picon:first-child{margin-right:7px;}
/* Ô icon trong thẻ: một kiểu xám bạc, không mỗi thẻ một màu */
${P} :is(.saas-card :is(.w-9.h-9,.w-10.h-10,.w-12.h-12),.tool-icon-box):has(>i,>.aurora-picon){background:var(--m-soft)!important;border-color:transparent!important;color:var(--m-text)!important;box-shadow:none!important;}
${P} .saas-card :is(.w-9.h-9,.w-10.h-10,.w-12.h-12)>i{color:inherit!important;}
${P} .aurora-page-badge,${P} .aurora-greet-badge{width:auto!important;height:auto!important;background:none!important;border:0!important;box-shadow:none!important;color:var(--m-mute)!important;}
${P} .aurora-page-badge .aurora-picon{width:19px!important;height:19px!important;}
${P} header.aurora-header .aurora-greet-badge{display:none!important;}

/* ---- Menu trái ---- */
${P} #sidebar,.mono.aurora-sidebar-force-dark #sidebar{background:var(--m-side)!important;border-right:1px solid var(--m-line)!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}
.mono.aurora-sidebar-force-dark #sidebar{--m-side:#0C0E10;--m-line:rgba(255,255,255,.08);--m-hover:#1F2327;--m-ink:#F1F3F5;--m-text:#C6CCD3;--m-mute:#99A2AD;}
${P} #sidebar .sb-divider-line{background:transparent!important;}
${P} #sidebar .sb-group-title{color:var(--m-mute)!important;font-size:11.5px!important;font-weight:500!important;letter-spacing:0!important;text-transform:none!important;}
${P} #sidebar .sb-group-title .kv-i{opacity:0;}
${P} #sidebar .sb-group-title:hover .kv-i,${P} #sidebar .sb-group-title .kv-i:focus{opacity:1;}
${P} #sidebar a.sidebar-item,${P} #sidebar .sb-accordion-trigger{border-radius:8px!important;border:0!important;color:var(--m-text)!important;font-weight:450!important;transition:background-color .12s!important;}
${P} #sidebar .sb-text{font-size:13px;letter-spacing:-.005em;}
${P} #sidebar .sb-nav-svg{width:17px!important;height:17px!important;padding:0!important;background:none!important;box-shadow:none!important;color:var(--m-mute)!important;}
${P} #sidebar a.sidebar-item:not(.active-menu-item):hover,${P} #sidebar .sb-accordion-trigger:not(.sb-accordion-active):hover,${P} #sidebar .sb-footer-item:hover,${P} #sidebar .sb-submenu a:hover,${P} #sidebar #btn-sidebar-toggle:hover{background:var(--m-hover)!important;color:var(--m-ink)!important;}
${P} #sidebar a.active-menu-item,${P} #sidebar .sb-accordion-active{background:var(--m-hover)!important;color:var(--m-ink)!important;box-shadow:none!important;font-weight:550!important;}
${L} #sidebar a.active-menu-item,${L} #sidebar .sb-accordion-active{background:#ECEEF1!important;}
${P} #sidebar a.active-menu-item .sb-nav-svg,${P} #sidebar .sb-accordion-active .sb-nav-svg{color:var(--m-accent)!important;}
${P} #sidebar .sb-nav-svg svg{color:inherit!important;}
${P} #sidebar .sb-accordion-active .sb-arrow{color:var(--m-mute)!important;}
${P} #sidebar .sidebar-item{gap:0!important;}
${P} #sidebar .sb-submenu a{color:var(--m-text)!important;font-weight:450!important;}
${P} #sidebar .sb-footer-box{background:transparent!important;border-top-color:var(--m-line)!important;}
${P} #sidebar #sb-theme-pill{display:none!important;}
${P} #sidebar .ring-2{--tw-ring-shadow:none!important;box-shadow:none!important;background:none!important;}
${P} #kv-mobile-menu{background:var(--m-solid)!important;box-shadow:var(--m-pop)!important;}

/* ---- Thanh trên ---- */
${P} header:not(#presentation-overlay *){background:var(--m-bg)!important;border-bottom:1px solid var(--m-line)!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}
${P} .aurora-search-shell{background:var(--m-soft)!important;border:1px solid transparent!important;box-shadow:none!important;}
${P} .aurora-search-shell:focus-within{background:var(--m-panel)!important;border-color:${F[400]}!important;box-shadow:0 0 0 3px ${rgba(F[500], .14)}!important;}
${P} .aurora-kbd{background:var(--m-panel)!important;color:var(--m-mute)!important;border:1px solid var(--m-line)!important;font-weight:500!important;}
${P} .aurora-theme-btn{background:transparent!important;border:0!important;color:var(--m-mute)!important;}
${P} .aurora-theme-btn:hover,${P} .kvb-btn:hover{background:var(--m-hover)!important;color:var(--m-ink)!important;transform:none!important;}
${P} header.aurora-header .aurora-keep-light{background:none!important;border:0!important;}

/* ---- Nút ---- */
${P} .btn-primary{background:var(--m-solid)!important;border:1px solid transparent!important;color:var(--m-solid-t)!important;box-shadow:none!important;border-radius:8px!important;font-weight:500!important;text-shadow:none!important;}
${P} .btn-primary:hover{background:var(--m-solid-h)!important;box-shadow:none!important;transform:none!important;}
${P} .btn-primary i{color:inherit!important;}
${P} .btn-outline,${P} .aurora-cta-btn,${P} .copy-btn{background:var(--m-panel)!important;border:1px solid var(--m-line-2)!important;color:var(--m-ink)!important;box-shadow:none!important;border-radius:8px!important;font-weight:500!important;transform:none!important;}
${P} .btn-outline:hover,${P} .aurora-cta-btn:hover,${P} .copy-btn:hover{background:var(--m-hover)!important;border-color:var(--m-line-2)!important;color:var(--m-ink)!important;}
${P} :is(.btn-outline,.aurora-cta-btn) :is(i,.aurora-picon){color:var(--m-mute)!important;}

/* ---- Ô nhập, bảng ---- */
${L} .saas-input{background-color:var(--m-panel)!important;border-color:var(--m-line-2)!important;border-radius:8px!important;color:var(--m-ink)!important;}
${P} .saas-input:focus{border-color:${F[400]}!important;box-shadow:0 0 0 3px ${rgba(F[500], .14)}!important;}
${L} table th${X}{background:transparent!important;color:var(--m-mute)!important;border-bottom-color:var(--m-line)!important;}
${L} table td${X}{border-bottom-color:var(--m-line)!important;}
${P} :is(#reportTimeRange,#reportYear){color:var(--m-ink)!important;background-color:var(--m-panel)!important;border-color:var(--m-line-2)!important;}

/* ---- Bước tiến trình, thẻ chọn ---- */
${P} .step-wrap .step-circle{box-shadow:none!important;}
${P} .step-wrap.active .step-circle{background:var(--m-solid)!important;border-color:var(--m-solid)!important;color:#fff!important;}
${P} .step-wrap.completed .step-circle{background:var(--m-panel)!important;border-color:${F[500]}!important;color:var(--m-accent)!important;}
${P} .stepper-line-fill,${P} .progress-bar-fill{background:${F[500]}!important;}
${P} .step-label{color:var(--m-mute)!important;font-weight:450!important;}
${P} .step-wrap.active .step-label{color:var(--m-ink)!important;font-weight:550!important;}
${P} .feature-card.selected{border-color:${F[400]}!important;background:var(--m-panel)!important;box-shadow:0 0 0 1px ${rgba(F[400], .35)}!important;}
${P} #elearning-health-card .er-bar i{filter:saturate(.35)!important;}
/* Mục đang chọn trong menu phụ của từng trang */
${P} :is(main .sidebar-item,.set-menu,.industry-pill,.tree-node){box-shadow:none!important;}
${P} :is(main .sidebar-item,.set-menu,.tree-node):not(.active){color:var(--m-text)!important;font-weight:450!important;}
${P} :is(main .sidebar-item,.set-menu,.industry-pill,.tree-node).active{background:var(--m-hover)!important;color:var(--m-ink)!important;border-color:transparent!important;font-weight:550!important;}
${P} :is(main .sidebar-item,.set-menu,.industry-pill,.tree-node).active :is(i,.aurora-picon){color:var(--m-accent)!important;}

/* ---- Chuông, chữ i, SOP, công cụ nổi ---- */
${P} .kvb-btn{color:var(--m-mute)!important;}
${P} .kvb-dot{background:${F[500]}!important;box-shadow:0 0 0 2px var(--m-bg)!important;}
${P} .kvb-panel{background:var(--m-panel)!important;border-color:var(--m-line)!important;box-shadow:var(--m-pop)!important;color:var(--m-ink)!important;}
${P} .kvb-head{background:transparent!important;border-color:var(--m-line)!important;}
${P} .kvb-item{border-color:var(--m-line)!important;}
${P} .kvb-item:hover{background:var(--m-soft)!important;}
${P} .kvb-ico{background:var(--m-hover)!important;color:var(--m-text)!important;}
${P} .kvb-read,${P} .ckpi-empty a{color:var(--m-accent)!important;}
${P} .kvb-txt small,${P} .ckpi-empty{color:var(--m-mute)!important;}
${P} .kv-i{opacity:.6;border:1px solid var(--m-line-2)!important;color:var(--m-mute)!important;background:none!important;font:500 9.5px/1 'Geist',system-ui,sans-serif!important;width:14px!important;height:14px!important;transition:opacity .12s;}
${P} .kv-i:hover,${P} .kv-i:focus{opacity:1;color:var(--m-accent)!important;border-color:currentColor!important;}
${P} #kv-tipbox{background:#14181C!important;border-radius:8px!important;}
${P} .universal-sop-trigger{background:var(--m-panel)!important;color:var(--m-text)!important;border:1px solid var(--m-line-2)!important;border-right:0!important;border-radius:10px 0 0 10px!important;box-shadow:none!important;filter:none!important;padding:10px 7px!important;}
${P} .universal-sop-trigger:hover{background:var(--m-hover)!important;color:var(--m-ink)!important;}
${P} .universal-sop-trigger span{font-weight:500!important;letter-spacing:.04em!important;}
${P} .universal-sop-drawer{background:var(--m-bg)!important;box-shadow:var(--m-pop)!important;}
${P} .sop-action-card{background:var(--m-panel)!important;border-color:var(--m-line)!important;box-shadow:none!important;transform:none!important;border-radius:12px!important;}
${P} .sop-step-wrapper::before{background:var(--m-line)!important;width:1px!important;}
${P} .sop-step-dot{background:var(--m-panel)!important;border:4px solid ${F[500]}!important;box-shadow:none!important;}
${P} .floating-tool button{width:40px!important;height:40px!important;background:var(--m-panel)!important;color:var(--m-text)!important;border:1px solid var(--m-line-2)!important;box-shadow:var(--m-pop)!important;transform:none!important;}
${P} .floating-tool button:hover{color:var(--m-ink)!important;background:var(--m-hover)!important;}
${P} :is(.modal-content,.widget-panel){border:1px solid var(--m-line)!important;box-shadow:var(--m-pop)!important;border-radius:14px!important;}
${P} .modal:not(#presentation-overlay){backdrop-filter:none!important;background:rgba(12,15,18,.45)!important;}
${P} .wb-tool-btn.active{color:var(--m-accent)!important;}
${P} ::selection{background:${rgba(F[400], .28)};}
${P} :focus-visible{outline:2px solid ${rgba(F[500], .55)};outline-offset:2px;}

/* Thẻ lớn: một kiểu viền mảnh cho mọi trang, không viền theo màu khóa */
${P} main :is(.saas-card.saas-card.saas-card,.saas-card-inner)${X}{border-color:var(--m-line)!important;}
/* Trang Sơ đồ hệ thống ở chế độ sáng: nút và khối nền tối chuyển sang nền trắng, chữ mực */
.mono body.theme-light :is(button,a):is([class*="bg-slate-7"],[class*="bg-slate-8"],[class*="bg-slate-9"]):not(#sidebar *)${X}{background-color:var(--m-panel)!important;border:1px solid var(--m-line-2)!important;color:var(--m-ink)!important;box-shadow:none!important;}
.mono body.theme-light :is(div,span,kbd):is([class*="bg-slate-8"],[class*="bg-slate-9"]):not(#sidebar *):not(#sidebar)${X}{background-color:var(--m-soft)!important;border-color:var(--m-line)!important;}

.mono body.theme-light :is(button,a):is([class*="bg-cyan-6"],[class*="bg-cyan-7"]):not(#sidebar *)${X}{background-color:var(--m-solid)!important;color:var(--m-solid-t)!important;box-shadow:none!important;}
.mono body.theme-light div[class*="-950/"]:not(#sidebar *)${X}{background-color:var(--m-panel)!important;border-color:var(--m-line)!important;}

/* Sơ đồ vận hành (mindmap) */
${P} .mm-d0{background-color:${F[600]}!important;border:0!important;box-shadow:none!important;font-weight:600!important;}
${P} .mm-d1{border-left-color:${F[400]}!important;}
${P} .markmap-link{stroke:var(--m-line-2)!important;}
${P} .k-count,${P} .role-chip.active{background:var(--m-hover)!important;color:var(--m-text)!important;border-color:var(--m-line)!important;}

/* Màu nhấn riêng của từng module (điểm danh, báo cáo E-Learning, Knowledge Hub, SPCB) */
${P} *{--aa-accent:var(--m-accent)!important;--er-accent:var(--m-accent)!important;--kh-accent:var(--m-accent)!important;--kh-accent-ink:var(--m-accent)!important;
  --kh-accent-soft:var(--m-hover)!important;--pa-accent:var(--m-accent)!important;--aurora-accent:var(--m-accent)!important;--aurora-accent-grad:linear-gradient(var(--m-solid),var(--m-solid))!important;}
${P} :is(.er-btn.er-primary,.kh-btn.kh-primary,#sidebar-btn-home.kh-home-active,.pa-btn,.pa-chip,button.bg-kiot-blue){background:var(--m-solid)!important;border-color:transparent!important;color:#fff!important;}

/* ---- Thẻ số liệu ---- */
${P} .kpi-num{font-size:30px!important;line-height:1.15!important;font-weight:600!important;letter-spacing:-.035em!important;font-variant-numeric:tabular-nums;margin:6px 0 3px!important;}
${P} #attendance-alert-card,${P} #elearning-health-card{--aa-line:var(--m-line)!important;--aa-ink:var(--m-ink)!important;--aa-muted:var(--m-mute)!important;--er-line:var(--m-line)!important;--er-ink:var(--m-ink)!important;--er-muted:var(--m-mute)!important;--er-soft:var(--m-soft)!important;border-radius:12px!important;border:1px solid var(--m-line)!important;outline:none!important;box-shadow:none!important;background:var(--m-panel)!important;backdrop-filter:none!important;}
${P} :is(#attendance-alert-card,#elearning-health-card) :is(.aa-eyebrow,.er-eyebrow,.aa-kicker,.er-kicker){color:var(--m-mute)!important;text-transform:none!important;letter-spacing:0!important;font-weight:450!important;font-size:12px!important;}
${P} :is(.ckpi-card,.ckpi-table-wrap){background:var(--m-panel)!important;border-color:var(--m-line)!important;border-radius:12px!important;box-shadow:none!important;}
${P} .ckpi-card.on{border-color:${F[400]}!important;box-shadow:0 0 0 1px ${rgba(F[400], .35)}!important;}
${P} .ckpi-nums{background:var(--m-soft)!important;}
${P} :is(.ckpi-name,.ckpi-nums b,.ckpi-head h3){color:var(--m-ink)!important;font-weight:600!important;letter-spacing:0!important;text-transform:none!important;}
${P} :is(.ckpi-sub,.ckpi-foot,.ckpi-nums small,.ckpi-table th,.ckpi-head span){color:var(--m-mute)!important;font-weight:450!important;text-transform:none!important;}
${P} .ckpi-nums small{font-size:11px!important;}

/* ---- Chữ xám: đủ tương phản (≥ 4.5:1) ---- */
${L} .text-slate-900${X},${L} .text-gray-900${X},${L} .text-slate-800${X},${L} .text-gray-800${X}{color:var(--m-ink)!important;}
${L} .text-slate-700${X},${L} .text-gray-700${X}{color:#2A3138!important;}
${L} .text-slate-600${X},${L} .text-gray-600${X}{color:var(--m-text)!important;}
${L} .text-slate-500${X},${L} .text-gray-500${X}{color:#59626D!important;}
${L} .text-slate-400${X},${L} .text-gray-400${X}{color:var(--m-mute)!important;}
${L} .text-slate-300${X},${L} .text-gray-300${X}{color:#8A939E!important;}
${D} .text-slate-900${X},${D} .text-slate-800${X}{color:var(--m-ink)!important;}
${D} .text-slate-700${X},${D} .text-slate-600${X},${D} .text-gray-600${X}{color:var(--m-text)!important;}
${D} .text-slate-500${X},${D} .text-gray-500${X},${D} .text-slate-400${X},${D} .text-gray-400${X}{color:var(--m-mute)!important;}
${D} .text-slate-300${X},${D} .text-gray-300${X}{color:#C6CCD3!important;}

/* ---- Chế độ tối: bề mặt than trung tính (bỏ ánh tím cũ) ---- */
${D} .bg-white:not(.aurora-keep-light):not(#memoPrintArea):not(#notesWidget *)${X}{background-color:var(--m-panel)!important;}
${D} .bg-slate-50:not(main)${X},${D} [class*="bg-slate-50/"]:not(main)${X},${D} .saas-card-inner,${D} .bg-slate-100:not(main)${X},${D} [class*="bg-slate-100/"]:not(main)${X}{background-color:var(--m-soft)!important;}
${D} :is(.vault-sidebar,.vault-main,.radar-container,.radar-list-pane,#radarFeatureList,#pane-primary,#workspace-tab-bar){background-color:var(--m-bg)!important;}
${D} :is(.saas-input,.text-area-code,select,input:not([type="checkbox"]):not([type="radio"]):not([type="color"]):not(#auroraHeaderSearch),textarea:not(#stickyNoteText))${X}{background-color:var(--m-soft)!important;border-color:var(--m-line-2)!important;color:var(--m-ink)!important;}
${D} :is(select option,select optgroup){background-color:var(--m-soft)!important;}
${D} table th${X}{background:transparent!important;color:var(--m-mute)!important;border-bottom-color:var(--m-line)!important;}
${D} table td${X}{border-bottom-color:var(--m-line)!important;color:var(--m-text);}
${D} :is(tr.selected-row,tbody tr:hover,.hover\\:bg-slate-50:hover,.hover\\:bg-slate-100:hover)${X}{background-color:var(--m-hover)!important;}
${D} :is(.modal-content,.widget-panel,.col-config-dropdown,#notiDropdown){background-color:var(--m-panel)!important;}
${D} #chatHistory{background-color:var(--m-bg)!important;}
${D} .step-wrap:not(.active):not(.completed) .step-circle{background:var(--m-soft)!important;color:var(--m-mute)!important;border-color:var(--m-line-2)!important;}
${D} .industry-pill:not(.active){background:var(--m-panel)!important;border-color:var(--m-line)!important;color:var(--m-text)!important;}
${D} #sop-source-badge{color:var(--m-text)!important;}
`;

const seasonCss = '\n/* ---- Màu nhấn theo mùa (mặc định = Đông) ---- */\n' + `${P}{${seasonVars(WATER)}}\n` +
  Object.entries(SEASONS).map(([k, r]) => `${P}[data-season="${k}"]{${seasonVars(r)}}`).join('\n') + '\n';
const FONT = "@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400..700&display=swap');\n"; // @import phải đứng đầu file
const css = FONT + '@layer mono {\n' + seasonCss + base + '\n/* ---- Ghi đè lớp màu Tailwind (bản dịu) ---- */\n' + out.join('\n') + '\n}\n';
const dest = path.join(ROOT, 'theme-mono.css');
fs.writeFileSync(dest, css);
console.log('Đã ghi', dest, Math.round(css.length / 1024) + ' KB,', out.length, 'luật màu');

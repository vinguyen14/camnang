/*
 * Sinh file theme-mono.css — "Aurora dịu": giữ nguyên giao diện Aurora gốc (bố cục, tím chủ đạo, kính mờ)
 * nhưng giảm độ rực của mọi màu và làm nhạt nền loang, cho bớt màu mè.
 *
 *   node scripts/build_mono_theme.js        (hoặc Antigravity.exe với ELECTRON_RUN_AS_NODE=1)
 *
 * Cách hoạt động:
 *   - Lấy bảng màu Tailwind gốc (scripts/tw-palette.json), giảm độ bão hòa từng màu theo nhóm
 *     (màu trang trí giảm mạnh, màu trạng thái xanh/vàng/đỏ giảm nhẹ để vẫn đọc được ý nghĩa),
 *     rồi ghi đè các lớp bg-/text-/border-/from-/to-… mà trang thật sự dùng.
 *   - Ghi đè vài chỗ Aurora tô gradient tím rực (mục menu đang chọn, nút chính, huy hiệu, nền loang).
 * Muốn tắt, quay lại Aurora rực: localStorage.setItem('kv_ui_theme', 'aurora') rồi tải lại trang.
 *
 * Lớp html.mono do system-config.js gắn sớm trong <head>. Toàn bộ luật nằm trong @layer mono:
 * với !important, luật trong layer thắng mọi luật !important ngoài layer (Aurora, CSS riêng từng trang).
 * Sửa hệ số ở dưới rồi chạy lại script — KHÔNG sửa tay theme-mono.css.
 */
const fs = require('fs');
const path = require('path');

const P = '.mono';
const L = '.mono:not([data-aurora="dark"])';
const D = '.mono[data-aurora="dark"]';
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

// Hệ số giữ lại độ bão hòa (1 = nguyên bản, 0 = xám hoàn toàn)
const SAT = { decor: 0.42, status: 0.68 };
const DECOR = ['purple', 'violet', 'indigo', 'blue', 'sky', 'fuchsia', 'pink', 'cyan', 'teal', 'orange', 'yellow'];
const STATUS = ['emerald', 'green', 'lime', 'amber', 'rose', 'red'];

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
// màu gốc "rgb(a, b, c)" -> hex đã dịu
function mute(rgbStr, k) {
  const [r, g, b] = rgbStr.match(/\d+/g).map(Number);
  const [h, s, l] = rgb2hsl(r, g, b);
  return hsl2hex(h, s * k, l);
}
const muted = {};
DECOR.forEach(n => { muted[n] = {}; SHADES.forEach(s => muted[n][s] = mute(TW[n][s], SAT.decor)); });
STATUS.forEach(n => { muted[n] = {}; SHADES.forEach(s => muted[n][s] = mute(TW[n][s], SAT.status)); });
const V = muted.violet; // tím chủ đạo của Aurora, bản dịu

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

// Chế độ sáng: ghi đè mọi mức. Chế độ tối: Aurora đã tự đổi các mức nhạt/đậm sang nền tối,
// nên chỉ ghi đè các mức "đặc" (nút, chấm, chữ sáng) để không phá phần Aurora tự xử lý.
const DARK_BG = ['400', '500', '600', '700'];
const DARK_TEXT = ['300', '400', '500'];
function emit(name, ramp) {
  for (const s of SHADES) {
    const c = `${name}-${s}`, v = ramp[s];
    const scopes = [L];
    if (DARK_BG.includes(s)) scopes.push(D);
    for (const S of scopes) {
      rule(`${S} .bg-${c},${S} .hover\\:bg-${c}:hover,${S} .group:hover .group-hover\\:bg-${c}`, `background-color:${v}!important`);
      rule(`${S} .border-${c},${S} .hover\\:border-${c}:hover,${S} .focus\\:border-${c}:focus,${S} .border-l-${c},${S} .border-b-${c},${S} .border-t-${c},${S} .border-r-${c},${S} .hover\\:border-l-${c}:hover`, `border-color:${v}!important`);
      rule(`${S} .ring-${c},${S} .focus\\:ring-${c}:focus`, `--tw-ring-color:${v}!important`);
      rule(`${S} .from-${c}`, `--tw-gradient-from:${v} var(--tw-gradient-from-position)!important;--tw-gradient-to:transparent var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)!important`);
      rule(`${S} .via-${c}`, `--tw-gradient-stops:var(--tw-gradient-from),${v} var(--tw-gradient-via-position),var(--tw-gradient-to)!important`);
      rule(`${S} .to-${c}`, `--tw-gradient-to:${v} var(--tw-gradient-to-position)!important`);
      rule(`${S} .accent-${c}`, `accent-color:${v}!important`);
    }
    const tScopes = [L];
    if (DARK_TEXT.includes(s)) tScopes.push(D);
    for (const S of tScopes) rule(`${S} .text-${c},${S} .hover\\:text-${c}:hover,${S} .group:hover .group-hover\\:text-${c}`, `color:${v}!important`);
  }
  // các mức trong suốt (bg-purple-500/10 …): giữ độ trong, đổi sang màu dịu
  for (const s of ['400', '500', '600']) for (const a of ['5', '10', '15', '20', '30']) {
    const hex = ramp[s];
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    rule(`${P} .bg-${name}-${s}\\/${a}`, `background-color:rgba(${r},${g},${b},${Number(a) / 100})!important`);
  }
}
Object.entries(muted).forEach(([n, r]) => emit(n, r));

const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

const base = `
/* ======================================================================
   AURORA DỊU — Aurora gốc, giảm độ rực màu
   File SINH TỰ ĐỘNG bởi scripts/build_mono_theme.js — đừng sửa tay.
   ====================================================================== */

/* Một font cho toàn hệ thống: Inter. Trước đây lẫn Fraunces (chữ có chân), Fira Code, Nunito, font mono của Tailwind…
   Giữ font riêng cho: biểu tượng Font Awesome, vùng code/console thật, phím tắt, và mẫu in biên bản (#memoPrintArea). */
${P} body,${P} body :not(i):not([class*="fa-"]):not(pre):not(pre *):not(code):not(code *):not(kbd):not(.CodeMirror):not(.CodeMirror *):not(.code-textarea):not(#consoleBody):not(#consoleBody *):not(#memoPrintArea *){font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif!important;}
${P} .markmap foreignObject *{font-family:'Inter',system-ui,sans-serif!important;}

/* Nền loang: nhạt và ít màu hơn */
${L} body{background-image:
  radial-gradient(circle at 8% 12%, ${rgba(V[300], .18)} 0%, transparent 42%),
  radial-gradient(circle at 92% 16%, ${rgba(muted.orange[200], .14)} 0%, transparent 40%),
  radial-gradient(circle at 82% 86%, ${rgba(muted.pink[200], .12)} 0%, transparent 44%),
  radial-gradient(circle at 18% 88%, ${rgba(muted.indigo[100], .2)} 0%, transparent 46%)!important;}
${D} body{background-image:
  radial-gradient(circle at 10% 10%, ${rgba(V[500], .09)} 0%, transparent 42%),
  radial-gradient(circle at 90% 12%, ${rgba(muted.pink[500], .05)} 0%, transparent 40%),
  radial-gradient(circle at 78% 86%, ${rgba(muted.indigo[500], .07)} 0%, transparent 46%)!important;}
${P} .aurora-blob{opacity:.45!important;}
${P} .aurora-picon{filter:saturate(.55)!important;}

/* Menu trái: mục đang chọn tím dịu, không gradient, bóng nhẹ */
${P} #sidebar a.sidebar-item:not(.active-menu-item):hover,${P} #sidebar .sb-accordion-trigger:not(.sb-accordion-active):hover{background:${rgba(V[500], .08)}!important;color:${V[700]}!important;}
${P} #sidebar a.active-menu-item,${P} #sidebar .sb-accordion-active{background:${V[600]}!important;color:#fff!important;box-shadow:0 4px 12px -4px ${rgba(V[600], .35)}!important;}
${D} #sidebar a.sidebar-item:not(.active-menu-item):hover,${D} #sidebar .sb-accordion-trigger:not(.sb-accordion-active):hover{color:${V[300]}!important;}
${P} #kv-mobile-menu{background:${V[600]}!important;box-shadow:0 8px 22px -8px ${rgba(V[700], .45)}!important;}

/* Nút chính */
${P} .btn-primary{background:${V[600]}!important;box-shadow:0 4px 12px -4px ${rgba(V[600], .35)}!important;}
${P} .btn-primary:hover{background:${V[700]}!important;box-shadow:0 6px 16px -4px ${rgba(V[700], .4)}!important;}

/* Huy hiệu tiêu đề trang / lời chào */
${P} .aurora-page-badge,${P} .aurora-greet-badge{background:${rgba(V[500], .1)}!important;border-color:${rgba(V[500], .18)}!important;box-shadow:none!important;}
${D} .aurora-page-badge,${D} .aurora-greet-badge{background:${rgba(V[400], .16)}!important;border-color:${rgba(V[400], .26)}!important;}

/* Chỗ trang tự tô màu cứng (vòng bước, đường tiến độ, nút SOP, thanh % ngành…): giữ màu nhưng làm dịu */
${P} .step-wrap.active .step-circle,${P} .step-wrap.completed .step-circle,${P} .stepper-line-fill,${P} .universal-sop-trigger,${P} .progress-bar-fill,${P} #elearning-health-card .er-bar i,${P} .aurora-cta-btn{filter:saturate(.5)!important;}

/* Thẻ đang chọn & thanh bước (tối) */
${D} .feature-card.selected{background:${rgba(V[700], .22)}!important;border-color:${V[400]}!important;box-shadow:0 0 0 1px ${rgba(V[400], .35)}!important;}
${D} .step-wrap.active .step-circle{background:${V[600]}!important;border-color:${V[400]}!important;box-shadow:0 0 0 4px ${rgba(V[500], .18)}!important;}
`;

const css = '@layer mono {\n' + base + '\n/* ---- Ghi đè lớp màu Tailwind (bản dịu) ---- */\n' + out.join('\n') + '\n}\n';
const dest = path.join(ROOT, 'theme-mono.css');
fs.writeFileSync(dest, css);
console.log('Đã ghi', dest, Math.round(css.length / 1024) + ' KB,', out.length, 'luật màu');

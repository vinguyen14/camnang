/**
 * GĐ 4 · KIỂM TRA AN TOÀN TRƯỚC KHI ĐÓNG GÓI (release) - 10/12/2026
 * Hàm thuần (không chạm git / file) để test được: scripts/test_release.js.
 * Dùng bởi: node scripts/backup_manager.js release --files <file...> -m "Nội dung commit" [--dry-run]
 *
 * Quy tắc:
 *  - Chỉ đóng gói trên NHÁNH RIÊNG (không main/master, không detached HEAD) -> push nhánh đó, mở PR để duyệt.
 *  - Chỉ commit đúng các file được liệt kê (không bao giờ add -A).
 *  - Từ chối file chỉ lưu trên máy / có thể chứa dữ liệu nhạy cảm (BACKLOG, mirror .txt, _backups, agents, .env, khóa...).
 *  - Quét các dòng THÊM MỚI trong diff: thấy token / khóa API / mật khẩu viết cứng, email người thật, mã nhân viên -> dừng.
 */
'use strict';

const PROTECTED_BRANCHES = ['main', 'master', 'HEAD', 'gh-pages'];

// [mẫu, lý do]
const FORBIDDEN_FILES = [
  [/^BACKLOG\.md$/i, 'BACKLOG.md chỉ lưu trên máy'],
  [/\.txt$/i, 'file .txt (bản song sinh / ghi chú) chỉ lưu trên máy'],
  [/^trainer_database\.js$/i, 'bản song sinh của code.js, chỉ lưu trên máy'],
  [/^(_backups|agents|scratch|node_modules)\//i, 'thư mục chỉ lưu trên máy'],
  [/(^|\/)\.env(\.|$)/i, 'file biến môi trường (.env) có thể chứa bí mật'],
  [/(^|\/)(credentials|secrets?|token)[^/]*\.(json|js|txt|ya?ml)$/i, 'file có thể chứa thông tin đăng nhập'],
  [/settings\.local\.json$/i, 'cài đặt cá nhân của Claude'],
  [/\.(pem|key|p12|pfx|keystore)$/i, 'file khóa bảo mật'],
  [/\.(xlsx|xls|csv)$/i, 'file dữ liệu (có thể chứa danh sách học viên) không đưa lên repo công khai']
];

// [mẫu, mô tả] — quét trên các dòng thêm mới
const SECRET_PATTERNS = [
  [/AIza[0-9A-Za-z_\-]{30,}/, 'Google API key'],
  [/\bsk-(?:ant-|proj-)?[A-Za-z0-9_\-]{20,}/, 'khóa API (OpenAI / Anthropic)'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'khóa riêng (private key)'],
  [/\bya29\.[0-9A-Za-z_\-]{20,}/, 'Google OAuth access token'],
  [/\b(?:api[_-]?token|api[_-]?key|secret|password|passwd|mật khẩu)\b\s*[:=]\s*['"][^'"\s]{6,}['"]/i, 'mật khẩu / token viết cứng'],
  [/[?&]token=[A-Za-z0-9_\-]{12,}/, 'token nằm trong URL']
];

// [mẫu, mô tả, cho phép(v)] — dữ liệu cá nhân trên các dòng thêm mới. Email mẫu / email chung của phòng được phép.
const PLACEHOLDER_EMAIL = /^(ten\.ho\d*|a\.nv|[a-z]\d*|daotao|lnd|example|test\d*|hv\d*|user\d*|noreply|no-reply)@/i;
const PII_PATTERNS = [
  // Email dính liền (VD "a@kiotviet.comb@kiotviet.com"): bỏ phần đuôi ".com" của email trước rồi mới so với email mẫu
  [/\b[a-z0-9._%+-]+@(?:kiotviet\.com|kiotviet\.vn|citigo\.com\.vn|citigo\.com|gmail\.com)\b/, 'email người thật (dùng email mẫu như ten.ho@kiotviet.com)', (v) => PLACEHOLDER_EMAIL.test(v.replace(/^.*\.(?:com|vn)(?=[a-z0-9])/i, ''))],
  [/\b(?:HN|SG|DN|CT|BT|HP|NT|QN|HCM)\d{5}\b/, 'mã nhân viên thật (dùng mã mẫu như NV00001)']
];

const norm = (f) => String(f || '').replace(/\\/g, '/').replace(/^\.\//, '').trim();

/**
 * @param {object} o { branch, files, message, exists(f)->bool, changed: Set|Array của file đang thay đổi (git status), staged: file đã stage sẵn }
 * @returns {{ ok, errors: string[], warnings: string[], files: string[] }}
 */
function planRelease(o) {
  const errors = [], warnings = [];
  const branch = String(o.branch || '').trim();
  if (!branch) errors.push('Không xác định được nhánh hiện tại.');
  else if (PROTECTED_BRANCHES.indexOf(branch) !== -1) errors.push(`Đang ở nhánh "${branch}". Hãy tạo nhánh riêng từ origin/main (git checkout -b <ten-nhanh> origin/main) rồi chạy lại — thay đổi lên main phải đi qua PR.`);

  const files = Array.from(new Set((o.files || []).map(norm).filter(Boolean)));
  if (!files.length) errors.push('Chưa liệt kê file cần đóng gói: --files <file1> <file2> ... (không dùng "đóng gói tất cả").');
  if (!String(o.message || '').trim()) errors.push('Thiếu nội dung commit: -m "..." hoặc --message-file <file>.');

  const changed = new Set(Array.from(o.changed || []).map(norm));
  const valid = [];
  files.forEach(f => {
    if (f === '.' || /[*?]/.test(f) || /^-/.test(f)) { errors.push(`"${f}" không hợp lệ — phải là đường dẫn file cụ thể.`); return; }
    if (/(^|\/)\.\.(\/|$)/.test(f)) { errors.push(`"${f}" nằm ngoài repo.`); return; }
    const bad = FORBIDDEN_FILES.find(([re]) => re.test(f));
    if (bad) { errors.push(`Không được đóng gói ${f}: ${bad[1]}.`); return; }
    const exists = o.exists ? o.exists(f) : true;
    if (!exists && !changed.has(f)) { errors.push(`Không tìm thấy file ${f}.`); return; }
    if (!changed.has(f)) { warnings.push(`${f} không có thay đổi nào — sẽ bỏ qua.`); return; }
    valid.push(f);
  });

  const extraStaged = Array.from(o.staged || []).map(norm).filter(f => files.indexOf(f) === -1);
  if (extraStaged.length) errors.push(`Đang có file khác đã "git add" sẵn ngoài danh sách: ${extraStaged.join(', ')}. Bỏ stage (git restore --staged <file>) hoặc thêm vào --files.`);

  const left = Array.from(changed).filter(f => files.indexOf(f) === -1 && !FORBIDDEN_FILES.some(([re]) => re.test(f)));
  if (left.length) warnings.push(`Còn ${left.length} file đang sửa KHÔNG được đóng gói lần này: ${left.slice(0, 8).join(', ')}${left.length > 8 ? ', …' : ''}.`);

  const effective = valid;
  if (files.length && !effective.length && !errors.length) errors.push('Không file nào trong danh sách có thay đổi — không có gì để đóng gói.');
  return { ok: !errors.length, errors, warnings, files: effective };
}

/** Quét diff (git diff --cached -U0): chỉ các dòng thêm mới. Trả [{ file, line, kind, preview }] */
function scanDiffForSecrets(diffText) {
  const hits = [];
  let file = '', line = 0;
  String(diffText || '').split(/\r?\n/).forEach(l => {
    if (l.startsWith('+++ ')) { file = norm(l.slice(4).replace(/^b\//, '')); return; }
    const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (h) { line = +h[1]; return; }
    if (l.startsWith('+') && !l.startsWith('+++')) {
      const text = l.slice(1);
      SECRET_PATTERNS.forEach(([re, kind]) => {
        const m = text.match(re);
        if (m) hits.push({ file, line, kind, preview: mask(m[0]) });
      });
      // Dữ liệu cá nhân (B1 bảo mật): email người thật, mã nhân viên
      PII_PATTERNS.forEach(([re, kind, allow]) => {
        (text.match(new RegExp(re.source, 'gi')) || []).forEach(v => {
          if (!allow || !allow(v)) hits.push({ file, line, kind, preview: mask(v) });
        });
      });
      line++;
    }
  });
  return hits;
}

const mask = (s) => (s.length <= 8 ? '****' : s.slice(0, 4) + '…' + '*'.repeat(4));

/** Danh sách file từ "git status --porcelain=v1 -z" */
function parsePorcelainZ(out) {
  const parts = String(out || '').split('\0').filter(Boolean);
  const changed = [], staged = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const x = p[0], y = p[1], f = norm(p.slice(3));
    if (x === 'R' || x === 'C') i++; // tên cũ đi kèm
    changed.push(f);
    if (x !== ' ' && x !== '?') staged.push(f);
  }
  return { changed, staged };
}

/** Link mở PR từ remote GitHub */
function prLink(remoteUrl, branch) {
  const m = String(remoteUrl || '').trim().match(/github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/i);
  return m ? `https://github.com/${m[1]}/${m[2]}/pull/new/${branch}` : '';
}

module.exports = { planRelease, scanDiffForSecrets, parsePorcelainZ, prLink, FORBIDDEN_FILES, SECRET_PATTERNS, PII_PATTERNS, PROTECTED_BRANCHES };

/**
 * Kiểm thử GĐ 4 - lệnh release an toàn (scripts/release_lib.js + backup_manager.js). Không chạm git thật.
 * Chạy: node scripts/test_release.js
 */
const fs = require('fs');
const path = require('path');
const R = require('./release_lib.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
}

const base = { branch: 'gd4-lenh-release', files: ['scripts/a.js', 'index.html'], message: 'GĐ4: test', changed: ['scripts/a.js', 'index.html', 'BACKLOG.md'], staged: [], exists: () => true };
const plan = (o) => R.planRelease(Object.assign({}, base, o));

check('Trường hợp chuẩn: đạt, đúng 2 file', plan({}).ok && plan({}).files.join() === 'scripts/a.js,index.html', plan({}));
check('Chặn nhánh main', !plan({ branch: 'main' }).ok && /main/.test(plan({ branch: 'main' }).errors[0]));
check('Chặn detached HEAD / master', !plan({ branch: 'HEAD' }).ok && !plan({ branch: 'master' }).ok);
check('Bắt buộc liệt kê file', !plan({ files: [] }).ok);
check('Bắt buộc nội dung commit', !plan({ message: '  ' }).ok);
check('Chặn "." và ký tự đại diện (không add tất cả)', !plan({ files: ['.'] }).ok && !plan({ files: ['*.js'] }).ok);
check('Chặn đường dẫn ra ngoài repo', !plan({ files: ['../x.js'], changed: ['../x.js'] }).ok);
['BACKLOG.md', 'trainer-utils js.txt', 'trainer_database.js', '_backups/x/a.js', 'agents/alerts/input.json', '.env', 'config/.env.local',
  'credentials.json', '.claude/settings.local.json', 'key.pem', 'danh-sach-hoc-vien.xlsx', 'roster.csv']
  .forEach(f => check(`Chặn file nhạy cảm / chỉ lưu máy: ${f}`, !plan({ files: [f], changed: [f] }).ok));
check('Đường dẫn kiểu Windows được chuẩn hóa', plan({ files: ['scripts\\a.js'] }).files.indexOf('scripts/a.js') !== -1);
check('File không tồn tại và không phải file bị xóa -> lỗi', !plan({ files: ['nope.js'], exists: () => false }).ok);
check('File đã xóa (có trong git status) -> được đóng gói', plan({ files: ['old.js'], changed: ['old.js'], exists: () => false }).ok);
check('File không thay đổi -> cảnh báo, không commit', (() => { const p = plan({ files: ['scripts/a.js', 'same.js'] }); return p.ok && p.files.join() === 'scripts/a.js' && p.warnings.some(w => /same\.js/.test(w)); })());
check('File bị từ chối không nằm trong danh sách đóng gói', plan({ files: ['scripts/a.js', 'BACKLOG.md'] }).files.join() === 'scripts/a.js');
check('Không file nào thay đổi -> lỗi', !plan({ files: ['same.js'] }).ok);
check('Có file khác đã stage sẵn -> lỗi', !plan({ staged: ['secret.js'] }).ok);
check('Cảnh báo file đang sửa nhưng không đóng gói (bỏ qua BACKLOG)', (() => { const p = plan({ changed: ['scripts/a.js', 'index.html', 'other.js', 'BACKLOG.md'] }); return p.warnings.some(w => /other\.js/.test(w) && !/BACKLOG/.test(w)); })());

// Quét bí mật trong diff — giá trị giả được GHÉP lúc chạy để chính file test không bị lệnh release chặn
const j = (...p) => p.join('');
const diff = [
  'diff --git a/x.js b/x.js', '--- a/x.js', '+++ b/x.js', '@@ -10,0 +11,4 @@',
  j("+const key = '", 'AI', 'za', 'SyA1234567890abcdefghijklmnopqrstu', "';"),
  j('+const API_', "TOKEN = '", 'kvtoken_abcdef123', "';"),
  j('+fetch(url + "?to', 'ken=', 'abcdefghijklmnop")'),
  '+const ok = getScriptProp("API_TOKEN");',
  j('-const old = "', 'gh', 'p_', 'abcdefghijklmnopqrstuvwxyz0123456789";')
].join('\n');
const hits = R.scanDiffForSecrets(diff);
check('Phát hiện Google API key ở đúng dòng', hits.some(h => /Google API key/.test(h.kind) && h.file === 'x.js' && h.line === 11), hits);
check('Phát hiện token viết cứng', hits.some(h => /viết cứng/.test(h.kind) && h.line === 12));
check('Phát hiện token trong URL', hits.some(h => /URL/.test(h.kind) && h.line === 13));
check('Không báo nhầm đọc token từ Script Properties', !hits.some(h => h.line === 14));
check('Bỏ qua dòng bị xóa (-)', !hits.some(h => /GitHub/.test(h.kind)));
check('Che giá trị khi báo lỗi', hits.every(h => !/abcdefghijklmnop/.test(h.preview)));
check('Diff sạch -> không báo', R.scanDiffForSecrets('+++ b/a.js\n@@ -1 +1 @@\n+const a = 1;').length === 0);
// Dữ liệu cá nhân (B1): email người thật / mã nhân viên — giá trị giả được ghép lúc chạy
const piiDiff = ['+++ b/p.html', '@@ -0,0 +1,5 @@',
  j('+<td>', 'nguyen.van.thuc', '@kiot', 'viet.com</td>'),
  j('+mail: ', 'someone.real', '@gm', 'ail.com'),
  j('+<td>', 'SG', '0', '2713</td>'),
  '+placeholder="ten.ho@kiotviet.com" a@kiotviet.com daotao@kiotviet.com',
  '+<td>NV00001</td>'
].join('\n');
const pii = R.scanDiffForSecrets(piiDiff);
check('Chặn email công ty / Gmail của người thật', pii.filter(h => /email/.test(h.kind)).map(h => h.line).join() === '1,2', pii);
check('Chặn mã nhân viên thật', pii.some(h => /mã nhân viên/.test(h.kind) && h.line === 3));
check('Cho phép email mẫu, email chung của phòng, mã NV mẫu', !pii.some(h => h.line >= 4));
check('Che giá trị cá nhân khi báo lỗi', pii.every(h => !/thuc|real|2713/.test(h.preview)));
check('Email mẫu dính liền được phép; email thật dính liền vẫn bị chặn', R.scanDiffForSecrets('+++ b/t.html\n@@ -0,0 +1,2 @@\n+VD: ten.ho@kiotviet.comten.ho2@kiotviet.com\n' + j('+', 'ten.ho@kiotviet.com', 'thuc.nguyen', '@kiot', 'viet.com')).map(h => h.line).join() === '2');

// git status
const st = R.parsePorcelainZ(' M index.html\0M  scripts/a.js\0?? new file.js\0R  b.js\0a.js\0');
check('Đọc git status: thay đổi / đã stage / file mới / đổi tên', st.changed.join('|') === 'index.html|scripts/a.js|new file.js|b.js' && st.staged.join('|') === 'scripts/a.js|b.js', st);
check('Link PR từ remote https / ssh', R.prLink('https://github.com/vinguyen14/camnang.git', 'x') === 'https://github.com/vinguyen14/camnang/pull/new/x' && R.prLink('git@github.com:vinguyen14/camnang.git', 'y').endsWith('/pull/new/y'));

// backup_manager.js không còn bản release cũ
const bm = fs.readFileSync(path.join(__dirname, 'backup_manager.js'), 'utf8').split(/\r?\n/).filter(l => !/^\s*\/\//.test(l)).join('\n'); // bỏ dòng chú thích
check('backup_manager.js: bỏ add -A, push main, folder ver n+', !/add', '-A'|add -A/.test(bm) && !/push origin main/.test(bm) && !/releaseVersionFolderAndCommit/.test(bm));
check('backup_manager.js: chạy test trước, push đúng nhánh', /run_all_tests\.js/.test(bm) && /\['push', '-u', 'origin', branch\]/.test(bm));

const passed = results.filter(x => x.pass).length;
console.log(`\nKẾT QUẢ: ${passed}/${results.length} PASS`);
process.exit(passed === results.length ? 0 : 1);

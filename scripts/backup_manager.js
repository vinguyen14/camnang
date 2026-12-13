/**
 * TRAINER OS - BACKUP & ROLLBACK (UNDO) MANAGER
 * Hỗ trợ tạo bản chụp (snapshot), hoàn tác (undo/rollback) và quản lý backlog an toàn.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const BACKUP_ROOT = path.join(PROJECT_ROOT, '_backups');
const BACKLOG_FILE = path.join(PROJECT_ROOT, 'BACKLOG.md');

// Đảm bảo thư mục _backups tồn tại
if (!fs.existsSync(BACKUP_ROOT)) {
    fs.mkdirSync(BACKUP_ROOT, { recursive: true });
}

function getTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function getFormattedDate() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Lấy danh sách file cần backup (HTML, JS, TXT, MD, JSON)
function getSourceFiles(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let files = [];
    for (const entry of entries) {
        if (entry.name === '_backups' || entry.name === 'node_modules' || entry.name === '.git') continue;
        const fullPath = path.join(dir, entry.name);
        if (entry.isFile()) {
            const ext = path.extname(entry.name).toLowerCase();
            if (['.html', '.js', '.txt', '.md', '.json', '.gitignore'].includes(ext)) {
                files.push(fullPath);
            }
        }
    }
    return files;
}

// 1. TẠO BẢN SAO LƯU (SNAPSHOT)
function createSnapshot(description = 'Manual checkpoint') {
    const ts = getTimestamp();
    const cleanDesc = description.replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1EA0-\u1EF9]/g, '_').slice(0, 40);
    const snapshotName = `snapshot_${ts}_${cleanDesc}`;
    const targetDir = path.join(BACKUP_ROOT, snapshotName);

    fs.mkdirSync(targetDir, { recursive: true });

    const files = getSourceFiles(PROJECT_ROOT);
    let copiedCount = 0;

    for (const f of files) {
        const dest = path.join(targetDir, path.basename(f));
        fs.copyFileSync(f, dest);
        copiedCount++;
    }

    // Ghi metadata file
    const meta = {
        snapshotId: snapshotName,
        createdAt: new Date().toISOString(),
        formattedDate: getFormattedDate(),
        description: description,
        filesCount: copiedCount
    };
    fs.writeFileSync(path.join(targetDir, 'metadata.json'), JSON.stringify(meta, null, 2), 'utf8');

    // Cập nhật BACKLOG.md
    if (fs.existsSync(BACKLOG_FILE)) {
        let backlog = fs.readFileSync(BACKLOG_FILE, 'utf8');
        const entry = `| **\`${snapshotName}\`** | \`${getFormattedDate()}\` | ✅ Đã lưu (\`_backups/${snapshotName}\`) | ${description} (${copiedCount} files) |\n`;
        if (backlog.includes('## 📦 DANH SÁCH BẢN SAO LƯU CỤC BỘ')) {
            backlog = backlog.replace(/(## 📦 DANH SÁCH BẢN SAO LƯU CỤC BỘ[^\n]*\n\n\|[^\n]*\n\|[^\n]*\n)/, `$1${entry}`);
            fs.writeFileSync(BACKLOG_FILE, backlog, 'utf8');
        }
    }

    console.log(`✅ [BACKUP TẠO THÀNH CÔNG] Mã: ${snapshotName}`);
    console.log(`   - Số file lưu vết: ${copiedCount}`);
    console.log(`   - Thư mục: _backups/${snapshotName}`);
    return snapshotName;
}

// 2. LIỆT KÊ DANH SÁCH BẢN SAO LƯU
function listSnapshots() {
    const entries = fs.readdirSync(BACKUP_ROOT, { withFileTypes: true });
    const snapshots = [];

    for (const e of entries) {
        if (e.isDirectory()) {
            const metaFile = path.join(BACKUP_ROOT, e.name, 'metadata.json');
            let info = { snapshotId: e.name, description: 'No description', formattedDate: '--', filesCount: 0 };
            if (fs.existsSync(metaFile)) {
                try {
                    info = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
                } catch (err) {}
            } else {
                const count = fs.readdirSync(path.join(BACKUP_ROOT, e.name)).length;
                info.filesCount = count;
            }
            snapshots.push(info);
        }
    }

    snapshots.sort((a, b) => b.snapshotId.localeCompare(a.snapshotId));

    console.log('\n📦 DANH SÁCH CÁC BẢN SAO LƯU (BACKLOG SNAPSHOTS):');
    console.log('--------------------------------------------------------------------------------');
    if (snapshots.length === 0) {
        console.log('   (Chưa có bản backup nào)');
    } else {
        snapshots.forEach((s, idx) => {
            console.log(`[${idx + 1}] ID: ${s.snapshotId}`);
            console.log(`    Thời gian : ${s.formattedDate || '--'}`);
            console.log(`    Mô tả     : ${s.description || 'Baseline'}`);
            console.log(`    Số files  : ${s.filesCount}`);
            console.log('--------------------------------------------------------------------------------');
        });
    }
    return snapshots;
}

// 3. HOÀN TÁC / QUAY VỀ PHIÊN BẢN TRƯỚC (ROLLBACK)
function rollbackTo(targetSnapshotId) {
    if (!targetSnapshotId) {
        console.error('❌ Vui lòng cung cấp mã snapshot cần rollback! (Dùng lệnh list để xem mã)');
        process.exit(1);
    }

    const sourceDir = path.join(BACKUP_ROOT, targetSnapshotId);
    if (!fs.existsSync(sourceDir)) {
        console.error(`❌ Không tìm thấy bản backup có mã [${targetSnapshotId}] trong thư mục _backups!`);
        process.exit(1);
    }

    console.log(`\n🔄 BẮT ĐẦU QUY TRÌNH ROLLBACK (UNDO) VỀ PHIÊN BẢN: ${targetSnapshotId}`);

    // BƯỚC 3.1: Tự động chụp ngay một bản "Cứu hộ an toàn" (Safety checkpoint) của trạng thái hiện tại
    console.log('1. Đang tạo điểm phục hồi an toàn trước khi hoàn tác...');
    const safetyTs = getTimestamp();
    const safetyDir = path.join(BACKUP_ROOT, `safety_before_rollback_${safetyTs}`);
    fs.mkdirSync(safetyDir, { recursive: true });

    const currentFiles = getSourceFiles(PROJECT_ROOT);
    for (const f of currentFiles) {
        fs.copyFileSync(f, path.join(safetyDir, path.basename(f)));
    }
    console.log(`   -> Đã lưu chốt an toàn tại: _backups/safety_before_rollback_${safetyTs}`);

    // BƯỚC 3.2: Khôi phục toàn bộ file từ snapshot mục tiêu vào thư mục làm việc
    console.log('2. Đang khôi phục các tệp từ bản backup mục tiêu...');
    const backupFiles = fs.readdirSync(sourceDir);
    let restoredCount = 0;

    for (const file of backupFiles) {
        if (file === 'metadata.json') continue;
        const srcFile = path.join(sourceDir, file);
        const destFile = path.join(PROJECT_ROOT, file);
        fs.copyFileSync(srcFile, destFile);
        restoredCount++;
    }

    console.log(`   -> Đã khôi phục thành công ${restoredCount} tệp mã nguồn!`);

    // BƯỚC 3.3: Ghi nhận sự kiện Rollback vào BACKLOG.md
    if (fs.existsSync(BACKLOG_FILE)) {
        let backlog = fs.readFileSync(BACKLOG_FILE, 'utf8');
        const entry = `| **\`rollback_${safetyTs}\`** | \`${getFormattedDate()}\` | 🔄 ĐÃ HOÀN TÁC (ROLLBACK) | Hoàn tác toàn bộ hệ thống về mốc [${targetSnapshotId}] (${restoredCount} files khôi phục) |\n`;
        if (backlog.includes('## 📦 DANH SÁCH BẢN SAO LƯU CỤC BỘ')) {
            backlog = backlog.replace(/(## 📦 DANH SÁCH BẢN SAO LƯU CỤC BỘ[^\n]*\n\n\|[^\n]*\n\|[^\n]*\n)/, `$1${entry}`);
            fs.writeFileSync(BACKLOG_FILE, backlog, 'utf8');
        }
    }

    console.log('3. Hoàn tất cập nhật BACKLOG.md!');
    console.log(`\n🎉 [HOÀN TÁC THÀNH CÔNG] Toàn bộ mã nguồn đã quay về nguyên trạng phiên bản: ${targetSnapshotId}\n`);
}

// 4. HỖ TRỢ HOÀN TÁC GIT COMMIT (GIT UNDO)
function undoLastGitCommit(mode = 'soft') {
    const gitPath = 'C:\\Users\\vi.nln\\AppData\\Local\\Programs\\Git\\cmd\\git.exe';
    if (!fs.existsSync(gitPath)) {
        console.error('❌ Không tìm thấy git.exe!');
        return;
    }

    try {
        if (mode === 'soft') {
            console.log('🔄 Đang hoàn tác Commit gần nhất (giữ nguyên file đang sửa để bạn kiểm tra lại)...');
            execSync(`"${gitPath}" -C "${PROJECT_ROOT}" reset --soft HEAD~1`, { stdio: 'inherit' });
            console.log('✅ Đã rút lại commit gần nhất! Các file sửa đổi vẫn được giữ nguyên để bạn preview và tinh chỉnh.');
        } else if (mode === 'revert') {
            console.log('🔄 Đang tạo commit đảo ngược (git revert) an toàn trên GitHub...');
            execSync(`"${gitPath}" -C "${PROJECT_ROOT}" revert HEAD --no-edit`, { stdio: 'inherit' });
            console.log('✅ Đã tạo commit đảo ngược phiên bản an toàn, sẵn sàng đẩy lên GitHub.');
        }
    } catch (err) {
        console.error('❌ Lỗi thao tác Git:', err.message);
    }
}

// 5. ĐÓNG GÓI AN TOÀN (GĐ 4 - 10/12/2026) - CHỈ CHẠY KHI USER ĐÃ "OKE"
// Thay cho bản cũ (add -A, push thẳng main, tạo folder ver n+). Kiểm tra điều kiện nằm ở scripts/release_lib.js.
//   node scripts/backup_manager.js release --files a.js b.html -m "Nội dung commit" [--message-file f.txt] [--dry-run]
// Thứ tự: kiểm tra nhánh + danh sách file -> chạy toàn bộ test -> snapshot -> git add đúng file -> quét bí mật -> commit -> push nhánh -> in link PR.
function findGit() {
    const { spawnSync } = require('child_process');
    const fixed = 'C:\\Users\\vi.nln\\AppData\\Local\\Programs\\Git\\cmd\\git.exe';
    if (fs.existsSync(fixed)) return fixed;
    const r = spawnSync('git', ['--version'], { encoding: 'utf8' });
    return r.status === 0 ? 'git' : null;
}

function parseReleaseArgs(argv) {
    const o = { files: [], message: '', dryRun: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--files') { while (argv[i + 1] && !/^--?[a-z]/i.test(argv[i + 1])) o.files.push(argv[++i]); }
        else if (a === '-m' || a === '--message') o.message = argv[++i] || '';
        else if (a === '--message-file') o.message = fs.readFileSync(path.resolve(argv[++i] || ''), 'utf8');
        else if (a === '--dry-run') o.dryRun = true;
        else o.unknown = (o.unknown || []).concat(a);
    }
    return o;
}

function safeRelease(argv) {
    const { spawnSync } = require('child_process');
    const R = require('./release_lib.js');
    const opt = parseReleaseArgs(argv);
    if (opt.unknown) {
        console.error('❌ Tham số không hiểu: ' + opt.unknown.join(' ') + ' (lệnh release mới không còn tạo folder ver n+; dùng --files ... -m "...")');
        process.exitCode = 1; return;
    }
    const gitPath = findGit();
    if (!gitPath) { console.error('❌ Không tìm thấy git.'); process.exitCode = 1; return; }
    const git = (args, allowFail) => {
        const r = spawnSync(gitPath, ['-C', PROJECT_ROOT].concat(args), { encoding: 'utf8' });
        if (r.status !== 0 && !allowFail) throw new Error('git ' + args.join(' ') + ': ' + (r.stderr || r.stdout || '').trim());
        return r;
    };

    try {
        const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
        const st = R.parsePorcelainZ(git(['status', '--porcelain=v1', '-z', '-uall']).stdout);
        const plan = R.planRelease({
            branch, files: opt.files, message: opt.message, changed: st.changed, staged: st.staged,
            exists: (f) => fs.existsSync(path.join(PROJECT_ROOT, f))
        });
        console.log(`📦 Nhánh: ${branch}`);
        console.log(`📄 File đóng gói (${plan.files.length}): ${plan.files.join(', ') || '(không có)'}`);
        plan.warnings.forEach(w => console.log('⚠️  ' + w));
        if (!plan.ok) { plan.errors.forEach(e => console.error('❌ ' + e)); console.error('⛔ Dừng — chưa đóng gói gì.'); process.exitCode = 1; return; }

        // Bước 2 của SOP: chạy toàn bộ test trước khi đóng gói
        console.log('🧪 Chạy toàn bộ test (run_all_tests.js --sync)...');
        const t = spawnSync(process.execPath, [path.join(__dirname, 'run_all_tests.js'), '--sync'], { stdio: 'inherit', env: process.env });
        if (t.status !== 0) { console.error('⛔ Có test FAIL — dừng, chưa đóng gói gì.'); process.exitCode = 1; return; }

        if (opt.dryRun) {
            // Quét bí mật / dữ liệu cá nhân ngay cả khi chạy thử (không đụng vào git index):
            // file đã có trong git -> git diff HEAD; file mới -> coi cả file là dòng thêm mới
            const tracked = plan.files.filter(f => git(['ls-files', '--error-unmatch', '--', f], true).status === 0);
            let diffText = tracked.length ? git(['diff', 'HEAD', '-U0', '--'].concat(tracked)).stdout : '';
            plan.files.filter(f => tracked.indexOf(f) === -1).forEach(f => {
                const body = fs.readFileSync(path.join(PROJECT_ROOT, f), 'utf8').split(/\r?\n/);
                diffText += `\n+++ b/${f}\n@@ -0,0 +1,${body.length} @@\n` + body.map(l => '+' + l).join('\n');
            });
            const dryHits = R.scanDiffForSecrets(diffText);
            if (dryHits.length) {
                dryHits.forEach(h => console.error(`❌ Nghi lộ (${h.kind}) ở ${h.file}:${h.line} — "${h.preview}"`));
                console.error('⛔ [DRY-RUN] Lệnh thật sẽ DỪNG ở bước quét bí mật. Sửa các dòng trên rồi chạy lại.');
                process.exitCode = 1; return;
            }
            console.log('\n🔎 [DRY-RUN] Kiểm tra đạt (kể cả quét bí mật / dữ liệu cá nhân).');
            console.log('Lệnh thật sẽ: tạo snapshot -> git add ' + plan.files.length + ' file -> quét lại -> commit -> push origin ' + branch + ' -> in link PR.');
            console.log('Nội dung commit:\n' + opt.message.trim().split(/\r?\n/).map(l => '  │ ' + l).join('\n'));
            return;
        }

        const snapId = createSnapshot(`Release_${branch}`);
        git(['add', '--'].concat(plan.files));
        const hits = R.scanDiffForSecrets(git(['diff', '--cached', '-U0', '--'].concat(plan.files)).stdout);
        if (hits.length) {
            git(['restore', '--staged', '--'].concat(plan.files), true);
            hits.forEach(h => console.error(`❌ Nghi lộ bí mật (${h.kind}) ở ${h.file}:${h.line} — "${h.preview}"`));
            console.error('⛔ Dừng — đã bỏ stage, chưa commit. Gỡ giá trị bí mật khỏi code (để trong Cài đặt / Script Properties) rồi chạy lại.');
            process.exitCode = 1; return;
        }
        const msgFile = path.join(BACKUP_ROOT, '.release_msg.txt');
        fs.writeFileSync(msgFile, opt.message.trim() + '\n', 'utf8');
        try { git(['commit', '-F', msgFile]); } finally { try { fs.unlinkSync(msgFile); } catch (e) {} }
        const hash = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
        console.log(`✅ Commit ${hash} (snapshot: ${snapId || '-'})`);
        const p = git(['push', '-u', 'origin', branch], true);
        if (p.status !== 0) { console.error('⚠️ Push lỗi (commit vẫn còn trên máy): ' + (p.stderr || '').trim()); process.exitCode = 1; return; }
        const link = R.prLink(git(['remote', 'get-url', 'origin'], true).stdout, branch);
        console.log('🚀 Đã push nhánh ' + branch + '. Mở PR để duyệt & merge (script không tự merge):');
        if (link) console.log('   ' + link);
    } catch (err) {
        console.error('❌ Lỗi khi đóng gói: ' + err.message);
        process.exitCode = 1;
    }
}

// CLI Routing
const args = process.argv.slice(2);
const command = args[0] || 'list';

switch (command) {
    case 'create':
    case 'backup':
        createSnapshot(args[1] || 'Manual checkpoint');
        break;
    case 'list':
        listSnapshots();
        break;
    case 'rollback':
    case 'undo':
    case 'restore':
        rollbackTo(args[1]);
        break;
    case 'git-undo':
        undoLastGitCommit(args[1] || 'soft');
        break;
    case 'release':
        safeRelease(args.slice(1));
        break;
    default:
        console.log('Sử dụng:');
        console.log('  node scripts/backup_manager.js list');
        console.log('  node scripts/backup_manager.js create "Mô tả bản backup"');
        console.log('  node scripts/backup_manager.js rollback <snapshot_id>');
        console.log('  node scripts/backup_manager.js git-undo [soft|revert]');
        console.log('  node scripts/backup_manager.js release --files <file1> <file2> ... -m "Nội dung commit" [--dry-run]');
        break;
}

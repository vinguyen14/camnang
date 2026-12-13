/**
 * TRAINER OS - THƯ VIỆN TIỆN ÍCH DÙNG CHUNG (Sprint 1 - 24/11/2026)
 * Gom các phép tính dễ sai về một chỗ để mọi trang dùng chung và có unit test
 * (scripts/test_trainer_utils.js):
 *   - Ngày giờ theo giờ địa phương (không lệch múi giờ UTC)
 *   - Ngày nghỉ lễ Việt Nam theo TỪNG NĂM (trước đây gán cứng Tết 2026)
 *   - Phân loại kết quả Đạt / Không đạt
 *   - Đọc ngày vào làm trong file HRM (nhiều định dạng, kể cả số serial Excel)
 *   - Tính CSAT từ dữ liệu khảo sát Google Forms dán vào (chỉ cột điểm, đúng mã khóa)
 */
(function (root) {
  'use strict';

  const U = {};

  // ======================= NGÀY GIỜ =======================
  function pad2(n) { return String(n).padStart(2, '0'); }

  // Date -> "YYYY-MM-DD" theo giờ địa phương (thay cho toISOString() bị lùi 1 ngày trước 7h sáng)
  U.formatLocalIsoDate = function (date) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  };

  // "YYYY-MM-DD" | "DD/MM/YYYY" -> Date lúc 00:00 giờ địa phương (new Date("YYYY-MM-DD") là giờ UTC)
  U.parseLocalDate = function (str) {
    if (str instanceof Date) return new Date(str.getFullYear(), str.getMonth(), str.getDate());
    const s = String(str || '').trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return validDate(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return validDate(+m[3], +m[2], +m[1]);
    return null;
  };

  function validDate(y, mo, d) {
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  // ======================= NGÀY NGHỈ LỄ =======================
  // Mùng 1 Tết Nguyên Đán (âm lịch) theo năm dương lịch. Thêm năm mới vào bảng này khi cần.
  const LUNAR_NEW_YEAR = {
    2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3]
  };

  // Trả về { "M-D": "Tên ngày lễ" } cho một năm. Tết: từ Giao thừa tới Mùng 5.
  U.getVietnamHolidays = function (year) {
    const y = parseInt(year, 10) || new Date().getFullYear();
    const h = { '1-1': 'Tết Dương Lịch', '4-30': 'Giải Phóng Miền Nam', '5-1': 'Quốc Tế Lao Động', '9-2': 'Quốc Khánh' };
    const tet = LUNAR_NEW_YEAR[y];
    if (tet) {
      const first = new Date(y, tet[0] - 1, tet[1]);
      const names = ['Giao Thừa', 'Mùng 1 Tết', 'Mùng 2 Tết', 'Mùng 3 Tết', 'Mùng 4 Tết', 'Mùng 5 Tết'];
      names.forEach((name, i) => {
        const d = new Date(first);
        d.setDate(first.getDate() + i - 1);
        if (d.getFullYear() === y) h[(d.getMonth() + 1) + '-' + d.getDate()] = name;
      });
    }
    return h;
  };
  U.hasLunarNewYearData = function (year) { return !!LUNAR_NEW_YEAR[parseInt(year, 10)]; };

  // ======================= KẾT QUẢ ĐẠT / KHÔNG ĐẠT =======================
  // Trả về 'fail' | 'pass' | 'na' | '' (không xác định). Kiểm tra "không đạt" TRƯỚC "đạt".
  U.classifyResult = function (raw) {
    const s = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!s) return '';
    if (s.indexOf('#n/a') !== -1 || s === 'n/a') return 'na';
    // Lưu ý: \b của JavaScript không nhận chữ có dấu (đ, ạ...) nên không dùng \b cho từ tiếng Việt
    if (/(không|chưa|ko|k)\s*(đạt|đậu|qua|pass)|rớt|trượt|fail|not pass/.test(s)) return 'fail';
    if (/đạt|đậu|pass|(^|\s)qua(\s|$)/.test(s)) return 'pass';
    return '';
  };

  // ======================= NGÀY VÀO LÀM (HRM) =======================
  const MONTH_ABBR = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

  // Trả về { y, m, d } hoặc null. Hỗ trợ: DD/MM/YYYY, D/M/YY, YYYY-MM-DD, MM/DD/YYYY (khi số thứ 2 > 12),
  // DD-Mon-YYYY (05-Mar-2026), số serial Excel (45678), có kèm giờ phía sau.
  U.parseHrmDate = function (raw) {
    const s = String(raw == null ? '' : raw).trim().split(/\s+/)[0];
    if (!s) return null;

    if (/^\d{5}(\.\d+)?$/.test(s)) { // Serial Excel: số ngày kể từ 30/12/1899
      const serial = Math.floor(parseFloat(s));
      if (serial < 20000 || serial > 80000) return null;
      const dt = new Date(1899, 11, 30);
      dt.setDate(dt.getDate() + serial);
      return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
    }

    let m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);
    if (m) return checkYmd(+m[1], +m[2], +m[3]);

    m = s.match(/^(\d{1,2})[-\/.\s]([A-Za-z]{3})[A-Za-z]*[-\/.\s](\d{2,4})$/);
    if (m && MONTH_ABBR[m[2].toLowerCase()]) return checkYmd(fullYear(+m[3]), MONTH_ABBR[m[2].toLowerCase()], +m[1]);

    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/);
    if (m) {
      const a = +m[1], b = +m[2], y = fullYear(+m[3]);
      if (b > 12 && a <= 12) return checkYmd(y, a, b);   // MM/DD/YYYY
      return checkYmd(y, b, a);                           // DD/MM/YYYY (chuẩn Việt Nam)
    }
    return null;
  };

  function fullYear(y) { return y < 100 ? 2000 + y : y; }
  function checkYmd(y, mo, d) { return validDate(y, mo, d) ? { y: y, m: mo, d: d } : null; }

  // Mốc "tháng M-k" so với ngày tham chiếu -> { y, m } (VD: tháng 01/2027, k=2 -> 11/2026)
  U.monthsBefore = function (refDate, k) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - k, 1);
    return { y: d.getFullYear(), m: d.getMonth() + 1 };
  };

  // ======================= CSAT TỪ KHẢO SÁT =======================
  U.normalizeCourseCode = function (code) {
    return String(code || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, '');
  };

  // Ô khớp mã khóa khi: trùng hẳn (bỏ ký tự đặc biệt) hoặc chứa mã khóa như một từ riêng.
  // "26KV14 - Sản phẩm cơ bản" khớp "26KV14"; "26KV141" KHÔNG khớp "26KV14".
  U.isCourseCodeMatch = function (cellValue, targetCode) {
    const target = U.normalizeCourseCode(targetCode);
    if (!cellValue || !target) return false;
    if (U.normalizeCourseCode(cellValue) === target) return true;
    const tokens = String(cellValue).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^A-Z0-9]+/);
    return tokens.indexOf(target) !== -1;
  };

  const HEADER_HINT = /timestamp|dấu thời gian|thời gian|ngày giờ|ngày gửi/i;
  const COURSE_HEADER = /mã\s*(khóa|khoá|lớp)|khóa\s*học|khoá\s*học|course|lớp\s*học|mã lớp/i;
  const NOT_RATING_HEADER = /số\s*(buổi|lần|điện thoại|câu)|sđt|stt|mã\s*nv|năm|tháng|tuổi|thâm niên|điểm\s*(thi|kiểm tra|lms)/i;
  const RATING_HEADER = /đánh giá|mức độ|hài lòng|chấm điểm|thang điểm|rating|csat|\(1\s*-\s*5\)|1\s*-\s*5|1 đến 5/i;
  const TRIVIAL = /^(không|không có|ko|k|không ạ|không ý kiến|ko có|k có|ok|quá ok|tốt|rất tốt|tuyệt vời|none|-|\.|dạ không|chưa có)?$/i;

  function isRatingValue(v) { return /^[1-5]$/.test(String(v).trim()); }

  // Chia văn bản TSV thành các khối, mỗi khối bắt đầu bằng 1 dòng tiêu đề (có thể nhiều form dán nối nhau)
  function splitBlocks(text) {
    const lines = String(text || '').split(/\r?\n/).filter(l => l.trim());
    const blocks = [];
    let cur = null;
    lines.forEach(line => {
      const cols = line.split('\t').map(c => c.trim());
      if (HEADER_HINT.test(cols[0] || '') && !/\d/.test(cols[0])) {
        cur = { header: cols, rows: [] };
        blocks.push(cur);
      } else {
        if (!cur) { cur = { header: null, rows: [] }; blocks.push(cur); }
        cur.rows.push(cols);
      }
    });
    return blocks;
  }

  // Xác định cột điểm: tiêu đề giống câu hỏi đánh giá HOẶC >= 80% giá trị là số nguyên 1-5
  function ratingColumns(block, courseCol) {
    const nCols = Math.max(block.header ? block.header.length : 0, ...block.rows.map(r => r.length));
    const cols = [];
    for (let c = 0; c < nCols; c++) {
      if (c === 0 || c === courseCol) continue;
      const h = block.header ? (block.header[c] || '') : '';
      if (NOT_RATING_HEADER.test(h)) continue;
      const vals = block.rows.map(r => r[c]).filter(v => v !== undefined && String(v).trim() !== '');
      if (vals.length === 0) continue;
      const ratio = vals.filter(isRatingValue).length / vals.length;
      if (ratio >= 0.8 || (RATING_HEADER.test(h) && ratio >= 0.5)) cols.push(c);
    }
    return cols;
  }

  function courseColumn(block) {
    if (block.header) {
      const idx = block.header.findIndex(h => COURSE_HEADER.test(h));
      if (idx !== -1) return idx;
    }
    return -1;
  }

  // Trả về { responseCount, scoreCount, avg (số|null), feedbacks[] } cho 1 mã khóa (hoặc toàn bộ nếu không có mã)
  U.computeSurveyCsat = function (surveyText, targetCode) {
    const result = { responseCount: 0, scoreCount: 0, avg: null, feedbacks: [] };
    let sum = 0;
    splitBlocks(surveyText).forEach(block => {
      const cCol = courseColumn(block);
      const rCols = ratingColumns(block, cCol);
      block.rows.forEach(row => {
        if (targetCode) {
          const candidates = cCol !== -1 ? [row[cCol]] : [row[1], row[0], row[2]];
          if (!candidates.some(v => U.isCourseCodeMatch(v, targetCode))) return;
        }
        result.responseCount++;
        rCols.forEach(c => {
          if (isRatingValue(row[c])) { sum += parseInt(row[c], 10); result.scoreCount++; }
        });
        row.forEach((col, idx) => {
          if (idx === 0 || idx === cCol || rCols.indexOf(idx) !== -1) return;
          if (col && col.length > 8 && isNaN(col) && !/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(col) && !TRIVIAL.test(col.toLowerCase())) {
            if (result.feedbacks.indexOf(col) === -1) result.feedbacks.push(col);
          }
        });
      });
    });
    if (result.scoreCount > 0) result.avg = Math.round((sum / result.scoreCount) * 10) / 10;
    return result;
  };

  // Đọc giá trị CSAT đã lưu ("4,6/5", "4.6", "") -> số trong (0,5] hoặc null
  U.parseCsatValue = function (v) {
    const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return (!isNaN(n) && n > 0 && n <= 5) ? n : null;
  };

  // ======================= KIỂM TRA TRƯỚC KHI ĐÓNG KHÓA =======================
  // Trả về '' nếu hợp lệ, hoặc thông báo lỗi tiếng Việt.
  U.validateCourseReport = function (p) {
    const code = String((p && p.courseId) || '').trim();
    if (!code || /^\[.*\]$/.test(code) || !U.normalizeCourseCode(code)) {
      return '⚠️ Chưa có Mã Khóa. Vui lòng nhập Mã Khóa trước khi đóng khóa (tránh ghi đè nhầm khóa khác).';
    }
    const toInt = (v) => (String(v == null ? '' : v).trim() === '' ? 0 : Number(v));
    const total = toInt(p.totalTrainees), passed = toInt(p.passedTrainees), failed = toInt(p.failedTrainees);
    if ([total, passed, failed].some(n => !Number.isInteger(n) || n < 0)) {
      return '⚠️ Số học viên (Tổng / Đạt / Trượt) phải là số nguyên không âm.';
    }
    if (passed + failed > total) {
      return `⚠️ Số liệu không khớp: Đạt (${passed}) + Trượt (${failed}) = ${passed + failed} lớn hơn Tổng học viên (${total}). Vui lòng kiểm tra lại.`;
    }
    return '';
  };

  // ======================= KẾT QUẢ CHẤM LẦN 1 (L1) =======================
  // Lưu kết quả Lần 1 theo email để chấm Lần 2 sau khi F5 / sửa danh sách ở Bước 1 không làm
  // học viên đã Pass Lần 1 bị tính thành Miss/Fail. Lưu riêng theo trang + mã khóa.
  U.roundOneStorageKey = function (page, courseCode) {
    const code = U.normalizeCourseCode(courseCode) || 'CHUA_CO_MA';
    return 'kv_grade_L1_' + String(page).toUpperCase() + '_' + code;
  };

  U.saveRoundOneResults = function (storage, key, roster) {
    const map = {};
    (roster || []).forEach(r => {
      if (r && r.email) map[String(r.email).toLowerCase()] = { score: Number(r.scoreL1) || 0, status: r.statusL1 || 'Miss' };
    });
    try { storage.setItem(key, JSON.stringify({ savedAt: Date.now(), results: map })); } catch (e) {}
    return Object.keys(map).length;
  };

  // Gắn lại scoreL1/statusL1 (và hiển thị) cho học viên có trong kết quả đã lưu. Trả về số học viên khôi phục.
  U.restoreRoundOneResults = function (storage, key, roster) {
    let saved = null;
    try { saved = JSON.parse(storage.getItem(key) || 'null'); } catch (e) { saved = null; }
    if (!saved || !saved.results) return 0;
    let restored = 0;
    (roster || []).forEach(r => {
      const hit = r && r.email ? saved.results[String(r.email).toLowerCase()] : null;
      if (!hit) return;
      r.scoreL1 = hit.score; r.statusL1 = hit.status;
      r.score = hit.score; r.status = hit.status; r.attempt = hit.status === 'Miss' ? 0 : 1;
      restored++;
    });
    return restored;
  };

  // ======================= KẾT QUẢ CUỐI KHÓA (SAU LẦN 2) - 09/12/2026 =======================
  // Trước đây chỉ Lần 1 được lưu; F5 sau khi chấm Lần 2 là mất kết quả cuối.
  U.finalStorageKey = function (page, courseCode) {
    const code = U.normalizeCourseCode(courseCode) || 'CHUA_CO_MA';
    return 'kv_grade_FINAL_' + String(page).toUpperCase() + '_' + code;
  };

  U.saveFinalResults = function (storage, key, roster) {
    const map = {};
    (roster || []).forEach(r => {
      if (!r || !r.email) return;
      map[String(r.email).toLowerCase()] = {
        score: Number(r.score) || 0, status: r.status || 'Miss', attempt: Number(r.attempt) || 0,
        scoreL2: (r.scoreL2 === undefined || r.scoreL2 === null) ? null : Number(r.scoreL2)
      };
    });
    try { storage.setItem(key, JSON.stringify({ savedAt: Date.now(), results: map })); } catch (e) {}
    return Object.keys(map).length;
  };

  // Gắn lại kết quả cuối (sau Lần 2). Gọi SAU restoreRoundOneResults. Trả về số học viên khôi phục.
  U.restoreFinalResults = function (storage, key, roster) {
    let saved = null;
    try { saved = JSON.parse(storage.getItem(key) || 'null'); } catch (e) { saved = null; }
    if (!saved || !saved.results) return 0;
    let restored = 0;
    (roster || []).forEach(r => {
      const hit = r && r.email ? saved.results[String(r.email).toLowerCase()] : null;
      if (!hit) return;
      r.score = hit.score; r.status = hit.status; r.attempt = hit.attempt;
      if (hit.scoreL2 !== null && hit.scoreL2 !== undefined) r.scoreL2 = hit.scoreL2;
      restored++;
    });
    return restored;
  };

  // ======================= PHÂN TÍCH TIẾN ĐỘ HỌC ↔ KẾT QUẢ CUỐI KỲ (SPCB) - 09/12/2026 =======================
  // roster: danh sách lớp sau khi chấm (email, name, dept, scoreL1, statusL1, scoreL2, score, status, attempt)
  // daily : { tue: [...], wed: [...], thu: [...] } - bảng chấm từng buổi (email, pct, isTaken, isStranger, region, track)
  // Trả về số liệu + nhận xét. "Điểm buổi TB" = trung bình % các buổi CÓ MẶT; vắng tính riêng.
  U.PASS_MARK = 80;
  U.analyzeProgressVsResult = function (roster, daily, opts) {
    opts = opts || {};
    const sessionKeys = (opts.sessionKeys || ['tue', 'wed', 'thu']);
    const labels = opts.sessionLabels || { tue: 'Buổi 1', wed: 'Buổi 2', thu: 'Buổi 3' };
    const graded = sessionKeys.filter(k => Array.isArray(daily && daily[k]) && daily[k].length > 0);
    const idx = {};
    graded.forEach(k => {
      idx[k] = {};
      daily[k].forEach(d => { if (d && d.email && !d.isStranger) idx[k][String(d.email).toLowerCase()] = d; });
    });
    const strangers = {};
    graded.forEach(k => daily[k].forEach(d => { if (d && d.isStranger && d.email) strangers[String(d.email).toLowerCase()] = d.name || d.email; }));

    const round1 = (n) => Math.round(n * 10) / 10;
    const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
    const rate = (num, den) => den ? Math.round(num / den * 100) : null;

    const learners = (roster || []).filter(r => r && r.email).map(r => {
      const em = String(r.email).toLowerCase();
      let region = r.region || '', track = r.track || '';
      const sessions = graded.map(k => {
        const d = idx[k][em];
        if (d) { region = region || d.region || ''; track = track || d.track || ''; }
        if (!d) return { key: k, present: false, pct: null, noData: true };
        return { key: k, present: !!d.isTaken, pct: d.isTaken ? Number(d.pct) || 0 : null };
      });
      const attended = sessions.filter(s => s.present).map(s => s.pct);
      const absences = sessions.filter(s => !s.present).length;
      const avg = attended.length ? round1(mean(attended)) : null;
      const first = sessions.find(s => s.present), last = sessions.slice().reverse().find(s => s.present);
      const trend = (first && last && first !== last) ? last.pct - first.pct : null;
      const statusL1 = r.statusL1 !== undefined ? r.statusL1 : (r.attempt ? r.status : 'Miss');
      const finalStatus = r.status || 'Miss';
      return {
        email: em, name: r.name || '', dept: r.dept || '', region: region || '-', track: track || '-',
        sessions, absences, avg, trend,
        l1: { score: r.scoreL1 !== undefined ? r.scoreL1 : null, status: statusL1 || 'Miss' },
        l2: (r.scoreL2 !== undefined && r.scoreL2 !== null) ? r.scoreL2 : null,
        final: { status: finalStatus, score: finalStatus === 'Miss' ? null : r.score },
        passL1: statusL1 === 'Pass', passFinal: finalStatus === 'Pass'
      };
    });

    const groupStats = (list) => ({
      n: list.length,
      passL1: list.filter(l => l.passL1).length,
      passFinal: list.filter(l => l.passFinal).length,
      rateL1: rate(list.filter(l => l.passL1).length, list.length),
      rateFinal: rate(list.filter(l => l.passFinal).length, list.length),
      avg: (() => { const a = list.map(l => l.avg).filter(v => v !== null); return a.length ? round1(mean(a)) : null; })()
    });

    // 1. Chuyên cần
    const attendance = {
      full: groupStats(learners.filter(l => l.absences === 0)),
      miss1: groupStats(learners.filter(l => l.absences === 1)),
      miss2: groupStats(learners.filter(l => l.absences >= 2))
    };
    const slots = learners.length * graded.length;
    const presentSlots = learners.reduce((s, l) => s + l.sessions.filter(x => x.present).length, 0);

    // 2. Điểm buổi học TB
    const bands = {
      high: groupStats(learners.filter(l => l.avg !== null && l.avg >= U.PASS_MARK)),
      mid: groupStats(learners.filter(l => l.avg !== null && l.avg >= 50 && l.avg < U.PASS_MARK)),
      low: groupStats(learners.filter(l => l.avg !== null && l.avg < 50)),
      none: groupStats(learners.filter(l => l.avg === null))
    };

    // 3. Buổi nào "báo trước" kết quả rõ nhất: chênh điểm TB giữa nhóm đạt và chưa đạt cuối khóa
    const sessionSignal = graded.map((k, i) => {
      const pass = learners.filter(l => l.passFinal && l.sessions[i].present).map(l => l.sessions[i].pct);
      const fail = learners.filter(l => !l.passFinal && l.sessions[i].present).map(l => l.sessions[i].pct);
      const all = learners.filter(l => l.sessions[i].present).map(l => l.sessions[i].pct);
      const pAvg = pass.length ? round1(mean(pass)) : null, fAvg = fail.length ? round1(mean(fail)) : null;
      return {
        key: k, label: labels[k] || k, present: all.length, absent: learners.length - all.length,
        avg: all.length ? round1(mean(all)) : null, passAvg: pAvg, failAvg: fAvg,
        gap: (pAvg !== null && fAvg !== null && pass.length >= 2 && fail.length >= 2) ? round1(pAvg - fAvg) : null
      };
    });

    // 4. Theo Lộ trình / Khu vực
    const groupBy = (field) => {
      const m = {};
      learners.forEach(l => { (m[l[field]] = m[l[field]] || []).push(l); });
      return Object.keys(m).sort().map(name => {
        const list = m[name];
        const s = list.length * graded.length;
        const p = list.reduce((acc, l) => acc + l.sessions.filter(x => x.present).length, 0);
        return Object.assign({ name, attendanceRate: rate(p, s) }, groupStats(list));
      });
    };

    // 5. Danh sách cần chú ý
    const watch = {
      goodButFailed: learners.filter(l => l.avg !== null && l.avg >= U.PASS_MARK && !l.passFinal),
      weakButPassed: learners.filter(l => l.avg !== null && l.avg < 50 && l.passFinal),
      absentNoTest: learners.filter(l => graded.length && l.absences >= Math.min(2, graded.length) && l.final.status === 'Miss'),
      strangers: Object.keys(strangers).map(e => ({ email: e, name: strangers[e] }))
    };

    const res = {
      total: learners.length, sessions: graded.map(k => ({ key: k, label: labels[k] || k })),
      attendanceRate: rate(presentSlots, slots), presentSlots, slots,
      finalPassRate: rate(learners.filter(l => l.passFinal).length, learners.length),
      l1PassRate: rate(learners.filter(l => l.passL1).length, learners.length),
      overallAvg: (() => { const a = learners.map(l => l.avg).filter(v => v !== null); return a.length ? round1(mean(a)) : null; })(),
      learners, attendance, bands, sessionSignal, byTrack: groupBy('track'), byRegion: groupBy('region'), watch
    };
    res.insights = U.progressInsights(res);
    return res;
  };

  // Nhận xét + gợi ý điền báo cáo đóng khóa (Highlights / Issues / Action Plan)
  U.progressInsights = function (a) {
    const out = { lines: [], highlights: '', issues: '', actionPlan: '', smallSample: a.total < 15 };
    if (!a.total) return out;
    if (!a.sessions.length) { out.lines.push('Chưa có kết quả chấm từng buổi (Bước 3) nên chưa phân tích được tiến độ học.'); return out; }
    const L = out.lines;
    L.push(`Chuyên cần ${a.attendanceRate}% (${a.presentSlots}/${a.slots} lượt có mặt qua ${a.sessions.length} buổi). Đạt cuối khóa ${a.finalPassRate}% (Lần 1: ${a.l1PassRate}%).`);
    const att = a.attendance;
    const missAll = { n: att.miss1.n + att.miss2.n, passFinal: att.miss1.passFinal + att.miss2.passFinal };
    if (att.full.n && missAll.n) {
      L.push(`Đi đủ ${a.sessions.length} buổi: đạt ${att.full.rateFinal}% (${att.full.passFinal}/${att.full.n}); vắng từ 1 buổi: đạt ${Math.round(missAll.passFinal / missAll.n * 100)}% (${missAll.passFinal}/${missAll.n}).`);
    }
    const b = a.bands;
    if (b.high.n && b.low.n) L.push(`Điểm buổi học TB ≥80%: đạt ${b.high.rateFinal}% (${b.high.n} HV); dưới 50%: đạt ${b.low.rateFinal}% (${b.low.n} HV).`);
    const sig = a.sessionSignal.filter(s => s.gap !== null).sort((x, y) => y.gap - x.gap)[0];
    if (sig && sig.gap >= 5) L.push(`${sig.label} phân biệt rõ nhất: nhóm đạt cuối khóa TB ${sig.passAvg}%, nhóm chưa đạt ${sig.failAvg}% (chênh ${sig.gap} điểm).`);
    const weakSession = a.sessionSignal.filter(s => s.avg !== null).sort((x, y) => x.avg - y.avg)[0];
    if (weakSession && a.sessionSignal.length > 1) L.push(`Buổi có điểm TB thấp nhất: ${weakSession.label} (${weakSession.avg}%).`);
    const spread = (groups, what) => {
      const g = groups.filter(x => x.n >= 2 && x.rateFinal !== null && x.name !== '-');
      if (g.length < 2) return;
      g.sort((x, y) => x.rateFinal - y.rateFinal);
      const lo = g[0], hi = g[g.length - 1];
      if (hi.rateFinal - lo.rateFinal >= 15) L.push(`${what} ${lo.name} đạt thấp nhất (${lo.rateFinal}%, chuyên cần ${lo.attendanceRate}%), cao nhất ${hi.name} (${hi.rateFinal}%).`);
    };
    spread(a.byTrack, 'Lộ trình');
    spread(a.byRegion, 'Khu vực');
    const w = a.watch;
    if (w.goodButFailed.length) L.push(`${w.goodButFailed.length} HV học tốt trên lớp (TB ≥80%) nhưng thi chưa đạt — nên xem lại đề / cách làm bài.`);
    if (w.weakButPassed.length) L.push(`${w.weakButPassed.length} HV điểm buổi học dưới 50% nhưng thi đạt — nên kiểm tra lại.`);
    if (w.absentNoTest.length) L.push(`${w.absentNoTest.length} HV vắng nhiều buổi và không làm bài thi — cần báo Quản lý vùng.`);
    if (out.smallSample) L.push(`Lớp ${a.total} HV: các tỷ lệ chỉ mang tính tham khảo.`);

    // Gợi ý điền báo cáo (ngắn gọn, 1 câu mỗi ô)
    out.highlights = `Chuyên cần ${a.attendanceRate}%, đạt cuối khóa ${a.finalPassRate}%` +
      (att.full.n && missAll.n ? `; HV đi đủ buổi đạt ${att.full.rateFinal}%` : '') + '.';
    const iss = [];
    if (att.miss2.n) iss.push(`${att.miss2.n} HV vắng từ 2 buổi (đạt ${att.miss2.rateFinal}%)`);
    if (w.goodButFailed.length) iss.push(`${w.goodButFailed.length} HV học tốt nhưng thi chưa đạt`);
    if (b.low.n) iss.push(`${b.low.n} HV điểm buổi học dưới 50%`);
    out.issues = iss.length ? iss.join('; ') + '.' : 'Không có học viên vắng nhiều hay điểm buổi học thấp.';
    const act = [];
    if (weakSession && a.sessionSignal.length > 1 && weakSession.avg < U.PASS_MARK) act.push(`Ôn lại nội dung ${weakSession.label} cho nhóm điểm thấp`);
    if (w.absentNoTest.length || att.miss2.n) act.push('Báo Quản lý vùng danh sách HV vắng nhiều để kèm cặp');
    if (w.goodButFailed.length) act.push('Rà soát đề thi / thời gian làm bài');
    out.actionPlan = act.length ? act.join('; ') + '.' : 'Bàn giao SM kèm cặp thực chiến.';
    return out;
  };

  root.TrainerUtils = U;
  if (typeof module !== 'undefined' && module.exports) module.exports = U;
})(typeof window !== 'undefined' ? window : this);

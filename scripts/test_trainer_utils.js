/**
 * Unit test cho trainer-utils.js (Sprint 1 - đúng số liệu).
 * Chạy: node scripts/test_trainer_utils.js
 */
const path = require('path');
const U = require(path.join(__dirname, '..', 'trainer-utils.js'));

const results = [];
function check(name, cond, detail) {
  results.push(!!cond);
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- Ngày giờ ----------
check('formatLocalIsoDate lúc 06:30 sáng không bị lùi 1 ngày', U.formatLocalIsoDate(new Date(2026, 0, 5, 6, 30)) === '2026-01-05');
const p1 = U.parseLocalDate('2026-03-05');
check('parseLocalDate YYYY-MM-DD -> 00:00 giờ địa phương', p1 && p1.getFullYear() === 2026 && p1.getMonth() === 2 && p1.getDate() === 5 && p1.getHours() === 0);
check('parseLocalDate DD/MM/YYYY', eq(U.formatLocalIsoDate(U.parseLocalDate('05/03/2026')), '2026-03-05'));
check('parseLocalDate ngày không tồn tại -> null', U.parseLocalDate('2026-02-30') === null);

// ---------- Ngày lễ ----------
const h26 = U.getVietnamHolidays(2026), h27 = U.getVietnamHolidays(2027), h28 = U.getVietnamHolidays(2028);
check('Tết 2026: Mùng 1 = 17/02', h26['2-17'] === 'Mùng 1 Tết' && h26['2-16'] === 'Giao Thừa' && h26['2-21'] === 'Mùng 5 Tết');
check('Tết 2027: Mùng 1 = 06/02, không còn dùng ngày Tết 2026', h27['2-6'] === 'Mùng 1 Tết' && h27['2-5'] === 'Giao Thừa' && !h27['2-17']);
check('Tết 2028: Giao thừa 25/01', h28['1-25'] === 'Giao Thừa' && h28['1-26'] === 'Mùng 1 Tết');
check('Ngày lễ cố định có mọi năm', h27['1-1'] && h27['4-30'] && h27['5-1'] && h27['9-2']);
check('Năm ngoài bảng Tết vẫn có ngày lễ cố định', U.getVietnamHolidays(2035)['9-2'] && !U.hasLunarNewYearData(2035));

// ---------- Đạt / Không đạt ----------
const cases = [
  ['Không đạt', 'fail'], ['Chưa đạt', 'fail'], ['KHÔNG ĐẬU', 'fail'], ['Rớt', 'fail'], ['Trượt', 'fail'],
  ['Fail', 'fail'], ['Failed', 'fail'], ['Not pass', 'fail'], ['ko đạt', 'fail'],
  ['Đạt', 'pass'], ['ĐẬU', 'pass'], ['Pass', 'pass'], ['Passed', 'pass'], ['Đạt yêu cầu', 'pass'],
  ['#N/A', 'na'], ['', ''], ['Đang học', '']
];
cases.forEach(([raw, exp]) => check(`classifyResult("${raw}") = ${exp || '(trống)'}`, U.classifyResult(raw) === exp, U.classifyResult(raw)));

// ---------- Ngày vào làm HRM ----------
const hrm = [
  ['05/03/2026', { y: 2026, m: 3, d: 5 }],
  ['5/3/26', { y: 2026, m: 3, d: 5 }],
  ['2026-03-05', { y: 2026, m: 3, d: 5 }],
  ['03/25/2026', { y: 2026, m: 3, d: 25 }],
  ['05-Mar-2026', { y: 2026, m: 3, d: 5 }],
  ['05/03/2026 08:15', { y: 2026, m: 3, d: 5 }],
  ['45658', { y: 2025, m: 1, d: 1 }],
  ['31/02/2026', null], ['abc', null], ['', null]
];
hrm.forEach(([raw, exp]) => check(`parseHrmDate("${raw}")`, eq(U.parseHrmDate(raw), exp), U.parseHrmDate(raw)));
check('monthsBefore tháng 01/2027, M-2 = 11/2026', eq(U.monthsBefore(new Date(2027, 0, 15), 2), { y: 2026, m: 11 }));
check('monthsBefore tháng 11/2026, M-3 = 08/2026', eq(U.monthsBefore(new Date(2026, 10, 24), 3), { y: 2026, m: 8 }));

// ---------- CSAT ----------
check('Mã khóa: "26KV14 - Sản phẩm cơ bản" khớp 26KV14', U.isCourseCodeMatch('26KV14 - Sản phẩm cơ bản', '26KV14'));
check('Mã khóa: 26KV141 KHÔNG khớp 26KV14', !U.isCourseCodeMatch('26KV141', '26KV14'));
check('Mã khóa: "26-kv-14" khớp 26KV14', U.isCourseCodeMatch('26-kv-14', '26KV14'));

const survey = [
  'Dấu thời gian\tMã khóa học\tĐánh giá giảng viên (1-5)\tĐánh giá nội dung (1-5)\tSố buổi tham gia\tGóp ý',
  '3/11/2026 10:00:00\t26KV14\t5\t4\t2\tGiảng viên nhiệt tình, ví dụ thực tế',
  '4/11/2026 09:00:00\t26KV14\t4\t4\t3\tkhông',
  '5/11/2026 11:00:00\t26KV141\t1\t1\t1\tPhòng học nóng quá',
].join('\n');
const s1 = U.computeSurveyCsat(survey, '26KV14');
check('CSAT chỉ tính cột điểm của đúng khóa (bỏ timestamp ngày 3, cột số buổi, khóa 26KV141)', s1.avg === 4.3 && s1.scoreCount === 4 && s1.responseCount === 2, s1);
check('CSAT lấy góp ý có ý nghĩa, bỏ câu trả lời trống/"không"', eq(s1.feedbacks, ['Giảng viên nhiệt tình, ví dụ thực tế']), s1.feedbacks);
check('CSAT khóa không có khảo sát -> avg null (không bịa 4.8)', U.computeSurveyCsat(survey, '26KV99').avg === null);
check('CSAT toàn bộ (không truyền mã) tính mọi khóa', U.computeSurveyCsat(survey, '').scoreCount === 6);

const twoForms = survey + '\n' + [
  'Timestamp\tMã lớp\tMức độ hài lòng\tGhi chú',
  '6/11/2026 08:00:00\tTAX-11-26\t5\tRất hữu ích cho hộ kinh doanh',
  '6/11/2026 08:05:00\tTAX-11-26\t3\t'
].join('\n');
const s2 = U.computeSurveyCsat(twoForms, 'TAX-11-26');
check('Nhiều form dán nối nhau: nhận đúng tiêu đề từng khối', s2.avg === 4 && s2.responseCount === 2, s2);
check('Không có dữ liệu -> avg null', U.computeSurveyCsat('', '26KV14').avg === null);

// ---------- Giá trị CSAT đã lưu ----------
check('parseCsatValue("4,6/5") = 4.6', U.parseCsatValue('4,6/5') === 4.6);
check('parseCsatValue("") = null (không mặc định 4.8)', U.parseCsatValue('') === null);
check('parseCsatValue("N/A") = null', U.parseCsatValue('N/A') === null);

// ---------- Kiểm tra trước khi đóng khóa ----------
check('Đóng khóa: thiếu mã khóa -> báo lỗi', /Mã Khóa/.test(U.validateCourseReport({ courseId: '', totalTrainees: 10, passedTrainees: 8, failedTrainees: 2 })));
check('Đóng khóa: mã là chữ gợi ý "[Mã Khóa]" -> báo lỗi', /Mã Khóa/.test(U.validateCourseReport({ courseId: '[MÃ KHÓA]', totalTrainees: 1, passedTrainees: 1, failedTrainees: 0 })));
check('Đóng khóa: Đạt + Trượt > Tổng -> báo lỗi', /không khớp/.test(U.validateCourseReport({ courseId: '26KV15', totalTrainees: 10, passedTrainees: 9, failedTrainees: 3 })));
check('Đóng khóa: số âm / không phải số -> báo lỗi', U.validateCourseReport({ courseId: 'X', totalTrainees: 'abc', passedTrainees: 1, failedTrainees: 0 }) !== '');
check('Đóng khóa: hợp lệ -> không lỗi', U.validateCourseReport({ courseId: '26KV15', totalTrainees: '20', passedTrainees: '18', failedTrainees: '2' }) === '');
check('Đóng khóa: có người vắng (Đạt + Trượt < Tổng) vẫn hợp lệ', U.validateCourseReport({ courseId: 'TAX-11-26', totalTrainees: 20, passedTrainees: 15, failedTrainees: 3 }) === '');

// ---------- Lưu / khôi phục kết quả Lần 1 ----------
const mem = (() => { const s = {}; return { getItem: k => (k in s ? s[k] : null), setItem: (k, v) => { s[k] = String(v); }, _s: s }; })();
const keyA = U.roundOneStorageKey('SPCB', '26KV15'), keyB = U.roundOneStorageKey('SPCB', '26KV16');
check('Khóa lưu L1 tách theo mã khóa', keyA !== keyB && /SPCB_26KV15$/.test(keyA));
const graded = [
  { email: 'A@kiotviet.com', scoreL1: 90, statusL1: 'Pass' },
  { email: 'b@kiotviet.com', scoreL1: 50, statusL1: 'Fail' },
  { email: 'c@kiotviet.com', scoreL1: 0, statusL1: 'Miss' }
];
check('Lưu kết quả L1 cho 3 học viên', U.saveRoundOneResults(mem, keyA, graded) === 3);
// Mô phỏng F5: danh sách được đọc lại, mọi người về Miss
const reparsed = [
  { email: 'a@kiotviet.com', score: 0, status: 'Miss' },
  { email: 'b@kiotviet.com', score: 0, status: 'Miss' },
  { email: 'd@kiotviet.com', score: 0, status: 'Miss' }
];
const nRestored = U.restoreRoundOneResults(mem, keyA, reparsed);
check('Sau F5: khôi phục đúng 2 học viên có kết quả L1', nRestored === 2);
check('Sau F5: học viên đã Pass L1 vẫn là Pass (không bị thành Miss)', reparsed[0].statusL1 === 'Pass' && reparsed[0].scoreL1 === 90 && reparsed[0].status === 'Pass');
check('Sau F5: học viên mới thêm vẫn là Miss', reparsed[2].status === 'Miss' && reparsed[2].statusL1 === undefined);
check('Khóa khác không dính kết quả L1 của khóa trước', U.restoreRoundOneResults(mem, keyB, [{ email: 'a@kiotviet.com', status: 'Miss' }]) === 0);

// ---------- Kết quả cuối (sau Lần 2) ----------
const keyF = U.finalStorageKey('SPCB', '26kv15');
check('Khóa lưu kết quả cuối theo trang + mã khóa', keyF === 'kv_grade_FINAL_SPCB_26KV15', keyF);
const afterL2 = [
  { email: 'a@kiotviet.com', scoreL1: 90, statusL1: 'Pass', score: 90, status: 'Pass', attempt: 1 },
  { email: 'b@kiotviet.com', scoreL1: 60, statusL1: 'Fail', scoreL2: 85, score: 85, status: 'Pass', attempt: 2 }
];
U.saveFinalResults(mem, keyF, afterL2);
const f5 = [{ email: 'a@kiotviet.com', status: 'Miss' }, { email: 'B@kiotviet.com', status: 'Miss' }];
U.restoreRoundOneResults(mem, keyA, f5);
check('Sau F5: khôi phục kết quả cuối 2 học viên', U.restoreFinalResults(mem, keyF, f5) === 2);
check('Sau F5: HV đạt ở Lần 2 vẫn Pass, giữ điểm Lần 1 và Lần 2', f5[1].status === 'Pass' && f5[1].attempt === 2 && f5[1].scoreL2 === 85 && f5[1].statusL1 === 'Fail');

// ---------- Phân tích tiến độ học ↔ kết quả cuối kỳ ----------
const day = (email, pct, present, extra) => Object.assign({ email, pct, isTaken: present, region: 'HN', track: 'Retail' }, extra || {});
const rosterA = [
  { email: 'p1@k.com', name: 'P1', scoreL1: 95, statusL1: 'Pass', score: 95, status: 'Pass', attempt: 1 },
  { email: 'p2@k.com', name: 'P2', scoreL1: 85, statusL1: 'Pass', score: 85, status: 'Pass', attempt: 1 },
  { email: 'p3@k.com', name: 'P3', scoreL1: 70, statusL1: 'Fail', scoreL2: 82, score: 82, status: 'Pass', attempt: 2 },
  { email: 'f1@k.com', name: 'F1', scoreL1: 50, statusL1: 'Fail', scoreL2: 60, score: 60, status: 'Fail', attempt: 2 },
  { email: 'f2@k.com', name: 'F2', scoreL1: 60, statusL1: 'Fail', score: 60, status: 'Fail', attempt: 1 },
  { email: 'm1@k.com', name: 'M1', scoreL1: 0, statusL1: 'Miss', score: 0, status: 'Miss', attempt: 0 }
];
const dailyA = {
  tue: [day('p1@k.com', 90, true), day('p2@k.com', 85, true), day('p3@k.com', 80, true), day('f1@k.com', 40, true), day('f2@k.com', 88, true, { region: 'HCM', track: 'FNB' }), day('m1@k.com', 0, false), day('la@gmail.com', 50, true, { isStranger: true, name: 'Lạ' })],
  wed: [day('p1@k.com', 92, true), day('p2@k.com', 80, true), day('p3@k.com', 75, true), day('f1@k.com', 30, true), day('f2@k.com', 85, true, { region: 'HCM', track: 'FNB' }), day('m1@k.com', 0, false)],
  thu: [day('p1@k.com', 95, true), day('p2@k.com', 0, false), day('p3@k.com', 85, true), day('f1@k.com', 0, false), day('f2@k.com', 90, true, { region: 'HCM', track: 'FNB' }), day('m1@k.com', 0, false)]
};
const A = U.analyzeProgressVsResult(rosterA, dailyA);
const P = (e) => A.learners.find(l => l.email === e);
check('Phân tích: đủ 6 HV, 3 buổi, bỏ HV lạ khỏi danh sách lớp', A.total === 6 && A.sessions.length === 3 && !P('la@gmail.com'));
check('Phân tích: chuyên cần = 13/18 lượt = 72%', A.presentSlots === 13 && A.slots === 18 && A.attendanceRate === 72, A.attendanceRate);
check('Phân tích: điểm buổi TB chỉ tính buổi có mặt', P('p2@k.com').avg === 82.5 && P('p2@k.com').absences === 1 && P('m1@k.com').avg === null);
check('Phân tích: xu hướng = buổi có mặt cuối - đầu', P('p1@k.com').trend === 5 && P('f1@k.com').trend === -10);
check('Phân tích: tỷ lệ đạt cuối 50%, Lần 1 33%', A.finalPassRate === 50 && A.l1PassRate === 33);
check('Phân tích: nhóm đi đủ buổi 3 HV đạt 67%', A.attendance.full.n === 3 && A.attendance.full.rateFinal === 67);
check('Phân tích: nhóm vắng ≥2 buổi gồm M1', A.attendance.miss2.n === 1 && A.attendance.miss2.passFinal === 0 && A.attendance.miss1.n === 2);
check('Phân tích: nhóm điểm buổi học', A.bands.high.n === 4 && A.bands.high.rateFinal === 75 && A.bands.mid.n === 0 && A.bands.low.n === 1 && A.bands.none.n === 1, A.bands);
check('Phân tích: HV học tốt nhưng thi rớt = F2', A.watch.goodButFailed.length === 1 && A.watch.goodButFailed[0].email === 'f2@k.com');
check('Phân tích: vắng nhiều + không thi = M1; HV lạ được liệt kê', A.watch.absentNoTest.length === 1 && A.watch.strangers.length === 1);
check('Phân tích: theo lộ trình có FNB và Retail', A.byTrack.map(t => t.name).join(',') === 'FNB,Retail', A.byTrack.map(t => t.name));
const sigW = A.sessionSignal.find(s => s.key === 'wed');
check('Phân tích: chênh điểm buổi 2 giữa nhóm đạt và chưa đạt', sigW.passAvg === 82.3 && sigW.failAvg === 57.5 && sigW.gap === 24.8, sigW);
check('Nhận xét: có dòng chuyên cần + gợi ý 3 ô báo cáo', A.insights.lines[0].indexOf('Chuyên cần 72%') === 0 && A.insights.highlights && A.insights.issues && A.insights.actionPlan);
check('Nhận xét: lớp nhỏ có cảnh báo tham khảo', A.insights.smallSample && A.insights.lines.some(l => l.indexOf('tham khảo') !== -1));
const empty = U.analyzeProgressVsResult(rosterA, {});
check('Chưa chấm buổi nào -> báo chưa đủ dữ liệu, không lỗi', empty.sessions.length === 0 && empty.insights.lines[0].indexOf('Chưa có kết quả chấm từng buổi') === 0);

const passed = results.filter(Boolean).length;
console.log(`\nKẾT QUẢ: ${passed}/${results.length} PASS`);
process.exit(passed === results.length ? 0 : 1);

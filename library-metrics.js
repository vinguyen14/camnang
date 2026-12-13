/**
 * CÔNG THỨC ĐỘ PHỦ KHO HỌC LIỆU E-LEARNING (dùng chung) - 10/12/2026
 * Dùng ở 2 nơi, cùng một công thức (= "Mức độ sẵn sàng" của Master Data Hub):
 *   - Thẻ "Sức khỏe kho học liệu" trên Bảng điều khiển (elearning-report.js).
 *   - Báo cáo tuần kho học liệu (scripts/library_report.js, GĐ 3).
 * Sẵn sàng = 50% × (% bài có video) + 50% × (% bài có quiz), tính trên bài TRONG khóa học.
 * Đầu vào: dữ liệu Web App của Hub { sheets: { <tên>: { items: [...] } }, sheetList: [...] }.
 */
(function (root) {
  'use strict';

  const DOMAINS = [
    [/retail|bán lẻ/i, 'Retail', '#2563eb'], [/fnb|f&b|nhà hàng/i, 'FNB', '#ea7a12'],
    [/salon|spa/i, 'Salon', '#db2777'], [/hotel|khách sạn/i, 'Hotel', '#0d9488'],
    [/kế toán|thuế|tax/i, 'Kế toán', '#7c3aed']
  ];
  const domainOf = (name) => { const d = DOMAINS.find(x => x[0].test(String(name || ''))); return d ? { label: d[1], color: d[2] } : { label: 'Khác', color: '#64748b' }; };
  const isUrl = (v) => /^https?:\/\//i.test(String(v || '').trim());
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const readinessOf = (video, quiz, total) => (total ? Math.round(pct(video, total) * 0.5 + pct(quiz, total) * 0.5) : 0);

  function sheetNames(data) { return (data && (data.sheetList || Object.keys(data.sheets || {}))) || []; }
  function lessonsSheetName(data) { return sheetNames(data).find(n => /elearning|masterdata/i.test(n)) || ''; }
  function lessonsOf(data) {
    const sheets = (data && data.sheets) || {};
    return ((sheets[lessonsSheetName(data)] || {}).items || []).filter(it => String(it['Nội dung'] || it['Khóa học'] || '').trim());
  }
  const courseOf = (it) => String(it['Khóa học'] || it['Khóa'] || 'Chưa phân loại').trim();

  // Bản tóm tắt cho thẻ Dashboard (gapLimit: số khóa thiếu hiển thị, mặc định 4)
  function summarize(data, opts) {
    opts = opts || {};
    const sheets = (data && data.sheets) || {};
    const names = sheetNames(data);
    const find = (re) => names.find(n => re.test(n));
    const lessons = lessonsOf(data);
    const count = (re) => { const n = find(re); return n ? ((sheets[n] || {}).items || []).length : 0; };

    const byDomain = {}, byCourse = {};
    let video = 0, quiz = 0;
    lessons.forEach(it => {
      const course = courseOf(it);
      const hasV = isUrl(it['YouTube']), hasQ = isUrl(it['Github']);
      if (hasV) video++;
      if (hasQ) quiz++;
      const d = domainOf(course);
      const D = byDomain[d.label] = byDomain[d.label] || { label: d.label, color: d.color, total: 0, video: 0, quiz: 0 };
      D.total++; if (hasV) D.video++; if (hasQ) D.quiz++;
      const C = byCourse[course] = byCourse[course] || { course, total: 0, missVideo: 0, missQuiz: 0 };
      C.total++; if (!hasV) C.missVideo++; if (!hasQ) C.missQuiz++;
    });
    const videoPct = pct(video, lessons.length), quizPct = pct(quiz, lessons.length);
    const gaps = Object.values(byCourse).filter(C => C.missVideo + C.missQuiz > 0)
      .sort((a, b) => (b.missVideo + b.missQuiz) - (a.missVideo + a.missQuiz));
    return {
      at: Date.now(),
      sheet: lessonsSheetName(data),
      total: lessons.length,
      videoPct, quizPct,
      readiness: readinessOf(video, quiz, lessons.length),
      missVideo: lessons.length - video, missQuiz: lessons.length - quiz,
      courses: Object.keys(byCourse).length,
      mcq: count(/mcq|đề thi/i), cases: count(/tình huống|scenario/i), exercises: count(/exercise|bài tập/i),
      domains: Object.values(byDomain).map(D => ({ label: D.label, color: D.color, total: D.total, readiness: readinessOf(D.video, D.quiz, D.total) })),
      gaps: opts.gapLimit === 0 ? gaps : gaps.slice(0, opts.gapLimit || 4)
    };
  }

  // Danh sách từng bài TRONG khóa học kèm trạng thái video / quiz (cho báo cáo tuần và so sánh tuần)
  function lessonList(data) {
    return lessonsOf(data).map(it => ({
      course: courseOf(it), title: String(it['Nội dung'] || '').trim(),
      video: isUrl(it['YouTube']), quiz: isUrl(it['Github'])
    }));
  }

  const API = { DOMAINS, domainOf, isUrl, pct, readinessOf, summarize, lessonList, lessonsSheetName };
  root.LibraryMetrics = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);

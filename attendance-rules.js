/**
 * QUY TẮC CẢNH BÁO HỌC VIÊN SPCB VẮNG / ĐIỂM THẤP (dùng chung) - 10/12/2026
 * Dùng ở 2 nơi, cùng một logic:
 *   - Thẻ "Học viên cần chú ý" trên Bảng điều khiển (attendance-card.js) - chạy khi mở camnang.
 *   - Agent theo lịch (scripts/attendance_alert.js) - soạn bản nháp trong app Claude.
 *
 * Đầu vào: dữ liệu tab TienDoBuoiHoc + KetQuaHocVien, dạng mảng 2 chiều (dòng đầu là tiêu đề)
 * HOẶC mảng object theo tên cột (như doGet() trả về trong data.sheets[tên].items).
 *
 * Quy tắc (sửa ở RULES):
 *   🔴 Vắng từ 2 buổi trở lên trong một khóa đang chạy.
 *   🔴 Không đạt cuối khóa (Fail / Miss trong KetQuaHocVien) của khóa vừa đóng.
 *   🟠 Vắng buổi gần nhất của khóa đang chạy (cảnh báo sớm, chỉ khi chưa vắng ≥ 2 buổi).
 *   🟡 Điểm dưới 50% ở 2 buổi liền nhau (các buổi có mặt).
 * Chỉ xét khóa SPCB có buổi học / ngày đóng khóa trong RULES.activeDays ngày gần nhất.
 */
(function (root) {
  'use strict';

  const RULES = { absentMin: 2, lowPct: 50, lowStreak: 2, activeDays: 10, groups: ['SPCB'] };
  const ICON = { red: '🔴', orange: '🟠', yellow: '🟡' };

  const s = (v) => (v === null || v === undefined ? '' : String(v)).trim();
  const num = (v) => { const n = parseFloat(s(v).replace(',', '.')); return isFinite(n) ? n : null; };
  const pad = (n) => String(n).padStart(2, '0');
  const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function parseDay(v) {
    const t = s(v);
    let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    return null;
  }
  const daysBetween = (a, b) => Math.round((b - a) / 86400000);

  // Mảng 2 chiều có dòng tiêu đề -> mảng object; mảng object thì giữ nguyên
  function toObjects(values) {
    if (!Array.isArray(values) || !values.length) return [];
    if (!Array.isArray(values[0])) return values.filter(o => o && typeof o === 'object');
    if (values.length < 2) return [];
    const head = values[0].map(s);
    return values.slice(1).filter(r => r && r.some(c => s(c))).map(r => {
      const o = {};
      head.forEach((h, i) => { if (h) o[h] = r[i]; });
      return o;
    });
  }

  function analyze(input, opts) {
    opts = opts || {};
    const rules = Object.assign({}, RULES, opts.rules || {});
    const today = new Date(opts.today ? opts.today.getTime() : Date.now());
    today.setHours(0, 0, 0, 0);
    const inGroup = (r) => !rules.groups || !rules.groups.length || rules.groups.indexOf(s(r['Nhóm Khóa']).toUpperCase()) !== -1;
    const tienDo = toObjects(input && input.tienDo).filter(r => s(r['Ngoài Danh Sách']) !== 'Có' && s(r['Email']) && inGroup(r));
    const ketQua = toObjects(input && input.ketQua).filter(inGroup);

    // ---- Khóa đang chạy: gom theo khóa -> buổi -> học viên ----
    const courses = {};
    tienDo.forEach(r => {
      const id = s(r['Mã Khóa']).toUpperCase();
      const ses = parseInt(s(r['Buổi']), 10);
      if (!id || !(ses > 0)) return;
      const c = courses[id] = courses[id] || { id, group: s(r['Nhóm Khóa']), sessions: {}, people: {}, lastDate: null };
      const d = parseDay(r['Ngày Học']) || parseDay(r['Timestamp']);
      if (d && (!c.lastDate || d > c.lastDate)) c.lastDate = d;
      c.sessions[ses] = c.sessions[ses] || d;
      const em = s(r['Email']).toLowerCase();
      const p = c.people[em] = c.people[em] || { email: em, name: s(r['Họ Tên']), dept: s(r['Phòng Ban']), region: s(r['Khu Vực']) || 'Chưa rõ khu vực', track: s(r['Lộ Trình']), by: {} };
      p.by[ses] = { present: s(r['Điểm Danh']) !== 'Vắng', pct: num(r['Tỷ Lệ (%)']) };
    });

    const alerts = [];
    const active = Object.values(courses).filter(c => c.lastDate && daysBetween(c.lastDate, today) <= rules.activeDays);
    active.forEach(c => {
      const order = Object.keys(c.sessions).map(Number).sort((a, b) => a - b);
      const latest = order[order.length - 1];
      Object.values(c.people).forEach(p => {
        const absent = order.filter(k => p.by[k] && !p.by[k].present);
        const base = { course: c.id, group: c.group, email: p.email, name: p.name, dept: p.dept, region: p.region, track: p.track, gradedSessions: order.length };
        if (absent.length >= rules.absentMin) {
          alerts.push(Object.assign({ level: 'red', type: 'absent', key: `${c.id}|${p.email}|absent|${absent.join(',')}`, detail: `vắng ${absent.map(k => 'Buổi ' + k).join(', ')} (${absent.length}/${order.length} buổi)` }, base));
        } else if (p.by[latest] && !p.by[latest].present) {
          alerts.push(Object.assign({ level: 'orange', type: 'absent_latest', key: `${c.id}|${p.email}|latest|${latest}`, detail: `vắng Buổi ${latest} (buổi gần nhất)` }, base));
        }
        // Điểm thấp liên tiếp trên các buổi có mặt
        let streak = [], best = [];
        order.forEach(k => {
          const x = p.by[k];
          if (x && x.present && x.pct !== null && x.pct < rules.lowPct) { streak.push(k); if (streak.length > best.length) best = streak.slice(); }
          else if (x && x.present) streak = [];
        });
        if (best.length >= rules.lowStreak) {
          alerts.push(Object.assign({ level: 'yellow', type: 'low_score', key: `${c.id}|${p.email}|low|${best.join(',')}`, detail: `điểm dưới ${rules.lowPct}% ở ${best.map(k => `Buổi ${k} (${p.by[k].pct}%)`).join(', ')}` }, base));
        }
      });
    });

    // ---- Khóa vừa đóng: không đạt cuối khóa ----
    const regionOf = (course, email) => { const c = courses[course]; return c && c.people[email] ? c.people[email].region : ''; };
    const closed = {};
    ketQua.forEach(r => {
      const id = s(r['Mã Khóa']).toUpperCase();
      const d = parseDay(r['Timestamp']);
      if (!id || !d || daysBetween(d, today) > rules.activeDays) return;
      const res = s(r['Kết Quả']);
      if (res === 'Pass') return;
      const em = s(r['Email Công Ty']).toLowerCase();
      if (!em) return;
      closed[id] = true;
      alerts.push({
        level: 'red', type: 'final_fail', key: `${id}|${em}|final`, course: id, group: s(r['Nhóm Khóa']), email: em,
        name: s(r['Họ Tên']), dept: s(r['Phòng Ban']), region: regionOf(id, em) || 'Chưa rõ khu vực',
        detail: res === 'Miss' || !res ? 'không làm bài thi cuối khóa' : `chưa đạt cuối khóa (điểm ${s(r['Điểm']) || '?'}, lần ${s(r['Lần Kiểm Tra']) || '?'})`
      });
    });

    const rank = { red: 0, orange: 1, yellow: 2 };
    alerts.sort((a, b) => a.region.localeCompare(b.region, 'vi') || rank[a.level] - rank[b.level] || a.name.localeCompare(b.name, 'vi'));
    return {
      today: isoDay(today), rules,
      activeCourses: active.map(c => ({ id: c.id, sessions: Object.keys(c.sessions).length, learners: Object.keys(c.people).length, lastDate: isoDay(c.lastDate) })),
      closedCourses: Object.keys(closed), alerts
    };
  }

  // Gom cảnh báo theo Khu vực: [{ region, alerts: [...] }]
  function byRegion(alerts) {
    const m = {};
    (alerts || []).forEach(a => { (m[a.region] = m[a.region] || []).push(a); });
    return Object.keys(m).sort((a, b) => a.localeCompare(b, 'vi')).map(region => ({ region, alerts: m[region] }));
  }

  // Tin nhắn gợi ý gửi Quản lý của 1 khu vực
  function regionMessage(region, list) {
    const courseIds = Array.from(new Set(list.map(a => a.course))).join(', ');
    const people = {};
    list.forEach(a => { (people[a.email] = people[a.email] || { name: a.name, dept: a.dept, items: [] }).items.push(a.detail); });
    const n = Object.keys(people).length;
    return [
      `Chào anh/chị Quản lý ${region},`,
      `Khóa đào tạo ${list[0].group || 'SPCB'} ${courseIds} có ${n === 1 ? 'bạn' : n + ' bạn'} trong khu vực mình cần anh/chị hỗ trợ nhắc nhở:`
    ].concat(Object.values(people).map(p => `- ${p.name} (${p.dept}): ${p.items.join('; ')}`))
      .concat(['Nhờ anh/chị nhắc các bạn tham gia đủ các buổi còn lại và ôn tập để đạt bài kiểm tra cuối khóa. Cảm ơn anh/chị!'])
      .join('\n');
  }

  const API = { RULES, ICON, analyze, byRegion, regionMessage, toObjects, parseDay, isoDay };
  root.AttendanceRules = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);

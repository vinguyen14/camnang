/**
 * THẺ "HỌC VIÊN CẦN CHÚ Ý" TRÊN BẢNG ĐIỀU KHIỂN (index.html) - 10/12/2026
 * - Dùng dữ liệu doGet() mà Bảng điều khiển đã tải (sự kiện 'kv:db-loaded' từ fetchDatabase),
 *   lấy tab TienDoBuoiHoc + KetQuaHocVien, áp quy tắc chung trong attendance-rules.js.
 * - Không gọi API riêng, không ghi gì lên Sheet, không gửi tin nhắn: chỉ hiển thị + nút copy tin nhắn gợi ý.
 * - Gắn trên cùng tab Tổng quan (trước thẻ kho học liệu / hàng biểu đồ), gắn lại sau mỗi lần switchTab('tong-quan').
 */
(function () {
  'use strict';
  const MOUNT_ID = 'attendance-alert-card';
  const CACHE_KEY = 'kv_attendance_alerts';
  let last = null; // kết quả phân tích gần nhất

  const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) { return null; } }
  function writeCache(r) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(r)); } catch (e) {} }

  // Dữ liệu doGet() -> kết quả cảnh báo
  function fromDump(data) {
    const R = window.AttendanceRules;
    if (!R || !data || !data.sheets) return null;
    const tab = (name) => (data.sheets[name] && data.sheets[name].items) || [];
    if (!data.sheets.TienDoBuoiHoc) return { at: Date.now(), missing: true, alerts: [], activeCourses: [], closedCourses: [] };
    const r = R.analyze({ tienDo: tab('TienDoBuoiHoc'), ketQua: tab('KetQuaHocVien') });
    r.at = Date.now();
    return r;
  }

  const css = `
  #${MOUNT_ID} { --aa-line: rgba(30,27,60,.09); --aa-ink: #1d1b30; --aa-muted: #6b6883; --aa-accent: #5a48d8; --aa-red: #c0263f; --aa-orange: #c2610c; --aa-yellow: #9a7a06;
    --aa-red-bg: rgba(192,38,63,.08); --aa-orange-bg: rgba(194,97,12,.09); --aa-yellow-bg: rgba(202,160,8,.11);
    background: var(--aurora-glass-bg, #fff); border: 1px solid var(--aurora-glass-border, #e2e8f0); border-radius: 18px; box-shadow: var(--aurora-glass-shadow, 0 1px 3px rgba(0,0,0,.05));
    padding: 20px 22px; margin-bottom: 24px; backdrop-filter: blur(18px); color: var(--aa-ink); }
  html[data-aurora="dark"] #${MOUNT_ID} { --aa-line: rgba(255,255,255,.08); --aa-ink: #ecebf7; --aa-muted: #a6a3bd; --aa-accent: #a99cff; --aa-red: #ff8aa0; --aa-orange: #ffb26b; --aa-yellow: #f3d36b;
    --aa-red-bg: rgba(255,138,160,.12); --aa-orange-bg: rgba(255,178,107,.12); --aa-yellow-bg: rgba(243,211,107,.12); }
  #${MOUNT_ID} .aa-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  #${MOUNT_ID} .aa-eyebrow { font-size: 10.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--aa-accent); }
  #${MOUNT_ID} .aa-title { font-family: 'Fraunces', Georgia, serif; font-size: 18px; font-weight: 600; margin-top: 2px; }
  #${MOUNT_ID} .aa-sub { font-size: 11.5px; color: var(--aa-muted); margin-top: 2px; }
  #${MOUNT_ID} .aa-btn { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 650; padding: 6px 11px; border-radius: 10px; border: 1px solid var(--aa-line); background: transparent; color: var(--aa-ink); cursor: pointer; text-decoration: none; white-space: nowrap; }
  #${MOUNT_ID} .aa-btn:hover { border-color: var(--aa-accent); color: var(--aa-accent); }
  #${MOUNT_ID} .aa-counts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
  #${MOUNT_ID} .aa-pill { font-size: 11.5px; font-weight: 650; padding: 5px 10px; border-radius: 999px; }
  #${MOUNT_ID} .aa-pill.red { background: var(--aa-red-bg); color: var(--aa-red); }
  #${MOUNT_ID} .aa-pill.orange { background: var(--aa-orange-bg); color: var(--aa-orange); }
  #${MOUNT_ID} .aa-pill.yellow { background: var(--aa-yellow-bg); color: var(--aa-yellow); }
  #${MOUNT_ID} .aa-regions { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; margin-top: 14px; }
  #${MOUNT_ID} .aa-region { border: 1px solid var(--aa-line); border-radius: 14px; padding: 12px 14px; min-width: 0; }
  #${MOUNT_ID} .aa-region-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
  #${MOUNT_ID} .aa-region-head b { font-size: 13px; }
  #${MOUNT_ID} .aa-item { display: flex; gap: 8px; font-size: 12px; line-height: 1.45; padding: 4px 0; border-top: 1px dashed var(--aa-line); }
  #${MOUNT_ID} .aa-item:first-of-type { border-top: 0; }
  #${MOUNT_ID} .aa-item small { color: var(--aa-muted); }
  #${MOUNT_ID} .aa-item .red { color: var(--aa-red); } #${MOUNT_ID} .aa-item .orange { color: var(--aa-orange); } #${MOUNT_ID} .aa-item .yellow { color: var(--aa-yellow); }
  #${MOUNT_ID} .aa-note { font-size: 11.5px; color: var(--aa-muted); margin-top: 10px; }`;
  function ensureCss() {
    if (document.getElementById('aa-css')) return;
    const st = document.createElement('style'); st.id = 'aa-css'; st.textContent = css; document.head.appendChild(st);
  }

  const LEVEL_LABEL = { red: 'Cần xử lý', orange: 'Vắng buổi gần nhất', yellow: 'Điểm thấp' };
  const TYPE_ICON = { red: 'fa-circle-exclamation', orange: 'fa-user-clock', yellow: 'fa-chart-line' };

  function render(card, r) {
    const R = window.AttendanceRules;
    const head = (sub) => `<div class="aa-head"><div><div class="aa-eyebrow">Khóa SPCB đang chạy</div><div class="aa-title">Học viên cần chú ý</div><div class="aa-sub">${sub}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="aa-btn" data-aa-refresh title="Tải lại dữ liệu từ Google Sheets"><i class="fas fa-rotate"></i>Làm mới</button></div></div>`;
    if (!R) { card.innerHTML = head('Thiếu file attendance-rules.js'); return; }
    if (!r) { card.innerHTML = head('<i class="fas fa-circle-notch fa-spin"></i> Đang chờ dữ liệu từ Google Sheets... (cần kết nối API trong Cài đặt)'); return; }
    if (r.missing) { card.innerHTML = head('Sheet chưa có tab TienDoBuoiHoc — tab này tự tạo khi chấm buổi đầu tiên trong SPCB.'); return; }
    const time = new Date(r.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
    const courses = r.activeCourses.map(c => `${esc(c.id)} (đã chấm ${c.sessions} buổi, ${c.learners} HV)`).join(', ');
    const sub = `${courses ? 'Đang theo dõi: ' + courses : 'Không có khóa SPCB nào chấm buổi trong ' + r.rules.activeDays + ' ngày qua'}${r.closedCourses.length ? ' • Vừa đóng: ' + r.closedCourses.map(esc).join(', ') : ''} • cập nhật ${esc(time)}`;
    if (!r.alerts.length) {
      card.innerHTML = head(sub) + `<div class="aa-note">🎉 Không có học viên nào cần chú ý.</div>`;
      return;
    }
    const n = (lv) => r.alerts.filter(a => a.level === lv).length;
    const counts = ['red', 'orange', 'yellow'].filter(lv => n(lv)).map(lv => `<span class="aa-pill ${lv}">${R.ICON[lv]} ${n(lv)} ${LEVEL_LABEL[lv]}</span>`).join('');
    const groups = R.byRegion(r.alerts);
    card.innerHTML = head(sub) + `<div class="aa-counts">${counts}</div>
      <div class="aa-regions">${groups.map((g, i) => `<div class="aa-region">
        <div class="aa-region-head"><b>${esc(g.region)} <small style="color:var(--aa-muted);font-weight:500">(${g.alerts.length})</small></b>
          <button class="aa-btn" data-aa-copy="${i}" title="Copy tin nhắn gợi ý gửi Quản lý khu vực"><i class="fas fa-copy"></i>Copy tin nhắn</button></div>
        ${g.alerts.map(a => `<div class="aa-item"><i class="fas ${TYPE_ICON[a.level]} ${a.level}" style="margin-top:3px"></i><div><b>${esc(a.name)}</b> <small>${esc(a.dept)} · ${esc(a.course)}</small><br>${esc(a.detail)}</div></div>`).join('')}
      </div>`).join('')}</div>
      <div class="aa-note">Quy tắc: vắng từ ${r.rules.absentMin} buổi • vắng buổi gần nhất • điểm dưới ${r.rules.lowPct}% ở ${r.rules.lowStreak} buổi liền • không đạt cuối khóa (${r.rules.activeDays} ngày gần nhất). Trang không tự gửi tin nhắn.</div>`;
    card._groups = groups;
  }

  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) {} ta.remove();
    }
    const old = btn.innerHTML; btn.innerHTML = '<i class="fas fa-check"></i>Đã copy'; setTimeout(() => { btn.innerHTML = old; }, 1500);
  }

  function mount() {
    const chart = document.getElementById('performanceChart');
    if (!chart) return;
    let row = chart.closest('.grid');
    while (row && row.parentElement && row.parentElement.closest('.grid')) row = row.parentElement.closest('.grid');
    if (!row || !row.parentElement) return;
    ensureCss();
    let card = document.getElementById(MOUNT_ID);
    if (!card) {
      card = document.createElement('section');
      card.id = MOUNT_ID;
      // Luôn nằm trên thẻ kho học liệu (nếu thẻ đó đã gắn)
      const er = document.getElementById('elearning-health-card');
      row.parentElement.insertBefore(card, er && er.parentElement === row.parentElement ? er : row);
      card.addEventListener('click', (e) => {
        const cp = e.target.closest('[data-aa-copy]');
        if (cp && card._groups) {
          const g = card._groups[+cp.getAttribute('data-aa-copy')];
          if (g) copyText(window.AttendanceRules.regionMessage(g.region, g.alerts), cp);
          return;
        }
        const rf = e.target.closest('[data-aa-refresh]');
        if (rf && typeof window.fetchDatabase === 'function') {
          rf.disabled = true; rf.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>Đang tải';
          Promise.resolve(window.fetchDatabase()).finally(() => { const cur = document.getElementById(MOUNT_ID); if (cur) render(cur, last); });
        }
      });
    }
    render(card, last);
  }

  // Bảng điều khiển tải xong dữ liệu -> phân tích lại
  window.addEventListener('kv:db-loaded', (e) => {
    const r = fromDump(e.detail);
    if (!r) return;
    last = r;
    writeCache(r);
    const cur = document.getElementById(MOUNT_ID);
    if (cur) render(cur, last);
  });

  function hook() {
    if (typeof window.switchTab !== 'function' || window.switchTab.__aaWrapped) return;
    const orig = window.switchTab;
    window.switchTab = function (tabId) {
      const res = orig.apply(this, arguments);
      if (tabId === 'tong-quan') setTimeout(mount, 0);
      return res;
    };
    window.switchTab.__aaWrapped = true;
  }
  last = readCache();
  hook();
  window.addEventListener('load', () => { hook(); mount(); });
  window.renderAttendanceAlerts = mount;
})();

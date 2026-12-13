/**
 * NHẬP BÁO CÁO TỪ FILE VÀO MASTERDB (13/12/2026)
 * - Trainer chạy script trên máy (report/_tools/build_report.py) để chuẩn hóa Excel thô -> file JSON tổng hợp
 *   (masterdb_import_YYYY.json, mỗi khóa 1 dòng, KHÔNG có tên / email học viên).
 * - Trang này đọc file đó NGAY TRÊN TRÌNH DUYỆT (không tải file lên đâu cả), so với MasterDB đang có trên máy,
 *   cho xem trước: Mới / Khác / Giống. Mặc định chỉ chọn khóa MỚI – khóa đã có (VD tháng 1 nhập tay) không bị ghi đè
 *   trừ khi Trainer tự tick.
 * - Chỉ gửi đúng 16 cột MasterDB qua action batch_upsert (token do system-config.js gắn như mọi lệnh khác).
 * - Chặn cả file nếu thấy email hoặc mã nhân viên trong dữ liệu (file tổng hợp không được chứa dữ liệu cá nhân).
 * Phần xử lý thuần (parse / sanitize / diff) export cho Node để test: scripts/test_report_import.js
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ReportImport = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FILE_KIND = 'trainer-os-masterdb-import';
  // Đúng thứ tự cột MasterDB trong code.js (MASTER_HEADERS)
  const FIELDS = ['timestamp', 'groupName', 'courseId', 'month', 'startDate', 'finishDate', 'totalTrainees',
    'passedTrainees', 'failedTrainees', 'csat', 'highlights', 'issues', 'actionPlan', 'status', 'listLink', 'quizLink'];
  const NUM_FIELDS = ['totalTrainees', 'passedTrainees', 'failedTrainees'];
  const COMPARE_FIELDS = ['groupName', 'month', 'startDate', 'finishDate', 'totalTrainees', 'passedTrainees', 'failedTrainees', 'csat', 'highlights', 'issues', 'status'];
  const MAX_ITEMS = 2000;      // giới hạn của batch_upsert phía backend
  const MAX_TEXT = 1000;

  const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  const EMP_CODE_RE = /\b(?:HN|SG|DN|CT|BT|HP|NT|QN|HCM|LĐ|NĐ|LD|ND)\d{5}\b/i;

  const normId = (v) => String(v === null || v === undefined ? '' : v).trim().toUpperCase();
  const str = (v) => (v === null || v === undefined) ? '' : String(v).trim();

  function toNum(v) {
    const n = Number(String(v === null || v === undefined ? '' : v).replace(',', '.'));
    return isFinite(n) && n >= 0 ? Math.round(n) : 0;
  }

  // Một dòng trong file -> đúng 16 cột MasterDB (bỏ mọi trường phụ như _trainer, _source...)
  function sanitizeItem(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    FIELDS.forEach(f => {
      if (NUM_FIELDS.includes(f)) out[f] = toNum(r[f]);
      else if (f === 'timestamp') { const t = Number(r[f]); out[f] = isFinite(t) && t > 0 ? t : Date.now(); }
      else if (f === 'month') { const m = parseInt(r[f], 10); out[f] = m >= 1 && m <= 12 ? m : ''; }
      else out[f] = str(r[f]).slice(0, MAX_TEXT);
    });
    out.courseId = normId(out.courseId);
    if (out.csat !== '') {
      const c = Number(String(out.csat).replace(',', '.'));
      out.csat = isFinite(c) && c >= 0 && c <= 5 ? c.toFixed(2) : '';
    }
    if (out.passedTrainees + out.failedTrainees > out.totalTrainees) out.totalTrainees = out.passedTrainees + out.failedTrainees;
    return out;
  }

  // Quét MỌI trường của dòng (kể cả trường phụ / lồng nhau) – có email hoặc mã nhân viên là từ chối
  function findPersonalData(item) {
    const o = item && typeof item === 'object' ? item : {};
    for (const f of Object.keys(o)) {
      let v;
      try { v = typeof o[f] === 'object' ? JSON.stringify(o[f]) : str(o[f]); } catch (e) { v = ''; }
      if (EMAIL_RE.test(v)) return `${f}: có địa chỉ email`;
      if (EMP_CODE_RE.test(v)) return `${f}: có mã nhân viên`;
    }
    return '';
  }

  // Văn bản file JSON -> { items, errors, year }
  function parseImportFile(text) {
    let data;
    try { data = JSON.parse(String(text || '')); } catch (e) { return { items: [], errors: ['File không phải JSON hợp lệ.'] }; }
    if (!data || data.kind !== FILE_KIND || !Array.isArray(data.items)) {
      return { items: [], errors: ['File không đúng mẫu "' + FILE_KIND + '" (hãy dùng file masterdb_import_YYYY.json do script tạo).'] };
    }
    if (data.items.length > MAX_ITEMS) return { items: [], errors: [`File có ${data.items.length} khóa, vượt giới hạn ${MAX_ITEMS}.`] };
    const errors = [];
    const items = [];
    const seen = new Set();
    data.items.forEach((raw, i) => {
      const it = sanitizeItem(raw);
      if (!it.courseId) { errors.push(`Dòng ${i + 1}: thiếu Mã khóa.`); return; }
      const pii = findPersonalData(raw && typeof raw === 'object' ? Object.assign({}, raw, it) : it);
      if (pii) { errors.push(`Khóa ${it.courseId}: ${pii} – file tổng hợp không được chứa dữ liệu cá nhân.`); return; }
      if (seen.has(it.courseId)) { errors.push(`Khóa ${it.courseId} bị trùng trong file.`); return; }
      seen.add(it.courseId);
      items.push(it);
    });
    return { items, errors, year: data.year || '' };
  }

  // So với MasterDB trên máy -> [{ item, status: 'new'|'changed'|'same', changes: [field] }]
  function diffWithLocal(items, localDb) {
    const local = {};
    (Array.isArray(localDb) ? localDb : []).forEach(d => { const id = normId(d && d.courseId); if (id && !(id in local)) local[id] = d; });
    return items.map(it => {
      const old = local[it.courseId];
      if (!old) return { item: it, status: 'new', changes: [] };
      const changes = COMPARE_FIELDS.filter(f => {
        const a = NUM_FIELDS.includes(f) ? toNum(old[f]) : str(old[f]);
        const b = NUM_FIELDS.includes(f) ? toNum(it[f]) : str(it[f]);
        if (f === 'csat') return a !== '' && b !== '' ? Math.abs(Number(a) - Number(b)) > 0.005 : a !== b;
        if (f === 'month') return String(parseInt(a, 10) || '') !== String(parseInt(b, 10) || '');
        if (f === 'startDate' || f === 'finishDate') return a.slice(0, 10) !== b.slice(0, 10);
        return a !== b;
      });
      return { item: it, status: changes.length ? 'changed' : 'same', changes, old };
    });
  }

  // Ghép các khóa đã đẩy vào MasterDB trên máy (để Dashboard thấy ngay, không chờ tải lại)
  function mergeIntoLocal(localDb, items) {
    const list = Array.isArray(localDb) ? localDb.slice() : [];
    const index = {};
    list.forEach((d, i) => { const id = normId(d && d.courseId); if (id && !(id in index)) index[id] = i; });
    items.forEach(it => {
      if (it.courseId in index) list[index[it.courseId]] = Object.assign({}, list[index[it.courseId]], it);
      else { index[it.courseId] = list.length; list.push(Object.assign({}, it)); }
    });
    return list;
  }

  // ======================= GIAO DIỆN (chỉ chạy trên trình duyệt) =======================
  function mountUI(containerId) {
    if (typeof document === 'undefined') return;
    const box = document.getElementById(containerId || 'report-import');
    if (!box) return;
    const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const LABEL = { new: ['Mới', 'bg-emerald-100 text-emerald-700'], changed: ['Khác', 'bg-amber-100 text-amber-700'], same: ['Giống', 'bg-slate-100 text-slate-500'] };
    let rows = [];

    box.innerHTML = `
      <div class="bg-white p-6 rounded-2xl border border-violet-200 shadow-sm">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
          <div>
            <h4 class="font-bold text-violet-800 flex items-center gap-2"><i class="fas fa-file-import"></i> Nhập báo cáo từ file</h4>
            <p class="text-xs text-slate-500 mt-1 leading-relaxed">Chọn file <b>masterdb_import_YYYY.json</b> (do script tổng hợp trên máy tạo ra). File được đọc ngay trên trình duyệt, chỉ số liệu tổng theo khóa được gửi lên MasterDB.</p>
          </div>
          <label class="btn-primary cursor-pointer py-2.5 px-4 bg-violet-600 border-violet-700 hover:bg-violet-700 text-sm whitespace-nowrap">
            <i class="fas fa-folder-open mr-1"></i> Chọn file JSON
            <input id="ri-file" type="file" accept=".json,application/json" class="hidden">
          </label>
        </div>
        <div id="ri-msg" class="text-xs"></div>
        <div id="ri-preview" class="hidden mt-4">
          <div class="flex flex-wrap items-center gap-3 mb-2 text-xs">
            <span id="ri-sum" class="text-slate-600"></span>
            <label class="flex items-center gap-1 text-slate-600"><input id="ri-show-same" type="checkbox"> Hiện cả khóa giống hệt</label>
          </div>
          <div class="max-h-[420px] overflow-auto border border-slate-200 rounded-xl">
            <table class="w-full text-xs">
              <thead class="bg-slate-50 sticky top-0"><tr class="text-left text-slate-500">
                <th class="p-2"><input id="ri-all" type="checkbox" title="Chọn / bỏ chọn tất cả"></th>
                <th class="p-2">Mã khóa</th><th class="p-2">Nhóm</th><th class="p-2">Tháng</th><th class="p-2">HV</th><th class="p-2">Đạt</th><th class="p-2">Chưa đạt</th><th class="p-2">CSAT</th><th class="p-2">Trạng thái</th>
              </tr></thead>
              <tbody id="ri-body"></tbody>
            </table>
          </div>
          <div class="flex flex-col md:flex-row md:items-center gap-3 mt-3">
            <p class="text-[11px] text-slate-500 flex-1"><i class="fas fa-shield-alt text-emerald-600 mr-1"></i>Mặc định chỉ chọn khóa <b>Mới</b>. Khóa <b>Khác</b> (đã có trên máy, VD nhập tay) chỉ bị ghi đè khi bạn tự tick. So sánh với MasterDB đã tải gần nhất trên máy này.</p>
            <button id="ri-push" class="btn-primary py-2.5 px-5 bg-emerald-600 border-emerald-700 hover:bg-emerald-700 text-sm"><i class="fas fa-cloud-upload-alt mr-1"></i> Đẩy <span id="ri-count">0</span> khóa lên MasterDB</button>
          </div>
        </div>
      </div>`;

    const $ = (id) => document.getElementById(id);
    const msg = (html, tone) => { $('ri-msg').innerHTML = html ? `<div class="mt-2 p-3 rounded-xl ${tone === 'err' ? 'bg-rose-50 text-rose-700 border border-rose-200' : tone === 'ok' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-50 text-slate-600 border border-slate-200'}">${html}</div>` : ''; };
    const readLocal = () => { try { const d = JSON.parse(localStorage.getItem('kv_master_db') || '[]'); return Array.isArray(d) ? d : []; } catch (e) { return []; } };

    function render() {
      const showSame = $('ri-show-same').checked;
      const vis = rows.filter(r => showSame || r.status !== 'same');
      $('ri-body').innerHTML = vis.map(r => {
        const i = rows.indexOf(r); const it = r.item; const [lb, cls] = LABEL[r.status];
        const tip = r.status === 'changed' ? ` title="Khác ở: ${esc(r.changes.join(', '))}"` : '';
        return `<tr class="border-t border-slate-100 ${r.checked ? 'bg-violet-50/40' : ''}">
          <td class="p-2"><input type="checkbox" data-i="${i}" ${r.checked ? 'checked' : ''} ${r.status === 'same' ? 'disabled' : ''}></td>
          <td class="p-2 font-semibold text-slate-700">${esc(it.courseId)}</td><td class="p-2">${esc(it.groupName)}</td><td class="p-2">${esc(it.month)}</td>
          <td class="p-2">${it.totalTrainees}</td><td class="p-2">${it.passedTrainees}</td><td class="p-2">${it.failedTrainees}</td><td class="p-2">${esc(it.csat || '–')}</td>
          <td class="p-2"><span class="px-2 py-0.5 rounded-full font-bold ${cls}"${tip}>${lb}${r.status === 'changed' ? ' (' + r.changes.length + ')' : ''}</span></td></tr>`;
      }).join('') || '<tr><td colspan="9" class="p-4 text-center text-slate-400">Không có khóa nào cần đẩy.</td></tr>';
      const c = { new: 0, changed: 0, same: 0 }; rows.forEach(r => c[r.status]++);
      $('ri-sum').innerHTML = `<b>${rows.length}</b> khóa trong file · <span class="text-emerald-700">${c.new} mới</span> · <span class="text-amber-700">${c.changed} khác</span> · ${c.same} giống`;
      $('ri-count').textContent = rows.filter(r => r.checked).length;
    }

    $('ri-file').addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) return msg('File quá lớn (giới hạn 5MB).', 'err');
      const reader = new FileReader();
      reader.onload = () => {
        const res = parseImportFile(reader.result);
        if (res.errors.length) {
          rows = []; $('ri-preview').classList.add('hidden');
          return msg('<b>Không nhập được file:</b><br>' + res.errors.slice(0, 8).map(esc).join('<br>') + (res.errors.length > 8 ? `<br>… và ${res.errors.length - 8} lỗi khác` : ''), 'err');
        }
        rows = diffWithLocal(res.items, readLocal()).map(r => Object.assign(r, { checked: r.status === 'new' }));
        msg(`Đã đọc <b>${esc(f.name)}</b>${res.year ? ' – năm ' + esc(res.year) : ''}. Kiểm tra danh sách rồi bấm Đẩy.`);
        $('ri-preview').classList.remove('hidden');
        render();
      };
      reader.onerror = () => msg('Không đọc được file.', 'err');
      reader.readAsText(f, 'utf-8');
    });
    $('ri-show-same').addEventListener('change', render);
    $('ri-all').addEventListener('change', (ev) => { rows.forEach(r => { if (r.status !== 'same') r.checked = ev.target.checked; }); render(); });
    $('ri-body').addEventListener('change', (ev) => {
      const i = ev.target.getAttribute && ev.target.getAttribute('data-i');
      if (i === null || i === undefined) return;
      rows[+i].checked = ev.target.checked; render();
    });
    $('ri-push').addEventListener('click', async () => {
      const chosen = rows.filter(r => r.checked).map(r => r.item);
      if (!chosen.length) return msg('Chưa chọn khóa nào.', 'err');
      const over = rows.filter(r => r.checked && r.status === 'changed').length;
      const api = typeof getGlobalApiUrl === 'function' ? getGlobalApiUrl() : (localStorage.getItem('kv_api_url') || '');
      if (!api) return msg('Chưa có Link API – vào tab Cá nhân & Kết nối API để cài đặt.', 'err');
      if (!confirm(`Đẩy ${chosen.length} khóa lên MasterDB?` + (over ? `\n⚠️ ${over} khóa đã có sẽ bị GHI ĐÈ bằng số liệu trong file.` : ''))) return;
      const btn = $('ri-push'); btn.disabled = true; btn.classList.add('opacity-70');
      try {
        const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'batch_upsert', items: chosen }) });
        const data = await res.json();
        if (data.status !== 'success') throw new Error(data.message || 'Lỗi server');
        localStorage.setItem('kv_master_db', JSON.stringify(mergeIntoLocal(readLocal(), chosen)));
        rows = diffWithLocal(rows.map(r => r.item), readLocal()).map(r => Object.assign(r, { checked: false }));
        render();
        msg(`✅ Đã đẩy <b>${data.upserted}</b> khóa lên MasterDB${data.skipped ? ` (bỏ qua ${data.skipped})` : ''}. Bảng điều khiển sẽ thấy số liệu mới ở lần tải tiếp theo.`, 'ok');
        if (typeof showToast === 'function') showToast(`☁️ Đã nhập ${data.upserted} khóa vào MasterDB`);
      } catch (e) {
        msg('⚠️ Chưa đẩy được: ' + esc(e.message), 'err');
      } finally { btn.disabled = false; btn.classList.remove('opacity-70'); }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountUI('report-import'));
    else mountUI('report-import');
  }

  return { FILE_KIND, FIELDS, sanitizeItem, findPersonalData, parseImportFile, diffWithLocal, mergeIntoLocal, mountUI };
});

/**
 * TRAINER OS v6.4 ENTERPRISE - GLOBAL SYSTEM CONFIGURATION HUB
 * - Nơi tập trung duy nhất (Single Source of Truth) quản lý cấu hình toàn hệ thống.
 * - Mọi trang HTML (13 file) đều đọc link API qua hàm getGlobalApiUrl().
 * - Khi có link Web App mới, chỉ cần sửa DUY NHẤT biến DEFAULT_API_URL ở đây
 *   hoặc dán trên giao diện Settings, toàn bộ hệ thống sẽ tự động ăn khớp 100%.
 * - Sprint 0 (21/11/2026): Tự động đính kèm API Token vào mọi request gửi tới Web App,
 *   chỉ chấp nhận link Web App Google Apps Script hợp lệ.
 */

(function (window) {
  'use strict';

  // 0. GIAO DIỆN (chạy sớm trong <head> để trang không chớp màu cũ)
  // - Mặc định giao diện "Frost Lab" (file theme-mono.css: trắng sương, xanh băng, một màu nhấn teal thép).
  //   Quay lại Aurora rực: localStorage.setItem('kv_ui_theme', 'aurora').
  // - Đặt sẵn Sáng / Tối đã lưu để chế độ tối không bị chớp trắng khi tải trang.
  try {
    const root = window.document && window.document.documentElement;
    if (root) {
      if (window.localStorage.getItem('kv_ui_theme') !== 'aurora') root.classList.add('mono');
      const mode = window.localStorage.getItem('kv_aurora_theme_mode');
      if (!root.getAttribute('data-aurora')) root.setAttribute('data-aurora', mode === 'dark' ? 'dark' : 'light');
      // Gắn sẵn lớp của menu trái/Aurora + trạng thái thu gọn ngay từ <head> (trước đây sidebar-nav.js ở cuối trang
      // mới gắn -> trang hiện giao diện thô một nhịp rồi mới đổi, nhìn như "dính giao diện cũ" khi chuyển trang).
      const file = (window.location.pathname.split('/').pop() || 'index.html').split('?')[0] || 'index.html';
      root.classList.add('aurora-sidebar');
      if (file === 'system-workflow.html') root.classList.add('aurora-sidebar-force-dark');
      else if (file !== 'coderunner.html') root.classList.add('aurora-ui');
      if (window.localStorage.getItem('kv_sidebar_expanded') === 'false') root.classList.add('sb-collapsed');
    }
  } catch (e) {
    if (window.document && window.document.documentElement) window.document.documentElement.classList.add('mono');
  }

  // 0b. GIAO DIỆN THEO MÙA — tự nhận mùa theo tháng: Xuân T1–3, Hạ T4–6, Thu T7–9, Đông T10–12.
  //   localStorage 'kv_season'    = 'auto' (mặc định) | 'spring' | 'summer' | 'autumn' | 'winter'  (chọn tay)
  //   localStorage 'kv_season_fx' = 'off' để tắt hiệu ứng rơi (tuyết / hoa đào / hoa phượng / lá thu)
  //   Màu theo mùa nằm trong theme-mono.css (html[data-season]); hiệu ứng rơi ở season-fx.js.
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const KVSeason = {
    LIST: SEASONS,
    NAMES: { spring: 'Xuân', summer: 'Hạ', autumn: 'Thu', winter: 'Đông' },
    FX_NAMES: { spring: 'Hoa mơ trắng', summer: 'Mưa hạ', autumn: 'Hoa sữa', winter: 'Tuyết' }, // màu hợp mệnh Thủy
    fromMonth(m) { return SEASONS[Math.floor(((Number(m) || 1) - 1) / 3) % 4]; },
    mode() { try { const v = window.localStorage.getItem('kv_season'); return SEASONS.includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } },
    current() { const m = KVSeason.mode(); return m === 'auto' ? KVSeason.fromMonth(new Date().getMonth() + 1) : m; },
    fxOn() { try { return window.localStorage.getItem('kv_season_fx') !== 'off'; } catch (e) { return true; } },
    apply() {
      const root = window.document && window.document.documentElement;
      if (root) root.setAttribute('data-season', KVSeason.current());
      try { window.dispatchEvent(new CustomEvent('kv-season-changed', { detail: { season: KVSeason.current(), mode: KVSeason.mode() } })); } catch (e) {}
    },
    set(mode) {
      try { if (SEASONS.includes(mode)) window.localStorage.setItem('kv_season', mode); else window.localStorage.removeItem('kv_season'); } catch (e) {}
      KVSeason.apply();
    },
    // Vòng chọn: Tự động -> Xuân -> Hạ -> Thu -> Đông -> Tự động
    cycle() { const order = ['auto'].concat(SEASONS); KVSeason.set(order[(order.indexOf(KVSeason.mode()) + 1) % order.length]); },
    setFx(on) {
      try { if (on) window.localStorage.removeItem('kv_season_fx'); else window.localStorage.setItem('kv_season_fx', 'off'); } catch (e) {}
      KVSeason.apply();
    }
  };
  window.KVSeason = KVSeason;
  try {
    if (window.document && window.document.documentElement) {
      window.document.documentElement.setAttribute('data-season', KVSeason.current());
      // Nạp hiệu ứng rơi (file nhỏ, không chặn trang). Cùng thư mục với system-config.js.
      const me = window.document.currentScript && window.document.currentScript.src;
      const fx = window.document.createElement('script');
      fx.src = me ? me.replace(/system-config\.js(\?.*)?$/, 'season-fx.js') : 'season-fx.js';
      fx.defer = true;
      (window.document.head || window.document.documentElement).appendChild(fx);
    }
  } catch (e) {}

  // 1. LINK WEB APP GOOGLE APPS SCRIPT MẶC ĐỊNH DUY NHẤT CỦA TOÀN DỰ ÁN
  const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbxk_ZgUBCTN4ShKpQNgWilmXc12QFPIJf2Mdbk0XE6IOzGW01KGjAfbrXHZSQ2dVlbGGA/exec';
  // Link cũ đã ngừng dùng (bản cũ từng tự lưu vào localStorage của mọi máy) -> tự động gỡ để chuyển sang link mới
  const LEGACY_API_URLS = [
    'https://script.google.com/macros/s/AKfycbw_-mVQH6OLCPSuz78lY_kAmZUtmFOa6WB__Oo6VUJ_9IPukh4C0y8c5LZ7C98_cE4hbQ/exec'
  ];
  const API_URL_PATTERN =/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
  const TOKEN_KEY = 'kv_api_token';

  function isValidApiUrl(url) {
    return typeof url === 'string' && API_URL_PATTERN.test(url.trim());
  }

  // 2. HÀM LẤY LINK API TẬP TRUNG (Ưu tiên: link hợp lệ do người dùng nhập > Mặc định hệ thống)
  window.getGlobalApiUrl = function () {
    try {
      const customUrl = localStorage.getItem('kv_api_url');
      if (customUrl && isValidApiUrl(customUrl)) {
        return customUrl.trim();
      }
    } catch (e) {}
    return DEFAULT_API_URL;
  };

  // 3. HÀM CẬP NHẬT LINK API TOÀN HỆ THỐNG
  // Trả về true nếu lưu thành công. Link rỗng = quay về link mặc định. Link sai định dạng bị từ chối.
  window.setGlobalApiUrl = function (newUrl) {
    const cleanUrl = (typeof newUrl === 'string') ? newUrl.trim() : '';
    if (cleanUrl && !isValidApiUrl(cleanUrl)) return false;
    try {
      if (cleanUrl && cleanUrl !== DEFAULT_API_URL) localStorage.setItem('kv_api_url', cleanUrl);
      else localStorage.removeItem('kv_api_url');
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('kv_api_url_changed', { detail: { url: window.getGlobalApiUrl() } }));
    return true;
  };

  // 4. API TOKEN (chỉ lưu trên máy này, KHÔNG đồng bộ lên Cloud)
  window.getApiToken = function () {
    try { return (localStorage.getItem(TOKEN_KEY) || '').trim(); } catch (e) { return ''; }
  };
  window.setApiToken = function (token) {
    const clean = (typeof token === 'string') ? token.trim() : '';
    try {
      if (clean) localStorage.setItem(TOKEN_KEY, clean);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('kv_api_url_changed', { detail: { url: window.getGlobalApiUrl() } }));
  };

  // 4b. LINK KHO E-LEARNING CHO MASTER DATA HUB (27/11/2026)
  // Hub đọc kho tri thức sản phẩm E-Learning (Apps Script "KNOWLEDGE HUB MULTI-SHEET ENGINE" gắn với Sheet
  // masterdata e-learning), KHÔNG phải backend Trainer OS. Trước đây Hub dùng chung kv_api_url với Trainer OS
  // nên hiện nhầm các sheet MasterDB / KetQuaHocVien... Link Hub lưu riêng ở kv_hub_api_url.
  // Web App chỉ ĐỌC Sheet "Masterdata E-Learning - V1" (nội dung đào tạo công khai, không có lệnh ghi) -> đặt sẵn để mọi máy tự kết nối
  const DEFAULT_HUB_API_URL = 'https://script.google.com/macros/s/AKfycbzWOdSvFRGrEcPIO0EDuDWAqRgOum7AAcU6-oeA5JMOizC7R6GfjfWtWXlSbjSShRWmEQ/exec';
  const HUB_KEY = 'kv_hub_api_url';
  window.getHubApiUrl = function () {
    try {
      const custom = localStorage.getItem(HUB_KEY);
      if (custom && isValidApiUrl(custom)) return custom.trim();
    } catch (e) {}
    return DEFAULT_HUB_API_URL;
  };
  // Trả về true nếu lưu thành công. Link rỗng = quay về link mặc định của Hub.
  window.setHubApiUrl = function (newUrl) {
    const clean = (typeof newUrl === 'string') ? newUrl.trim() : '';
    if (clean && !isValidApiUrl(clean)) return false;
    if (clean && clean === window.getGlobalApiUrl()) return false; // Không cho trỏ Hub vào backend Trainer OS
    try {
      if (clean && clean !== DEFAULT_HUB_API_URL) localStorage.setItem(HUB_KEY, clean);
      else localStorage.removeItem(HUB_KEY);
    } catch (e) {}
    return true;
  };

  // 5. DỌN DẸP: link cũ bị lưu sai định dạng hoặc trùng mặc định -> xóa để luôn dùng link chuẩn
  try {
    const existing = localStorage.getItem('kv_api_url');
    if (existing !== null && (!isValidApiUrl(existing) || existing.trim() === DEFAULT_API_URL || LEGACY_API_URLS.indexOf(existing.trim()) !== -1)) {
      localStorage.removeItem('kv_api_url');
    }
  } catch (e) {}

  // 6. TỰ ĐỘNG ĐÍNH KÈM TOKEN cho mọi request tới Web App Apps Script
  //    - GET: thêm ?token=...
  //    - POST (body JSON dạng chuỗi): thêm trường "token"
  // Chỉ request tới ĐÚNG backend Trainer OS mới được gắn token (không gửi token sang Apps Script khác như kho E-Learning)
  function isApiRequest(url) {
    if (typeof url !== 'string') return false;
    const api = window.getGlobalApiUrl();
    return url === api || url.indexOf(api + '?') === 0;
  }

  // 7. TRẠNG THÁI KẾT NỐI CHUNG (Sprint 2) - mọi trang/sidebar/header cùng đọc 1 nguồn
  //    'ok' | 'unauthorized' | 'busy' | 'error' | 'offline' | 'unknown'
  const STATUS_KEY = 'kv_api_last_status';
  const STATUS_TEXT = {
    ok: 'Cloud API Active',
    unauthorized: 'Thiếu / sai API Token',
    busy: 'Cloud đang bận',
    error: 'API Error',
    offline: 'Mất kết nối Cloud',
    unknown: 'Chưa kiểm tra Cloud'
  };
  function readStatus() {
    try { return JSON.parse(sessionStorage.getItem(STATUS_KEY)) || { state: 'unknown', message: '' }; } catch (e) { return { state: 'unknown', message: '' }; }
  }
  window.getApiStatus = function () {
    const s = readStatus();
    return { state: s.state, message: s.message || '', label: STATUS_TEXT[s.state] || STATUS_TEXT.unknown, at: s.at || 0 };
  };
  window.setApiStatus = function (state, message) {
    const s = { state: STATUS_TEXT[state] ? state : 'error', message: message || '', at: Date.now() };
    try { sessionStorage.setItem(STATUS_KEY, JSON.stringify(s)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('kv_api_status', { detail: window.getApiStatus() }));
  };
  function statusFromBody(body) {
    if (!body || typeof body !== 'object') return ['error', 'Phản hồi không hợp lệ'];
    if (body.status === 'error') {
      if (body.code === 'UNAUTHORIZED') return ['unauthorized', body.message];
      if (body.code === 'BUSY') return ['busy', body.message];
      return ['ok', body.message]; // Lỗi nghiệp vụ (VD thiếu mã khóa) - kết nối vẫn tốt
    }
    return ['ok', ''];
  }

  const API_TIMEOUT_MS = Number(window.KV_API_TIMEOUT_MS) > 0 ? Number(window.KV_API_TIMEOUT_MS) : 30000; // Đặt KV_API_TIMEOUT_MS chỉ khi kiểm thử

  if (typeof window.fetch === 'function') {
    const nativeFetch = window.fetch;
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url);
      const isApi = isApiRequest(url);
      let timer = null;
      try {
        // Timeout 30 giây cho request tới Apps Script (trước đây treo thì nút xoay mãi, không báo lỗi)
        if (isApi && typeof AbortController === 'function' && !(init && init.signal)) {
          const ctrl = new AbortController();
          timer = setTimeout(function () { ctrl.abort(); }, API_TIMEOUT_MS);
          init = Object.assign({}, init || {}, { signal: ctrl.signal });
        }
        const token = window.getApiToken();
        if (token && isApi && typeof input === 'string') {
          const method = ((init && init.method) || 'GET').toUpperCase();
          if (method === 'GET') {
            const sep = input.indexOf('?') === -1 ? '?' : '&';
            input = input + sep + 'token=' + encodeURIComponent(token);
          } else if (init && typeof init.body === 'string') {
            const parsed = JSON.parse(init.body);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              parsed.token = token;
              init = Object.assign({}, init, { body: JSON.stringify(parsed) });
            }
          }
        }
      } catch (e) {}
      const p = nativeFetch.call(this, input, init);
      if (!isApi) return p;
      return p.then(function (res) {
        if (timer) clearTimeout(timer);
        // Đọc bản sao phản hồi để cập nhật trạng thái, không ảnh hưởng code của trang
        res.clone().json()
          .then(function (body) { const s = statusFromBody(body); window.setApiStatus(s[0], s[1]); })
          .catch(function () { window.setApiStatus('error', 'Cloud trả về dữ liệu không phải JSON (có thể chưa deploy đúng quyền truy cập)'); });
        return res;
      }, function (err) {
        if (timer) clearTimeout(timer);
        const aborted = err && err.name === 'AbortError';
        window.setApiStatus('offline', aborted ? 'Cloud không phản hồi sau ' + Math.round(API_TIMEOUT_MS / 1000) + ' giây' : 'Không kết nối được Cloud (mạng hoặc CORS)');
        if (aborted) {
          const e2 = new Error('Cloud không phản hồi sau ' + Math.round(API_TIMEOUT_MS / 1000) + ' giây. Vui lòng thử lại.');
          e2.name = 'TimeoutError';
          throw e2;
        }
        throw err;
      });
    };
  }

  // Kiểm tra kết quả trả về từ Apps Script: ném lỗi kèm thông báo tiếng Việt nếu không thành công.
  // Dùng: fetch(url, ...).then(r => r.json()).then(window.ensureApiSuccess).then(...)
  window.ensureApiSuccess = function (data) {
    if (!data || data.status !== 'success') {
      const msg = (data && data.message) ? data.message : 'Cloud không xác nhận lưu thành công';
      const err = new Error(msg);
      err.code = data && data.code;
      throw err;
    }
    return data;
  };

  window.SYSTEM_DEFAULT_API_URL = DEFAULT_API_URL;
})(typeof window !== 'undefined' ? window : this);

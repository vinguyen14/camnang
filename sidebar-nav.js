/**
 * TRAINER OS v6.4 ENTERPRISE - DUAL-ENGINE UNIVERSAL SIDEBAR
 * - Tích hợp Menu Accordion xổ mượt mà cho "Chuyên ngành" (FNB, Salon, Hotel)
 * - Tách bạch: "Sản phẩm KV1" (kv1.html) & "Tất cả khóa học" (index.html?tab=khoa-hoc)
 * - Miễn nhiễm hoàn toàn với lỗi ghi đè body.className (system-workflow.html)
 * - Tự động dời lề chuẩn xác bằng CSS Variables trên :root và <html>
 * - Dual-Logo: Logo chữ KiotViet khi mở rộng, Icon Bông hoa khi thu gọn
 * - Giữ nguyên vẹn 100% menu module con của settings, industry, thuehkd
 */

(function () {
  'use strict';

  const BONGHOA_LOGO_URL = 'assets/logo-bong-hoa.png';

  function getCurrentFile() {
    const raw = window.location.pathname.split('/').pop() || 'index.html';
    return raw.split('?')[0].split('#')[0] || 'index.html';
  }

  function initAuroraRoot() {
    const file = getCurrentFile();
    const isCustomDarkPage = (file === 'coderunner.html' || file === 'system-workflow.html');
    let saved = 'light';
    try {
      const raw = localStorage.getItem('kv_aurora_theme_mode');
      if (raw === 'dark' || raw === 'light') saved = raw;
    } catch (e) {}

    document.documentElement.classList.add('aurora-sidebar');
    // Code Studio có CSS riêng nhưng menu trái theo Sáng/Tối chung; chỉ Sơ đồ hệ thống (trang ẩn) luôn tối.
    if (file === 'system-workflow.html') {
      document.documentElement.classList.add('aurora-sidebar-force-dark');
      saved = 'dark'; // trang này luôn tối, không theo lựa chọn Sáng/Tối chung (không ghi đè lựa chọn đã lưu)
    } else if (file !== 'coderunner.html') {
      document.documentElement.classList.add('aurora-ui');
    }
    if (!document.documentElement.getAttribute('data-aurora') || isCustomDarkPage) {
      document.documentElement.setAttribute('data-aurora', saved);
    } else if (saved === 'dark' || saved === 'light') {
      document.documentElement.setAttribute('data-aurora', saved);
    }
  }

  initAuroraRoot();

  function injectFavicon() {
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'shortcut icon';
      document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = BONGHOA_LOGO_URL;
  }

  // BỘ ICON NÉT MẢNH MỘT MÀU (24/12/2026) — màu lấy theo chữ xung quanh (currentColor), không dùng CDN
  const AURORA_ICONS = {
    dashboard: '<rect x="3.5" y="3.5" width="7" height="9" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.5"/>',
    cube: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M4.3 7.7 12 12l7.7-4.3M12 12v8.8"/>',
    tax: '<path d="M5.5 3.5h13v17l-2.6-1.7-2 1.7-1.9-1.7-1.9 1.7-2-1.7-2.6 1.7v-17Z"/><path d="M9 8.5h6M9 12.5h6"/>',
    monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>',
    books: '<path d="M12 6.5C10.2 5 7.6 4.5 3.5 4.5v13.5c4.1 0 6.7.5 8.5 2 1.8-1.5 4.4-2 8.5-2V4.5c-4.1 0-6.7.5-8.5 2Z"/><path d="M12 6.5V20"/>',
    bento: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7.5 9.5 3 2.5-3 2.5M13 15h3.5"/>',
    radar: '<path d="M19.1 4.9A10 10 0 1 1 12 2v10"/><path d="M15.9 8.1A5.5 5.5 0 1 1 12 6.5"/><circle cx="12" cy="12" r="1.2"/>',
    mindmap: '<rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="3" y="16" width="6" height="5" rx="1.2"/><rect x="15" y="16" width="6" height="5" rx="1.2"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>',
    vault: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7Z"/>',
    bolt: '<path d="M13 2.8 4.8 13.2h6.4L10.6 21l8.6-11h-6.6L13 2.8Z"/>',
    database: '<ellipse cx="12" cy="5.8" rx="7.5" ry="2.8"/><path d="M4.5 5.8v12.4c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V5.8"/><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    gear: '<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.3"/><circle cx="8.8" cy="17" r="2.3"/>',
    chat: '<path d="M20.5 11.5a7.5 7.5 0 0 1-7.5 7.5H4.5l1.4-2.9A7.5 7.5 0 1 1 20.5 11.5Z"/>',
    classboard: '<path d="M3 4h18M4.5 4v11.5h15V4M12 15.5v2.5M8.5 21l3.5-3 3.5 3"/><path d="m8.5 11 2.5-2.5 2 2L16 7.5"/>',
    checklist: '<path d="m3.5 6.5 1.5 1.5 2.5-3M3.5 16.5 5 18l2.5-3M11 6.5h9.5M11 12h9.5M11 17.5h9.5"/>',
    medal: '<circle cx="12" cy="9" r="5.5"/><path d="m8.7 13.5-1.2 7L12 18l4.5 2.5-1.2-7"/>',
    rocket: '<path d="M21 3 10 14M21 3l-6.8 18-4.2-7L3 9.8 21 3Z"/>',
    envelope: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    bell: '<path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5Z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2.1.8 3.5 2.7 3.5 5.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8S10.8 3.5 8.3 3.5a2.25 2.25 0 0 0 0 4.5H12ZM12 8s1.2-4.5 3.7-4.5a2.25 2.25 0 0 1 0 4.5H12Z"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.6.4l2.7-2.7a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5"/><path d="M14 10.5a4.5 4.5 0 0 0-6.6-.4l-2.7 2.7a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/>',
    alert: '<path d="M12 3.5 21.5 20h-19L12 3.5Z"/><path d="M12 10v4.5M12 17.2v.1"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
    chart: '<path d="M4 4v16h16"/><path d="M8.5 16v-4M13 16V8M17.5 16v-6"/>',
    fnb: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-1.5-3-5s1.5-6 3-6v11Z"/>',
    salon: '<circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.2 20.5 18M8.3 15.8 20.5 6"/>',
    hotel: '<path d="M3 5v15M3 16.5h18V20M21 16.5V13a3 3 0 0 0-3-3h-7v6.5"/><circle cx="7" cy="11.8" r="1.9"/>',
    robot: '<rect x="4" y="8" width="16" height="11.5" rx="3"/><path d="M12 8V4.5M9 13v1.5M15 13v1.5M2 13v2.5M22 13v2.5"/><circle cx="12" cy="3.7" r=".9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
    moon: '<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2Z"/>',
    sheet: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9.5h17M3.5 14.8h17M9.5 9.5V20"/>'
  };

  function picon(key, size, extraClass) {
    const svg = AURORA_ICONS[key] || AURORA_ICONS.bento;
    const px = size || 19;
    const cls = extraClass ? `aurora-picon ${extraClass}` : 'aurora-picon';
    return `<span class="${cls}" style="width:${px}px;height:${px}px;" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></span>`;
  }

  // CẤU TRÚC MENU 100% CHUẨN XÁC VỚI SUBMENU ACCORDION CHO CHUYÊN NGÀNH
  const SIDEBAR_STRUCTURE = [
    {
      group: 'Tổng quan',
      items: [
        {
          id: 'index',
          file: 'index.html',
          label: 'Bảng điều khiển',
          icon: picon('dashboard', 20, 'sb-nav-svg')
        }
      ]
    },
    {
      group: 'Quản trị khóa học',
      items: [
        {
          id: 'spcb',
          file: 'spcb.html',
          label: 'Cơ bản (TS-DS)',
          icon: picon('cube', 20, 'sb-nav-svg')
        },
        {
          id: 'thuehkd',
          file: 'thuehkd.html',
          label: 'Chuyên đề Thuế',
          icon: picon('tax', 20, 'sb-nav-svg')
        },
        {
          id: 'kv1',
          file: 'kv1.html',
          label: 'Sản phẩm KV1',
          icon: picon('monitor', 20, 'sb-nav-svg')
        },
        {
          id: 'industry',
          label: 'Chuyên ngành',
          isAccordion: true,
          icon: picon('books', 20, 'sb-nav-svg'),
          subItems: [
            { label: 'KiotViet FNB', file: 'industry.html?type=FNB', type: 'FNB', iconKey: 'fnb', color: 'hover:text-orange-500' },
            { label: 'KV Salon', file: 'industry.html?type=SALON', type: 'SALON', iconKey: 'salon', color: 'hover:text-pink-500' },
            { label: 'KV Hotel', file: 'industry.html?type=HOTEL', type: 'HOTEL', iconKey: 'hotel', color: 'hover:text-emerald-500' }
          ]
        },
        {
          id: 'all-courses',
          file: 'index.html?tab=khoa-hoc',
          label: 'Tất cả khóa học',
          icon: picon('bento', 20, 'sb-nav-svg')
        }
      ]
    },
    {
      group: 'Công cụ & tài nguyên',
      items: [
        {
          id: 'coderunner',
          file: 'coderunner.html',
          label: 'HTML Code Studio',
          icon: picon('terminal', 20, 'sb-nav-svg')
        },
        {
          id: 'import-studio',
          file: 'import-studio.html',
          label: 'Import Studio',
          icon: picon('sheet', 20, 'sb-nav-svg')
        },
        {
          id: 'radar',
          file: 'radar.html',
          label: 'Radar Sản Phẩm Mới',
          icon: picon('radar', 20, 'sb-nav-svg')
        },
        {
          id: 'knowledge',
          file: 'knowledge.html',
          label: 'Sơ đồ Vận hành',
          icon: picon('mindmap', 20, 'sb-nav-svg')
        },
        {
          id: 'vault',
          file: 'vault.html',
          label: 'Kho Lưu Trữ Vault',
          icon: picon('vault', 20, 'sb-nav-svg')
        },
        {
          id: 'tools',
          file: 'tools.html',
          label: 'Runner Tools',
          icon: picon('bolt', 20, 'sb-nav-svg')
        }
      ]
    },
    {
      group: 'Dữ liệu & hệ thống',
      items: [
        {
          id: 'knowledge-hub',
          file: 'knowledge-hub.html',
          label: 'Master Data Hub',
          icon: picon('database', 20, 'sb-nav-svg')
        },
        {
          id: 'settings',
          file: 'settings.html',
          label: 'Cài đặt Hệ thống',
          icon: picon('gear', 20, 'sb-nav-svg')
        }
      ]
    }
  ];

  function injectStyles() {
    // CSS nằm ở sidebar-nav.css (nạp sẵn trong <head> từng trang). Trang nào chưa có link thì chèn bù.
    if (document.getElementById('sidebar-fast-styles') || document.querySelector('link[href*="sidebar-nav.css"]')) return;
    const link = document.createElement('link');
    link.id = 'sidebar-fast-styles';
    link.rel = 'stylesheet';
    link.href = 'sidebar-nav.css';
    const mono = document.querySelector('link[href*="theme-mono.css"]');
    if (mono) document.head.insertBefore(link, mono); else document.head.appendChild(link);
  }

  function getCurrentUrl() {
    const file = getCurrentFile();
    const search = window.location.search || '';
    return file + search;
  }

  function isSidebarExpanded() {
    return localStorage.getItem('kv_sidebar_expanded') !== 'false';
  }

  function syncContentOffset(expanded) {
    document.documentElement.classList.toggle('sb-collapsed', !expanded);

    const toggleIcon = document.getElementById('icon-toggle');
    if (toggleIcon) {
      toggleIcon.classList.toggle('rotate-180', !expanded);
    }

    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 240);
  }

  window.toggleSidebar = function () {
    const willExpand = document.documentElement.classList.contains('sb-collapsed');
    syncContentOffset(willExpand);
    localStorage.setItem('kv_sidebar_expanded', String(willExpand));
  };

  // HÀM XỔ / ĐÓNG MENU CON CHUYÊN NGÀNH
  window.toggleSidebarAccordion = function (menuId, iconId) {
    const menu = document.getElementById(menuId);
    const icon = document.getElementById(iconId);
    if (!menu || !icon) return;

    if (menu.style.maxHeight && menu.style.maxHeight !== '0px') {
      menu.style.maxHeight = '0px';
      icon.style.transform = 'rotate(0deg)';
    } else {
      menu.style.maxHeight = menu.scrollHeight + 'px';
      icon.style.transform = 'rotate(90deg)';
    }
  };

  function buildSidebarDOM() {
    injectStyles();

    const expanded = isSidebarExpanded();
    document.documentElement.classList.toggle('sb-collapsed', !expanded);

    let sidebarEl = document.getElementById('sidebar');
    let isStandalonePage = false;
    const isFlexShell = !!document.querySelector('.flex.h-screen, .flex.h-full');

    if (!sidebarEl) {
      sidebarEl = document.createElement('aside');
      sidebarEl.id = 'sidebar';
      document.body.prepend(sidebarEl);
      isStandalonePage = true;
    } else {
      if (!isFlexShell) isStandalonePage = true;
    }

    if (isStandalonePage) {
      document.documentElement.classList.add('has-standalone-sidebar');
      sidebarEl.className = `fixed left-0 top-0 h-screen bg-white border-r border-slate-200 z-[9999] flex flex-col justify-between select-none`;
    } else {
      sidebarEl.className = `relative h-screen bg-white border-r border-slate-200 z-40 flex flex-col justify-between shrink-0 select-none`;
    }

    const currentFile = getCurrentFile();
    const currentUrl = getCurrentUrl();

    let profName = "L&D KiotViet";
    let profTitle = "Administrator";
    try {
      const prof = JSON.parse(localStorage.getItem('kv_trainer_profile'));
      if (prof) {
        profName = prof.name || profName;
        profTitle = prof.title || profTitle;
      }
    } catch (e) {}

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }
    const safeProfName = esc(profName);
    const safeProfTitle = esc(profTitle);

    let html = `
      <div class="sb-surface flex flex-col w-full bg-white shrink-0">
        <div id="sb-header-row" class="sb-surface flex items-center justify-between h-14 w-full px-3 bg-white">
          <div id="btn-secret-logo" class="sb-surface cursor-pointer flex items-center overflow-hidden flex-1 bg-white select-none" title="Nhấp đúp: Mở System Architecture Workflow">
            <img id="sb-logo-icon" src="${BONGHOA_LOGO_URL}" alt="KiotViet" class="h-7 w-7 object-contain" />
            <span id="sb-logo-full">KiotViet</span>
          </div>

          <button id="btn-sidebar-toggle" class="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors flex-shrink-0" title="Đóng / Mở menu">
            <svg id="icon-toggle" class="w-4 h-4 transition-transform duration-200 ${expanded ? '' : 'rotate-180'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="sb-divider-line w-full h-[1px] bg-slate-200"></div>
    `;

    html += `<div id="sb-scroll-container" class="sb-surface flex-1 w-full overflow-x-hidden sb-scroll px-2 space-y-2 py-3 bg-white">`;

    SIDEBAR_STRUCTURE.forEach((sec) => {
      html += `<div class="space-y-0.5">`;
      html += `<div class="sb-group-title px-2.5 pt-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">${sec.group}</div>`;
      html += `<div class="sb-divider w-6 h-[1px] bg-slate-200 mx-auto my-2 hidden"></div>`;

      sec.items.forEach((item) => {
        if (item.isAccordion) {
          // XỬ LÝ ACCORDION "CHUYÊN NGÀNH"
          const isCurrentActive = (currentFile === 'industry.html');
          html += `
            <div class="flex flex-col">
              <div onclick="window.toggleSidebarAccordion('sub-cn', 'icon-cn-arrow')" class="sidebar-item sb-accordion-trigger relative group flex items-center justify-between h-8 w-full px-2 rounded-lg cursor-pointer transition-colors duration-150 ${isCurrentActive ? 'sb-accordion-active bg-blue-50 text-blue-600 font-bold' : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50 font-medium'}">
                <div class="flex items-center min-w-0">
                  ${item.icon}
                  <span class="sb-text ml-2.5 text-xs tracking-tight truncate">${item.label}</span>
                </div>
                <svg id="icon-cn-arrow" class="sb-arrow w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isCurrentActive ? 'rotate-90' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                </svg>
                
                <div class="sb-tooltip absolute left-16 ml-2 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-md shadow-2xl whitespace-nowrap opacity-0 pointer-events-none transition-all duration-150 z-[100000] border border-slate-700">
                  ${item.label}
                </div>
              </div>

              <!-- SUBMENU XỔ RA KHI CLICK -->
              <div id="sub-cn" class="sb-submenu overflow-hidden transition-all duration-300 ease-in-out pl-8 flex flex-col gap-1 pr-2" style="max-height: ${isCurrentActive ? '120px' : '0px'};">
                ${item.subItems.map(sub => `
                  <a href="${sub.file}" class="py-1.5 px-2 text-[12px] font-semibold text-slate-500 ${sub.color} hover:bg-slate-50 rounded-md transition-colors flex items-center gap-2">
                    ${picon(sub.iconKey || 'bento', 15, 'sb-sub-svg')}
                    <span>${sub.label}</span>
                  </a>
                `).join('')}
              </div>
            </div>
          `;
        } else {
          let isActive = false;
          if (item.file.includes('?')) {
            isActive = (currentUrl === item.file);
          } else {
            isActive = (currentFile === item.file && !window.location.search.includes('tab=khoa-hoc'));
          }

          const itemClass = isActive
            ? 'bg-blue-50 text-blue-600 font-bold active-menu-item shadow-2xs'
            : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50 font-medium';

          const radarDot = item.id === 'radar'
            ? `<span id="sidebar-alert-dot" class="w-2 h-2 rounded-full bg-rose-500 hidden ml-auto animate-pulse shrink-0"></span>`
            : '';

          html += `
            <a href="${item.file}" class="sidebar-item relative group flex items-center h-8 w-full px-2 rounded-lg transition-colors duration-150 ${itemClass}">
              ${item.icon}
              <span class="sb-text ml-2.5 text-xs tracking-tight truncate flex-1">${item.label}</span>
              ${radarDot}

              <div class="sb-tooltip absolute left-16 ml-2 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-md shadow-2xl whitespace-nowrap opacity-0 pointer-events-none transition-all duration-150 z-[100000] border border-slate-700">
                ${item.label}
                ${isActive ? `<span class="block text-[10px] text-blue-400 font-normal">Đang mở</span>` : ''}
              </div>
            </a>
          `;
        }
      });
      html += `</div>`;
    });

    html += `</div>`;

    // Nút Sáng/Tối hiện ở mọi trang có menu chung (kể cả Code Studio), trừ trang luôn tối.
    const showAuroraThemeToggle = !document.documentElement.classList.contains('aurora-sidebar-force-dark');

    html += `
      <div class="sb-surface sb-footer-box w-full px-2.5 py-2.5 flex flex-col gap-1 border-t border-slate-200 bg-white shrink-0">
        ${showAuroraThemeToggle ? `
        <button id="btn-sb-aurora-theme" type="button" onclick="window.toggleAuroraTheme && window.toggleAuroraTheme()" class="sb-footer-item relative cursor-pointer group flex items-center justify-between h-8 px-2 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors w-full text-left" title="Chuyển Giao diện Sáng / Tối (Aurora)">
          <span class="flex items-center min-w-0">
            <span id="sb-theme-icon" class="w-4 h-4 flex items-center justify-center flex-shrink-0"></span>
            <span id="sb-theme-label" class="sb-text ml-2.5 text-[11px] font-semibold truncate">Giao diện Sáng</span>
          </span>
          <span id="sb-theme-pill" class="sb-text text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/70 shrink-0">Light</span>
          <div class="sb-tooltip absolute left-16 ml-2 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-md shadow-2xl whitespace-nowrap opacity-0 pointer-events-none transition-all duration-150 z-[100000] border border-slate-700">
            Chuyển Sáng / Tối
          </div>
        </button>
        ` : ''}
        <div id="btn-secret-api" class="sb-footer-item cursor-pointer group flex items-center h-7 px-2 rounded-lg hover:bg-slate-50 transition-colors" title="Nhấp đúp: Mở System Architecture Workflow">
          <span class="flex h-2 w-2 relative flex-shrink-0">
            <span id="sb-api-ping" class="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-300 opacity-75"></span>
            <span id="sb-api-dot" class="relative inline-flex rounded-full h-2 w-2 bg-slate-400"></span>
          </span>
          <span id="sb-api-status" class="sb-text ml-2 text-[11px] font-semibold text-slate-500 truncate">Đang kiểm tra Cloud...</span>
        </div>

        <div id="btn-secret-avatar" class="sb-footer-item cursor-pointer group flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-50 transition-colors" title="Nhấp đúp: Mở System Architecture Workflow">
          <div class="w-8 h-8 rounded-full ring-2 ring-blue-500/20 bg-blue-50/50 p-0.5 overflow-hidden flex-shrink-0 shadow-sm flex items-center justify-center">
            <img src="${BONGHOA_LOGO_URL}" alt="Bông Hoa Logo" class="w-full h-full object-contain" />
          </div>
          <div class="sb-text flex flex-col overflow-hidden text-left">
            <span class="text-xs font-bold text-slate-800 truncate" id="sb-profile-name">${safeProfName}</span>
            <span class="text-[10px] text-slate-400 font-medium truncate" id="sb-profile-title">${safeProfTitle}</span>
          </div>

          <div class="sb-tooltip absolute left-16 ml-2 px-3 py-2 bg-slate-900 text-white text-xs rounded-md shadow-2xl whitespace-nowrap opacity-0 pointer-events-none transition-opacity z-[100000] border border-slate-700">
            <div class="font-bold text-slate-100" id="sb-tooltip-name">${safeProfName}</div>
            <div class="text-[10px] text-blue-400" id="sb-tooltip-title">${safeProfTitle}</div>
            <div class="mt-1 text-[9px] text-slate-400 border-t border-slate-700 pt-1">Nhấp đúp: Mở System Workflow</div>
          </div>
        </div>
      </div>
    `;

    sidebarEl.innerHTML = html;

    // Tự động kiểm tra cảnh báo Radar trên toàn hệ thống
    try {
      const radarRaw = localStorage.getItem('kv_product_radar');
      if (radarRaw) {
        const radarList = JSON.parse(radarRaw);
        if (Array.isArray(radarList)) {
          // Mục nhập tay: cùng công thức isUrgent của radar.html.
          // Mục lấy từ Cổng học tập (source 'portal'): chỉ báo khi là tính năng MỚI trong 14 ngày mà bạn chưa học
          // (nếu tính cả mục "Cập nhật" thì chấm đỏ sẽ sáng mãi vì có hàng trăm mục).
          const recentCut = Date.now() - 14 * 864e5;
          const isRecent = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); return !!m && new Date(+m[1], +m[2] - 1, +m[3]).getTime() >= recentCut; };
          const hasUrgent = radarList.some(f => {
            if (!f) return false;
            if (f.source === 'portal') return f.type === 'NEW' && !f.cleared && isRecent(f.updateDate);
            return f.status === 'Đã Launching' && (!f.cleared || f.videoStatus === 'Cần quay lại gấp');
          });
          const dotEl = document.getElementById('sidebar-alert-dot');
          if (dotEl) dotEl.classList.toggle('hidden', !hasUrgent);
        }
      }
    } catch (e) {}

    const toggleBtn = document.getElementById('btn-sidebar-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.toggleSidebar();
      });
    }

    const activeEl = sidebarEl.querySelector('.active-menu-item');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }

    syncContentOffset(expanded);
    syncSidebarThemeUI();
    injectHeaderPageBadge();
    upgradeWorkspaceIcons();
    observeAuroraIcons();
    alignAuroraSteppers();
    requestAnimationFrame(alignAuroraSteppers);

    const openWorkflow = (e) => {
      e.preventDefault();
      window.location.href = 'system-workflow.html';
    };

    ['btn-secret-logo', 'btn-secret-avatar', 'btn-secret-api'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('dblclick', openWorkflow);
    });
    if (typeof window.refreshSidebarApiStatus === 'function') window.refreshSidebarApiStatus();
  }

  // Sprint 2: Trạng thái Cloud thật (trước đây luôn ghi cứng "Cloud API Active" kể cả khi lỗi)
  const API_STATUS_COLORS = {
    ok: 'bg-emerald-500', unauthorized: 'bg-amber-500', busy: 'bg-amber-500',
    error: 'bg-rose-500', offline: 'bg-rose-500', unknown: 'bg-slate-400'
  };
  window.refreshSidebarApiStatus = function () {
    const textEl = document.getElementById('sb-api-status');
    if (!textEl || typeof window.getApiStatus !== 'function') return;
    const s = window.getApiStatus();
    textEl.textContent = s.state === 'unknown' ? 'Đang kiểm tra Cloud...' : s.label;
    const box = document.getElementById('btn-secret-api');
    if (box) box.title = (s.message ? s.message + ' — ' : '') + 'Nhấp đúp: Mở System Architecture Workflow';
    const color = API_STATUS_COLORS[s.state] || API_STATUS_COLORS.unknown;
    ['sb-api-dot', 'sb-api-ping'].forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      Object.keys(API_STATUS_COLORS).forEach(function (k) { el.classList.remove(API_STATUS_COLORS[k]); });
      el.classList.remove('bg-slate-300', 'bg-emerald-400');
      el.classList.add(color);
      if (id === 'sb-api-ping') el.style.display = (s.state === 'ok') ? '' : 'none';
    });
  };
  window.addEventListener('kv_api_status', function () { window.refreshSidebarApiStatus(); });
  const PAGE_BADGE_MAP = {
    'spcb.html': 'cube',
    'thuehkd.html': 'tax',
    'kv1.html': 'monitor',
    'radar.html': 'radar',
    'vault.html': 'vault',
    'tools.html': 'bolt',
    'import-studio.html': 'sheet',
    'settings.html': 'gear',
    'knowledge.html': 'mindmap',
    'knowledge-hub.html': 'database'
  };

  function resolvePageBadgeKey() {
    const file = getCurrentFile();
    if (file === 'industry.html') {
      const q = (window.location.search || '').toUpperCase();
      if (q.includes('FNB')) return 'fnb';
      if (q.includes('SALON')) return 'salon';
      if (q.includes('HOTEL')) return 'hotel';
      return 'books';
    }
    return PAGE_BADGE_MAP[file] || '';
  }

  function injectHeaderPageBadge() {
    if (!document.documentElement.classList.contains('aurora-ui')) return;
    if (document.querySelector('[data-aurora-badge="1"]')) return;
    const file = getCurrentFile();
    if (file === 'index.html' || file === 'knowledge-hub.html') return;
    const key = resolvePageBadgeKey();
    if (!key) return;

    const badge = document.createElement('span');
    badge.className = 'aurora-page-badge';
    badge.setAttribute('data-aurora-badge', '1');
    badge.innerHTML = picon(key, 21);

    if (file === 'tools.html') {
      const h2 = document.querySelector('main h2');
      if (h2 && !h2.parentElement.querySelector('[data-aurora-badge="1"]')) {
        h2.classList.add('flex', 'items-center', 'gap-3');
        h2.prepend(badge);
      }
      return;
    }

    const header = document.querySelector('header');
    const h1 = header ? header.querySelector('h1') : null;
    if (!h1) return;

    const innerIcon = h1.querySelector('i');
    if (innerIcon && !innerIcon.id) innerIcon.remove();

    const parent = h1.parentElement;
    if (parent && parent.classList.contains('flex')) {
      parent.insertBefore(badge, h1);
    } else if (parent && parent.parentElement && parent.parentElement.classList.contains('flex')) {
      parent.parentElement.insertBefore(badge, parent);
    } else {
      h1.classList.add('flex', 'items-center', 'gap-3');
      h1.prepend(badge);
    }
  }

  const FA_PLAYFUL_MAP = [
    ['fa-box-open', 'cube'], ['fa-cube', 'cube'], ['fa-box', 'cube'],
    ['fa-file-invoice-dollar', 'tax'], ['fa-receipt', 'tax'],
    ['fa-desktop', 'monitor'], ['fa-tv', 'monitor'],
    ['fa-terminal', 'terminal'], ['fa-laptop-code', 'terminal'],
    ['fa-code', 'code'],
    ['fa-satellite-dish', 'radar'],
    ['fa-project-diagram', 'mindmap'], ['fa-sitemap', 'mindmap'],
    ['fa-folder-open', 'vault'], ['fa-folder-plus', 'vault'], ['fa-folder', 'vault'], ['fa-archive', 'vault'],
    ['fa-bolt', 'bolt'], ['fa-magic', 'bolt'],
    ['fa-database', 'database'], ['fa-server', 'database'],
    ['fa-cogs', 'gear'], ['fa-cog', 'gear'], ['fa-sliders-h', 'gear'],
    ['fa-comments', 'chat'], ['fa-comment-dots', 'chat'],
    ['fa-chalkboard-teacher', 'classboard'], ['fa-chalkboard', 'classboard'],
    ['fa-tasks', 'checklist'], ['fa-list-check', 'checklist'], ['fa-clipboard-list', 'checklist'], ['fa-clipboard-check', 'checklist'], ['fa-check-double', 'checklist'],
    ['fa-medal', 'medal'], ['fa-award', 'medal'], ['fa-trophy', 'medal'], ['fa-graduation-cap', 'medal'],
    ['fa-cloud-upload-alt', 'rocket'], ['fa-rocket', 'rocket'], ['fa-paper-plane', 'rocket'],
    ['fa-envelope', 'envelope'], ['fa-envelope-open-text', 'envelope'],
    ['fa-bell', 'bell'],
    ['fa-users', 'users'], ['fa-user-circle', 'users'], ['fa-user-tie', 'users'],
    ['fa-calendar-alt', 'calendar'], ['fa-calendar-check', 'calendar'], ['fa-calendar', 'calendar'],
    ['fa-gift', 'gift'],
    ['fa-link', 'link'],
    ['fa-exclamation-triangle', 'alert'], ['fa-exclamation-circle', 'alert'],
    ['fa-filter', 'filter'],
    ['fa-chart-bar', 'chart'], ['fa-chart-line', 'chart'], ['fa-chart-pie', 'chart'], ['fa-poll-h', 'chart'],
    ['fa-utensils', 'fnb'], ['fa-coffee', 'fnb'],
    ['fa-spa', 'salon'], ['fa-cut', 'salon'],
    ['fa-hotel', 'hotel'],
    ['fa-book-open', 'books'], ['fa-book', 'books'],
    ['fa-th-large', 'bento'], ['fa-layer-group', 'bento'], ['fa-gauge-high', 'dashboard'],
    ['fa-robot', 'robot'],
    ['fa-file-excel', 'sheet']
  ];

  const PLAYFUL_ICON_SKIP = /fa-(spin|spinner|circle-notch|bars|arrow-left|arrow-right|chevron-|times|xmark|plus|save|copy|circle\b|search|magnifying-glass|pen\b)/;

  function mapFaToPlayfulKey(iEl) {
    const cls = String(iEl.className || '');
    if (!cls || PLAYFUL_ICON_SKIP.test(cls)) return '';
    if (cls.includes('fa-trash') && iEl.closest('.set-menu')) return 'alert';
    for (let idx = 0; idx < FA_PLAYFUL_MAP.length; idx++) {
      if (cls.includes(FA_PLAYFUL_MAP[idx][0])) return FA_PLAYFUL_MAP[idx][1];
    }
    return '';
  }

  function resolveIconSize(iEl) {
    if (iEl.closest('.tool-icon-box, .w-12.h-12')) return 26;
    if (iEl.closest('.w-10.h-10, .aurora-greet-badge')) return 23;
    if (iEl.closest('.w-9.h-9')) return 20;
    if (iEl.closest('main .sidebar-item, main .set-menu, .floating-tool button')) return 19;
    if (iEl.closest('h2, h3, h4')) return 18;
    if (iEl.closest('.tree-node')) return 17;
    return 16;
  }

  const PLAYFUL_ICON_SELECTORS = [
    '.aurora-greet-badge i',
    'main .sidebar-item i',
    'main .set-menu i',
    '.tree-node i',
    '.tool-icon-box i',
    '.saas-card .w-12.h-12 i',
    '.saas-card .w-10.h-10 i',
    '.saas-card .w-9.h-9 i',
    '.saas-card h2 i, .saas-card h3 i, .saas-card h4 i',
    '.saas-card .flex > i, .aurora-toolbar-glass i, main span > i',
    'main h2 i, main h3 i, main h4 i',
    '#btn-finalize i',
    '#toolsGrid i',
    '.btn-outline i, .btn-primary i, .aurora-cta-btn i, header button i',
    '#hub-sidebar a i, #hub-sidebar button i, #section-icon i',
    '.floating-tool button i'
  ].join(', ');

  function upgradeWorkspaceIcons(root) {
    if (!document.documentElement.classList.contains('aurora-ui')) return;
    const scope = root && root.querySelectorAll ? root : document;
    const nodes = scope.querySelectorAll(PLAYFUL_ICON_SELECTORS);
    nodes.forEach((iEl) => {
      if (!iEl || !iEl.parentNode || iEl.id) return;
      if (iEl.closest('#sidebar, table, thead, tbody, .v-table, [data-aurora-badge="1"]')) return;
      const key = mapFaToPlayfulKey(iEl);
      if (!key) return;
      const px = resolveIconSize(iEl);
      const wrap = document.createElement('span');
      wrap.innerHTML = picon(key, px);
      const pNode = wrap.firstElementChild;
      if (pNode) iEl.parentNode.replaceChild(pNode, iEl);
    });
  }

  function observeAuroraIcons() {
    if (!document.documentElement.classList.contains('aurora-ui') || !document.body) return;
    let queued = false;
    const obs = new MutationObserver((mutations) => {
      let hasCandidate = false;
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          const n = added[j];
          if (n.nodeType === 1 && !n.classList.contains('aurora-picon') && !n.hasAttribute('data-aurora-badge')) {
            if (n.tagName === 'I' || (n.querySelector && n.querySelector('i'))) {
              hasCandidate = true;
              break;
            }
          }
        }
        if (hasCandidate) break;
      }
      if (!hasCandidate || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        upgradeWorkspaceIcons();
      });
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function alignAuroraSteppers() {
    const steppers = document.querySelectorAll('.stepper-container');
    steppers.forEach((box) => {
      if (typeof ResizeObserver === 'function' && !box.dataset.stepperObserved) {
        box.dataset.stepperObserved = '1';
        const ro = new ResizeObserver(() => alignAuroraSteppers());
        ro.observe(box);
      }
      const circles = box.querySelectorAll('.step-circle');
      if (circles.length < 2) return;
      const br = box.getBoundingClientRect();
      if (!br.width) return;
      const firstR = circles[0].getBoundingClientRect();
      const lastR = circles[circles.length - 1].getBoundingClientRect();
      const leftPx = (firstR.left - br.left) + firstR.width / 2;
      const rightPx = (br.right - lastR.right) + lastR.width / 2;
      const spanPx = Math.max(0, (lastR.left + lastR.width / 2) - (firstR.left + firstR.width / 2));
      const line = box.querySelector('.stepper-line');
      const fill = box.querySelector('.stepper-line-fill');
      if (line) {
        line.style.left = leftPx + 'px';
        line.style.right = rightPx + 'px';
      }
      if (fill) {
        fill.style.left = leftPx + 'px';
        fill.style.maxWidth = spanPx + 'px';
      }
    });
  }

  window.refreshSidebarProfile = function () {
    try {
      const prof = JSON.parse(localStorage.getItem('kv_trainer_profile'));
      if (!prof) return;
      const nameEl = document.getElementById('sb-profile-name');
      const titleEl = document.getElementById('sb-profile-title');
      const tipNameEl = document.getElementById('sb-tooltip-name');
      const tipTitleEl = document.getElementById('sb-tooltip-title');
      if (nameEl) nameEl.textContent = prof.name || 'L&D KiotViet';
      if (titleEl) titleEl.textContent = prof.title || 'Administrator';
      if (tipNameEl) tipNameEl.textContent = prof.name || 'L&D KiotViet';
      if (tipTitleEl) tipTitleEl.textContent = prof.title || 'Administrator';
    } catch (e) {}
  };

  function syncSidebarThemeUI() {
    var mode = window.getAuroraTheme();
    var isDark = mode === 'dark';
    var iconEl = document.getElementById('sb-theme-icon');
    var labelEl = document.getElementById('sb-theme-label');
    var pillEl = document.getElementById('sb-theme-pill');
    if (iconEl) {
      iconEl.innerHTML = picon(isDark ? 'sun' : 'moon', 18, 'sb-nav-svg');
    }
    if (labelEl) labelEl.textContent = isDark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối';
    if (pillEl) pillEl.textContent = isDark ? 'Dark' : 'Light';
  }

  window.getAuroraTheme = function () {
    try {
      var saved = localStorage.getItem('kv_aurora_theme_mode');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return document.documentElement.getAttribute('data-aurora') === 'dark' ? 'dark' : 'light';
  };

  window.setAuroraTheme = function (mode) {
    var next = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-aurora', next);
    try {
      localStorage.setItem('kv_aurora_theme_mode', next);
    } catch (e) {}
    syncSidebarThemeUI();
    try {
      window.dispatchEvent(new CustomEvent('aurora-theme-changed', { detail: { mode: next } }));
    } catch (e) {}
    return next;
  };

  window.toggleAuroraTheme = function () {
    var current = document.documentElement.getAttribute('data-aurora') || window.getAuroraTheme();
    return window.setAuroraTheme(current === 'dark' ? 'light' : 'dark');
  };

  injectFavicon();

  // Chữ "i" diễn giải từng khối (kv-tips.js) — nạp tự động cho mọi trang có menu trái
  (function loadTips() {
    if (window.__kvTipsLoaded || document.querySelector('script[src*="kv-tips.js"]')) return;
    const s = document.createElement('script');
    s.src = 'kv-tips.js';
    s.defer = true;
    document.head.appendChild(s);
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildSidebarDOM);
  } else {
    buildSidebarDOM();
  }
})();
/* =====================================================================================
 * CHẾ ĐỘ ĐIỆN THOẠI (< 768px) - 27/11/2026
 * Trước đây sidebar luôn chiếm 1 cột (64-240px) làm nội dung bị ép, không xem được trên điện thoại.
 * Trên điện thoại: sidebar ẩn hẳn, trượt ra dạng ngăn kéo khi bấm nút menu (nút ☰ có sẵn trên trang
 * hoặc nút tròn góc dưới trái), bấm ra ngoài / chọn mục thì tự đóng. Máy tính: giữ nguyên như cũ.
 * ===================================================================================== */
(function () {
  'use strict';
  if (window.__kvMobileShell) return;
  window.__kvMobileShell = true;
  const MQ = window.matchMedia('(max-width: 767px)');
  const html = document.documentElement;

  const css = `
  @media (max-width: 767px) {
    #sidebar { position: fixed !important; top: 0; bottom: 0; left: 0; z-index: 90 !important;
      width: 264px !important; min-width: 264px !important; max-width: 86vw;
      transition: transform .25s ease !important; }
    html:not(.kv-nav-open) body #sidebar { transform: translateX(-105%) !important; }
    html.kv-nav-open body #sidebar { transform: none !important; box-shadow: 0 0 40px rgba(0,0,0,.35) !important; }
    html.kv-nav-open::after { content: ''; position: fixed; inset: 0; background: rgba(10,10,25,.42); z-index: 85; }
    html body #kv-mobile-menu { display: flex; }
    body { overflow-x: hidden; }
    /* Trang độc lập (Cài đặt, Công cụ...): bỏ lề trái dành cho sidebar khi sidebar đã là ngăn kéo */
    html.has-standalone-sidebar:not(.kv-no-such) body { margin-left: 0 !important; width: 100% !important;
      max-width: 100% !important; min-width: 0 !important; }
    /* Thanh "Kỳ báo cáo" trên Dashboard: cho xuống dòng thay vì tràn ngang */
    div:has(> * > #reportTimeRange) > * { flex-wrap: wrap; min-width: 0; max-width: 100%; }
    div:has(> #reportTimeRange) > span:first-child { white-space: nowrap; }
    #reportTimeRange { max-width: 100%; }
  }
  #kv-mobile-menu { display: none; position: fixed; left: 14px; bottom: 18px; z-index: 84; width: 46px; height: 46px;
    border-radius: 999px; align-items: center; justify-content: center; border: 0; color: #fff; font-size: 17px;
    background: #14181C; box-shadow: 0 8px 22px -8px rgba(20,24,28,.4); }`;

  function addCss() {
    if (document.getElementById('kv-mobile-css')) return;
    const st = document.createElement('style');
    st.id = 'kv-mobile-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  const isMobile = () => MQ.matches;
  // Mở ngăn kéo: tạm bỏ chế độ thu gọn để hiện đủ chữ; đóng lại thì trả về như cũ (không đổi lựa chọn trên máy tính)
  let restoreCollapsed = false;
  function openNav(open) {
    if (open && !html.classList.contains('kv-nav-open')) {
      restoreCollapsed = html.classList.contains('sb-collapsed');
      html.classList.remove('sb-collapsed');
    } else if (!open && html.classList.contains('kv-nav-open') && restoreCollapsed) {
      html.classList.add('sb-collapsed');
    }
    html.classList.toggle('kv-nav-open', !!open);
  }

  // Nút ☰ có sẵn trên trang (gọi toggleSidebar) -> trên điện thoại mở/đóng ngăn kéo thay vì thu gọn
  function wrapToggle() {
    const orig = window.toggleSidebar;
    if (typeof orig !== 'function' || orig.__kvMobile) return;
    const wrapped = function () {
      if (isMobile()) { openNav(!html.classList.contains('kv-nav-open')); return; }
      return orig.apply(this, arguments);
    };
    wrapped.__kvMobile = true;
    window.toggleSidebar = wrapped;
  }

  function addFloatingButton() {
    if (document.getElementById('kv-mobile-menu') || !document.body) return;
    // Trang đã có nút ☰ ở header thì không cần nút nổi
    const hasHeaderToggle = [...document.querySelectorAll('[onclick*="toggleSidebar"]')].some(el => !el.closest('#sidebar'));
    if (hasHeaderToggle) return;
    const btn = document.createElement('button');
    btn.id = 'kv-mobile-menu';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Mở menu');
    btn.innerHTML = '<i class="fas fa-bars"></i>';
    btn.addEventListener('click', (e) => { e.stopPropagation(); openNav(!html.classList.contains('kv-nav-open')); });
    document.body.appendChild(btn);
  }

  function init() {
    addCss();
    wrapToggle();
    addFloatingButton();
    document.addEventListener('click', (e) => {
      if (!isMobile() || !html.classList.contains('kv-nav-open')) return;
      const sb = document.getElementById('sidebar');
      if (e.target.closest('#kv-mobile-menu') || e.target.closest('[onclick*="toggleSidebar"]')) return;
      if (sb && sb.contains(e.target)) {
        if (e.target.closest('a[href]')) openNav(false); // Chọn trang -> đóng
        return;
      }
      openNav(false); // Bấm ra ngoài -> đóng
    }, true);
    MQ.addEventListener ? MQ.addEventListener('change', () => openNav(false)) : MQ.addListener(() => openNav(false));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', wrapToggle);
})();
/* =====================================================================================
 * CHUÔNG THÔNG BÁO CHUNG (07/12/2026)
 * Trước đây chỉ Bảng điều khiển và Runner Tools có chuông, mỗi trang một kiểu, các trang khác không có.
 * Giờ mọi trang có menu trái đều có cùng một chuông ở góc phải thanh trên, gồm:
 *   - Lịch đào tạo 7 ngày tới (Cài đặt > Lịch động: kv_dynamic_calendar)
 *   - Tính năng mới trên Radar cần học (cùng điều kiện với chấm đỏ của mục Radar trong menu)
 * Chấm đỏ trên chuông = có thông báo chưa đọc; bấm "Đánh dấu đã đọc" để tắt cho tới khi có thông báo mới.
 * ===================================================================================== */
(function () {
  'use strict';
  const READ_KEY = 'kv_noti_read_sig';
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC_MAP[c]);
  }
  function parseDay(str) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(str || ''));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }

  function collect() {
    const items = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const mKey = today.getFullYear() + '-' + (today.getMonth() + 1);
    let cal = {};
    try { cal = JSON.parse(localStorage.getItem('kv_dynamic_calendar')) || {}; } catch (e) { cal = {}; }
    const month = cal[mKey];
    const TYPES = {
      kv1: ['Khóa KV1', 'fa-laptop-code', 'kv1.html'],
      tax: ['Khóa HĐĐT - Thuế', 'fa-file-invoice-dollar', 'thuehkd.html'],
      fnb: ['Khóa FNB', 'fa-utensils', 'industry.html'],
      salon: ['Khóa Salon', 'fa-spa', 'industry.html'],
      hotel: ['Khóa Hotel', 'fa-hotel', 'industry.html']
    };
    const addEvent = (dateStr, title, icon, href) => {
      const d = parseDay(dateStr);
      if (!d) return;
      const diff = Math.round((d - today) / 864e5);
      if (diff < 0 || diff > 7) return;
      items.push({ key: 'cal:' + title + ':' + dateStr, icon, title, sub: diff === 0 ? 'Hôm nay' : 'Còn ' + diff + ' ngày', href, unreadable: true });
    };
    if (month) {
      Object.keys(TYPES).forEach(k => addEvent(month[k], TYPES[k][0], TYPES[k][1], TYPES[k][2]));
      (month.onboards || []).forEach((d, i) => addEvent(d, 'Lớp Onboard Tuần ' + (i + 1), 'fa-user-graduate', 'spcb.html'));
    }

    try {
      const list = JSON.parse(localStorage.getItem('kv_product_radar') || '[]');
      if (Array.isArray(list)) {
        const recentCut = Date.now() - 14 * 864e5;
        const urgent = list.filter(f => {
          if (!f) return false;
          if (f.source === 'portal') { const d = parseDay(f.updateDate); return f.type === 'NEW' && !f.cleared && !!d && d.getTime() >= recentCut; }
          return f.status === 'Đã Launching' && (!f.cleared || f.videoStatus === 'Cần quay lại gấp');
        });
        if (urgent.length) items.push({ key: 'radar:' + urgent.length, icon: 'fa-satellite-dish', title: urgent.length + ' tính năng mới cần học', sub: 'Mở Radar Sản Phẩm Mới', href: 'radar.html', unreadable: true });
      }
    } catch (e) {}

    if (!month) items.push({ key: 'nocal', icon: 'fa-calendar-xmark', title: 'Chưa cài lịch đào tạo tháng này', sub: 'Vào Cài đặt > Lịch động để nhập', href: 'settings.html', unreadable: false });
    return items;
  }

  const sigOf = items => items.filter(i => i.unreadable).map(i => i.key).sort().join('|');

  function refreshDot() {
    const dot = document.getElementById('kvb-dot');
    if (!dot) return;
    const sig = sigOf(collect());
    let read = '';
    try { read = localStorage.getItem(READ_KEY) || ''; } catch (e) {}
    dot.hidden = !sig || sig === read;
  }

  function render(panel) {
    const items = collect();
    const rows = items.map(i => `
      <a class="kvb-item" href="${esc(i.href)}">
        <span class="kvb-ico"><i class="fas ${esc(i.icon)}"></i></span>
        <span class="kvb-txt"><b>${esc(i.title)}</b><small>${esc(i.sub)}</small></span>
      </a>`).join('');
    panel.innerHTML = `
      <div class="kvb-head"><span>Thông báo</span><button type="button" class="kvb-read">Đánh dấu đã đọc</button></div>
      <div class="kvb-list">${rows || '<div class="kvb-empty"><i class="far fa-bell-slash"></i>Không có thông báo mới</div>'}</div>`;
    panel.querySelector('.kvb-read').addEventListener('click', (e) => {
      e.stopPropagation();
      try { localStorage.setItem(READ_KEY, sigOf(items)); } catch (err) {}
      refreshDot();
    });
  }

  function place(btn, panel) {
    const r = btn.getBoundingClientRect();
    const w = Math.min(340, window.innerWidth - 16);
    panel.style.width = w + 'px';
    panel.style.top = (r.bottom + 8) + 'px';
    panel.style.left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) + 'px';
  }

  function mount() {
    if (document.getElementById('kvb-btn')) return;
    const header = Array.from(document.querySelectorAll('header')).find(h => !h.closest('#sidebar'));
    if (!header) return;

    const wrap = document.createElement('div');
    wrap.className = 'kvb-wrap';
    wrap.innerHTML = '<button type="button" id="kvb-btn" class="kvb-btn" aria-label="Thông báo" title="Thông báo"><i class="far fa-bell"></i><span id="kvb-dot" class="kvb-dot" hidden></span></button>';

    // Đặt vào nhóm nút bên phải của thanh trên (trước khối hồ sơ nếu có)
    const last = header.lastElementChild;
    const cs = last ? getComputedStyle(last) : null;
    const isPlainFlexGroup = !!last && last !== header.firstElementChild && last.tagName === 'DIV' &&
      /flex/.test(cs.display) && (cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent');
    if (isPlainFlexGroup) {
      const profile = last.querySelector(':scope > [onclick*="settings.html"]');
      if (profile) last.insertBefore(wrap, profile); else last.appendChild(wrap);
    } else {
      const group = document.createElement('div');
      group.className = 'kvb-group';
      if (last && last !== header.firstElementChild) { header.insertBefore(group, last); group.appendChild(last); }
      else header.appendChild(group);
      group.appendChild(wrap);
    }

    const panel = document.createElement('div');
    panel.id = 'kvb-panel';
    panel.className = 'kvb-panel';
    panel.hidden = true;
    document.body.appendChild(panel);

    const btn = wrap.querySelector('#kvb-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (panel.hidden) { render(panel); place(btn, panel); panel.hidden = false; } else panel.hidden = true;
    });
    document.addEventListener('click', (e) => { if (!panel.hidden && !panel.contains(e.target)) panel.hidden = true; });
    window.addEventListener('resize', () => { if (!panel.hidden) place(btn, panel); });
    window.addEventListener('storage', refreshDot);
    refreshDot();
  }

  window.refreshKvBell = refreshDot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();

/* =====================================================================================
 * CHỮ "i" DIỄN GIẢI (07/12/2026)
 * Gắn biểu tượng (i) cạnh tiêu đề / khối chính của từng trang; rê chuột hoặc chạm vào để xem
 * khối đó là gì, số liệu lấy từ đâu, dùng để làm gì.
 *
 * - File này được sidebar-nav.js tự nạp trên mọi trang có menu trái.
 * - Muốn thêm / sửa lời giải thích: sửa bảng TIPS bên dưới, không cần sửa HTML từng trang.
 *     sel  : loại phần tử cần tìm (CSS selector)
 *     text : chữ mà phần tử đó BẮT ĐẦU bằng (không phân biệt hoa thường)
 *     tip  : lời giải thích hiện ra
 * - Nội dung trang vẽ lại (đổi bước, tải dữ liệu) thì chữ i được gắn lại tự động.
 * ===================================================================================== */
(function () {
  'use strict';
  if (window.__kvTipsLoaded) return;
  window.__kvTipsLoaded = true;

  const H = 'h1,h2,h3,h4';
  const STEP = 'main h2';
  const COMMON_STEP_TIPS = [
    { sel: H, text: 'Luồng Vận Hành', tip: 'Các bước vận hành một khóa theo đúng thứ tự. Bấm từng bước ở cột này để mở phần việc của bước đó.' },
    { sel: H, text: 'Tóm tắt năm', tip: 'Số khóa và học viên của phân hệ này trong năm, tính từ các báo cáo đóng khóa đã nộp.' },
    { sel: STEP, text: 'Nộp Báo', tip: 'Nhập số liệu tổng kết (sĩ số, đạt/trượt, đánh giá) rồi gửi báo cáo đóng khóa lên MasterDB. Số liệu này hiện ở Bảng điều khiển.' }
  ];

  const TIPS = {
    '*': [
      { sel: '#sidebar .sb-group-title', text: 'Tổng quan', tip: 'Bảng điều khiển: số liệu đào tạo, sức khỏe kho học liệu và lối tắt vào các phân hệ.' },
      { sel: '#sidebar .sb-group-title', text: 'Quản trị khóa học', tip: 'Quy trình vận hành từng loại khóa: mời học, nhắc lớp, chấm thi, nộp báo cáo đóng khóa.' },
      { sel: '#sidebar .sb-group-title', text: 'Công cụ', tip: 'Công cụ hỗ trợ việc hằng ngày: soạn HTML, tạo file import, Radar tính năng mới, kho tài liệu…' },
      { sel: '#sidebar .sb-group-title', text: 'Dữ liệu', tip: 'Dữ liệu dùng chung (Master Data Hub) và Cài đặt hệ thống (hồ sơ, lịch, kết nối Google Sheets).' }
    ],
    'index.html': [
      { sel: 'span', text: 'Kỳ Báo Cáo', tip: 'Chọn khoảng thời gian. Mọi số liệu trên trang (học viên, khóa học, chất lượng, biểu đồ) được lọc theo kỳ này.' },
      { sel: 'main p', text: 'Học viên', tip: 'Tổng số học viên của các khóa trong kỳ báo cáo, cộng từ báo cáo đóng khóa (MasterDB).' },
      { sel: 'main p', text: 'Phân hệ', tip: 'Số phân hệ đào tạo (Cơ bản, KV1, Thuế, Chuyên ngành…) có khóa trong kỳ báo cáo.' },
      { sel: 'main p', text: 'Khóa học', tip: 'Số lớp đã mở trong kỳ báo cáo.' },
      { sel: 'main p', text: 'Chất lượng', tip: 'Tỷ lệ học viên thi đạt (Pass) trên tổng số học viên của kỳ báo cáo.' },
      { sel: 'span', text: 'Phân hệ & Công cụ', tip: 'Lối tắt vào quy trình vận hành của từng phân hệ khóa học.' },
      { sel: '#elearning-health-card .er-title', text: 'Sức khỏe kho', tip: 'Độ phủ học liệu trên kho E-Learning: bao nhiêu bài đã có video, quiz. Dữ liệu chỉ đọc từ kho, không sửa được ở đây.' },
      { sel: 'h4', text: 'Mức sẵn sàng theo ngành', tip: 'Phần trăm học liệu của từng ngành đã sẵn sàng (có đủ video / quiz). Thanh càng dài càng đầy đủ.' },
      { sel: 'h4', text: 'Khóa cần bổ sung', tip: 'Các khóa còn thiếu nhiều video nhất, nên ưu tiên quay bổ sung trước.' },
      { sel: H, text: 'Hiệu suất Đạt/Fail', tip: 'So sánh số học viên thi đạt và trượt của từng phân hệ trong kỳ báo cáo.' },
      { sel: H, text: 'Xu Hướng Số Lượng', tip: 'Số học viên theo từng tháng và tỷ lệ Pass trong năm, để thấy tháng nào đông / chất lượng thay đổi ra sao.' },
      { sel: H, text: 'Chi Tiết Báo Cáo', tip: 'Danh sách từng khóa đã nộp báo cáo đóng khóa, đồng bộ từ Google Sheets (MasterDB).' }
    ],
    'spcb.html': COMMON_STEP_TIPS.concat([
      { sel: 'header h1', text: 'Sản phẩm Cơ Bản', tip: 'Vận hành khóa Sản phẩm Cơ bản (Retail) cho tân binh: từ khởi tạo lớp, mời học, vận hành hằng ngày đến chấm thi và đóng khóa.' },
      { sel: STEP, text: 'Khởi tạo Dữ liệu', tip: 'Nhập ngày học, mã khóa, link Meet / Zalo và danh sách lớp một lần. Các bước sau tự điền những thông tin này vào kịch bản mail, tin nhắn.' },
      { sel: H, text: 'Danh sách Lớp', tip: 'Dán bảng Excel danh sách tân binh (giữ cả dòng tiêu đề). Bắt buộc có cột Email công ty.' },
      { sel: STEP, text: 'Mời học', tip: 'Soạn mail mời học và tin chào mừng nhóm Zalo, gửi trước tuần học (Thứ 7 - Chủ nhật).' },
      { sel: STEP, text: 'Vận hành Lớp', tip: 'Kịch bản nhắc lớp và việc cần làm cho từng ngày học (Thứ 2 - Thứ 5).' },
      { sel: STEP, text: 'Thi Final Lần 1', tip: 'Tổ chức bài thi cuối khóa lần 1 (Thứ 6) và chấm điểm.' },
      { sel: 'h4', text: 'AI Final Grader', tip: 'Hỗ trợ chấm bài thi lần 1 bằng AI từ kết quả bài làm bạn dán vào. Nên xem lại kết quả trước khi gửi.' },
      { sel: STEP, text: 'Chấm Thi Lại', tip: 'Chấm cho học viên thi lại lần 2 (Thứ 7) và chốt kết quả cuối cùng.' }
    ]),
    'kv1.html': COMMON_STEP_TIPS.concat([
      { sel: 'header h1', text: 'Sản phẩm KV1', tip: 'Vận hành khóa KV1 Nâng cao: cập nhật danh sách LMS, mời học, nhắc deadline, chấm 2 lần và đóng khóa.' },
      { sel: STEP, text: 'Bước 1', tip: 'Cập nhật danh sách học viên trên LMS trước khi gửi mail mời học.' },
      { sel: STEP, text: 'Bước 2', tip: 'Soạn mail đầu tháng gửi học viên: lịch học, hạn hoàn thành, link khóa.' },
      { sel: STEP, text: 'Bước 3', tip: 'Tạo nhóm Zalo cho lớp và gửi tin hướng dẫn.' },
      { sel: STEP, text: 'Bước 4', tip: 'Nhắc học viên chưa hoàn thành, 1 ngày trước hạn (T-1).' },
      { sel: STEP, text: 'Bước 5', tip: 'Chấm điểm lần 1 có AI hỗ trợ từ kết quả bạn dán vào. Nên xem lại trước khi gửi.' },
      { sel: STEP, text: 'Bước 6', tip: 'Chấm lần 2 (final) cho học viên làm lại và chốt kết quả.' },
      { sel: STEP, text: 'Bước 7', tip: 'Nhập số liệu tổng kết (sĩ số, đạt/trượt, đánh giá) rồi gửi báo cáo đóng khóa lên MasterDB. Số liệu này hiện ở Bảng điều khiển.' }
    ]),
    'industry.html': COMMON_STEP_TIPS.concat([
      { sel: 'header h1', text: 'SP Chuyên ngành', tip: 'Vận hành các khóa chuyên ngành FNB, Salon, Hotel. Chọn ngành trước, các kịch bản và lịch sẽ đổi theo ngành.' },
      { sel: STEP, text: 'Gửi Mail Đầu Tháng', tip: 'Soạn mail mời học đầu tháng cho ngành đang chọn.' },
      { sel: STEP, text: 'Truyền thông Group Zalo', tip: 'Tin nhắn mẫu gửi nhóm Zalo của lớp.' },
      { sel: STEP, text: 'Đôn đốc', tip: 'Nhắc học viên chưa hoàn thành bài học / bài thi.' },
      { sel: STEP, text: 'Mail Kết quả Lần 1', tip: 'Thông báo kết quả thi lần 1 và hướng dẫn thi lại cho người chưa đạt.' },
      { sel: STEP, text: 'Mail Kết quả Final', tip: 'Thông báo kết quả cuối cùng sau lần thi thứ 2.' },
      { sel: STEP, text: 'Links & Tài nguyên', tip: 'Link khóa học, tài liệu và biểu mẫu của từng ngành.' }
    ]),
    'thuehkd.html': COMMON_STEP_TIPS.concat([
      { sel: 'header h1', text: 'Sản phẩm Chuyên đề', tip: 'Vận hành khóa Hóa đơn điện tử - Thuế: mời học, nhóm Zalo, ngày học online, tổng kết, kết quả và đóng khóa.' },
      { sel: STEP, text: 'Gửi Mail Mời', tip: 'Soạn mail mời học viên tham gia buổi học.' },
      { sel: STEP, text: 'Tạo Group Zalo', tip: 'Tạo nhóm Zalo cho lớp và gửi hướng dẫn tham gia.' },
      { sel: STEP, text: 'Trong Ngày Học', tip: 'Việc cần làm trong ngày học online: nhắc vào lớp, điểm danh.' },
      { sel: STEP, text: 'Mail Tổng Kết', tip: 'Gửi tổng kết buổi học kèm kết quả điểm danh.' },
      { sel: STEP, text: 'Hối Thúc', tip: 'Nhắc học viên làm bài và gửi kết quả lần 1.' },
      { sel: STEP, text: 'Mail Kết Quả Final', tip: 'Thông báo kết quả cuối cùng sau lần 2.' },
      { sel: STEP, text: 'Link & Tài nguyên', tip: 'Link khóa học, tài liệu và biểu mẫu của khóa Thuế.' }
    ]),
    'knowledge-hub.html': [
      { sel: 'h1', text: 'Thư viện học liệu', tip: 'Kho học liệu E-Learning: tra cứu bài học, video, quiz theo khóa và ngành. Dữ liệu chỉ đọc từ kho.' },
      { sel: 'p', text: 'Mục lục học liệu', tip: 'Danh sách khóa / chủ đề. Bấm để xem chi tiết; con số là số bài trong mục.' },
      { sel: H, text: 'Bảng Chỉ Huy', tip: 'Tổng quan độ phủ video và quiz của toàn bộ kho học liệu.' },
      { sel: H, text: 'Bộ Lọc Phân Hệ', tip: 'Lọc số liệu bên dưới theo ngành hàng / phân hệ.' },
      { sel: H, text: 'Rada Cảnh Báo', tip: 'Các bài còn thiếu video hoặc quiz, cần quay / bổ sung.' },
      { sel: H, text: 'Ma Trận Tiến Độ', tip: 'Mỗi ô cho biết mức số hóa của một khóa theo từng loại học liệu.' }
    ],
    'knowledge.html': [
      { sel: H, text: 'Sơ đồ Kiến thức', tip: 'Sơ đồ quy trình vận hành sản phẩm theo vai trò người dùng, xem dạng cây hoặc sơ đồ tư duy.' },
      { sel: 'p', text: 'Sơ đồ Vai trò', tip: 'Chọn vai trò để xem các nhánh kiến thức người đó cần nắm. Có thể tải ảnh PNG.' },
      { sel: H, text: 'Tài liệu Gốc', tip: 'Các bài viết gốc dùng để dựng sơ đồ. Bấm một nút trên sơ đồ để mở bài tương ứng.' }
    ],
    'radar.html': [
      { sel: 'header h1', text: 'Trạm Radar', tip: 'Theo dõi tính năng mới của sản phẩm và mức sẵn sàng đào tạo: đã học chưa, đã có video chưa. Tính năng mới chưa học sẽ báo ở chuông và chấm đỏ trên menu.' },
      { sel: 'span', text: 'Ngành:', tip: 'Lọc danh sách theo ngành hàng.' },
      { sel: 'span', text: 'Học:', tip: 'Lọc theo trạng thái học: đã học / chưa học.' },
    ],
    'tools.html': [
      { sel: 'h2', text: 'Runner Tools', tip: 'Bộ công cụ nhỏ hỗ trợ việc hằng ngày của trainer. Bấm một thẻ để mở công cụ.' },
      { sel: 'h4', text: 'Kho Lưu Trữ Vault', tip: 'Mở Kho lưu trữ: link, prompt AI, tài liệu theo thư mục.' },
      { sel: 'h4', text: 'Lọc Data HRM', tip: 'Dán danh sách nhân sự từ HRM, công cụ tự tách nhóm vào làm tháng trước (M-2, M-3) để mời học đúng đợt.' },
      { sel: 'h4', text: 'Lịch & Roadmap', tip: 'Lịch đào tạo theo tháng và lộ trình học của nhân sự mới (Sales, 12 tháng).' },
      { sel: 'h4', text: 'Regex Lọc Email', tip: 'Tách các địa chỉ email bị dính liền trong một đoạn chữ thành danh sách gọn.' },
      { sel: 'h4', text: 'Tra cứu Nội bộ', tip: 'Danh bạ nhân sự nội bộ (vai trò, phòng ban, email). Xóa nhầm có thể khôi phục từ Thùng rác.' },
      { sel: 'h4', text: 'Điểm danh AI', tip: 'Đối chiếu danh sách người tham gia Meet / Zoom với danh sách lớp để điểm danh tự động.' },
      { sel: 'h4', text: 'Quản lý Quà', tip: 'Theo dõi kho quà tặng: nhập, xuất, tồn.' }
    ],
    'vault.html': [
      { sel: 'header h1', text: 'Knowledge Vault', tip: 'Kho lưu link, prompt AI, tài liệu theo thư mục. Lưu trên trình duyệt này; bấm Đẩy / Kéo Cloud để đồng bộ với Google Sheets.' },
      { sel: 'span', text: 'Cây Thư Mục', tip: 'Kéo thả thư mục hoặc tài nguyên để sắp xếp. Chuột phải / nút … để đổi tên, xóa.' }
    ],
    'settings.html': [
      { sel: 'header h1', text: 'Cài đặt Hệ thống', tip: 'Hồ sơ của bạn, lịch đào tạo theo tháng, kết nối Google Sheets (Cloud) và bộ nhớ. Nhớ bấm Lưu Thiết Lập sau khi sửa.' },
      { sel: 'h2', text: 'Cá nhân & Kết nối API', tip: 'Tên hiển thị trên toàn hệ thống và link Web App (Google Apps Script) dùng để đồng bộ dữ liệu.' }
    ],
    'coderunner.html': [
      { sel: 'header h1', text: 'HTML CODE STUDIO', tip: 'Soạn hoặc dán mã HTML (mail, bảng điểm, widget), xem trước ngay trên khung máy tính / tablet / điện thoại và xem lỗi ở console bên dưới.' }
    ],
    'import-studio.html': [
      { sel: 'header h1', text: 'KiotViet Import Studio', tip: 'Soạn file Excel import hàng hóa, nhóm hàng… cho KiotViet từ thư viện dữ liệu mẫu theo ngành, kiểm tra lỗi rồi tải về.' }
    ]
  };

  function currentFile() {
    const raw = window.location.pathname.split('/').pop() || 'index.html';
    return raw.split('?')[0] || 'index.html';
  }
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  // Chữ "của riêng" phần tử (bỏ qua chữ i đã gắn)
  function ownText(el) {
    let t = '';
    el.childNodes.forEach(n => { if (!(n.nodeType === 1 && n.classList.contains('kv-i'))) t += n.textContent; });
    return norm(t);
  }

  // ---- Hộp giải thích dùng chung (gắn vào body để không bị khung cha che mất) ----
  let box = null;
  function getBox() {
    if (box) return box;
    box = document.createElement('div');
    box.id = 'kv-tipbox';
    box.setAttribute('role', 'tooltip');
    box.hidden = true;
    document.body.appendChild(box);
    return box;
  }
  function show(icon) {
    const b = getBox();
    b.textContent = icon.getAttribute('data-tip');
    b.hidden = false;
    const r = icon.getBoundingClientRect();
    const w = b.offsetWidth, h = b.offsetHeight;
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8));
    b.style.top = top + 'px';
    b.style.left = left + 'px';
  }
  function hide() { if (box) box.hidden = true; }

  function makeIcon(tip) {
    const i = document.createElement('span');
    i.className = 'kv-i';
    i.textContent = 'i';
    i.setAttribute('data-tip', tip);
    i.setAttribute('tabindex', '0');
    i.setAttribute('aria-label', tip);
    i.addEventListener('mouseenter', () => show(i));
    i.addEventListener('mouseleave', hide);
    i.addEventListener('focus', () => show(i));
    i.addEventListener('blur', hide);
    // Chạm / bấm: chỉ mở giải thích, không kích hoạt thẻ / nút chứa nó
    i.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (box && !box.hidden && box.textContent === tip) hide(); else show(i); });
    return i;
  }

  function apply() {
    const rules = (TIPS['*'] || []).concat(TIPS[currentFile()] || []);
    rules.forEach(rule => {
      const want = norm(rule.text);
      const hits = Array.from(document.querySelectorAll(rule.sel)).filter(el =>
        !el.closest('#memoPrintArea, #kv-tipbox, .kv-i') && ownText(el).startsWith(want));
      // Phần tử lồng nhau cùng khớp (span trong span): chỉ gắn vào phần tử trong cùng
      hits.filter(el => !hits.some(o => o !== el && el.contains(o))).forEach(el => {
        if (el.querySelector('.kv-i')) return;
        el.appendChild(makeIcon(rule.tip));
      });
    });
  }

  let timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(apply, 250); }

  function init() {
    apply();
    setTimeout(apply, 1200);
    new MutationObserver(muts => {
      if (muts.some(m => m.target.id !== 'kv-tipbox' && !(m.target.closest && m.target.closest('#kv-tipbox')))) schedule();
    }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', hide, true);
    document.addEventListener('click', (e) => { if (!e.target.closest('.kv-i')) hide(); });
  }

  window.KvTips = { refresh: apply, TIPS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

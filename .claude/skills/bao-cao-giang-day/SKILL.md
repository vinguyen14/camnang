---
name: bao-cao-giang-day
description: Làm báo cáo / slide trình chiếu hoạt động giảng dạy của Trainer (tổng kết năm, review 1:1, báo cáo kỳ) từ số liệu lớp học, khảo sát, quiz hằng ngày — gồm tổng quan theo tháng, từng ngành (Retail, FNB, Salon, Hotel, HĐĐT), trước/sau chuyển nền tảng, công việc hiện tại, công cụ AI, hoạt động trong năm và kế hoạch năm sau. Dùng khi người dùng gõ /bao-cao-giang-day, hoặc nhờ làm báo cáo giảng dạy, slide tổng kết năm, trình chiếu hoạt động đào tạo, phân tích kết quả khi đổi nền tảng học.
---

# /bao-cao-giang-day — báo cáo trình chiếu hoạt động giảng dạy

Người dùng là Trainer L&D, nói tiếng Việt; trả lời tiếng Việt, ngắn gọn, dễ đọc.
Repo (`he-thong-quan-tri-v2-311026`, remote `vinguyen14/camnang`) là **CÔNG KHAI**: code slide nằm trong repo, **số liệu thì không bao giờ**.

## 1. Nguồn dữ liệu — nằm NGOÀI repo
Thư mục `../report/` (cạnh repo), không commit, không đưa lên mạng:
- File Excel gốc: dữ liệu lớp theo tháng, khảo sát sau khóa (Google Form và bản xuất từ LMS), khảo sát HĐĐT, thư mục kết quả cuối khóa và kết quả học hằng ngày SPCB.
- `_tools/` — bộ dựng: `xlsx_read.py` (đọc Excel không cần thư viện ngoài), `build_report.py`, `build_year_pack.py`, `build_review.py`.
- `out/` — kết quả: `masterdb_import_<năm>.json`, `survey_summary_<năm>.json`, `spcb_daily_<năm>.json`, `goi-tong-ket-<năm>.json`, `slide-tong-ket-<năm>.html`.

Chỉ lấy số liệu **đúng năm báo cáo**. Tháng còn thiếu điểm (thường là tháng 12) ghi rõ "bổ sung sau", không tự điền.

## 2. Thứ tự chạy (từ thư mục repo)
```
python -I -X utf8 ../report/_tools/build_report.py ../report            # Excel → masterdb_import + survey + daily
python -I -X utf8 ../report/_tools/build_year_pack.py ../report .       # → gói năm .json + slide offline .html
python -I -X utf8 ../report/_tools/build_review.py ../report            # (tuỳ chọn) bản đọc review
```
Máy không có `node`: chạy JS bằng `ELECTRON_RUN_AS_NODE=1 "/c/Users/vi.nln/AppData/Local/Programs/antigravity/Antigravity.exe" <script>`.
`build_year_pack.py` tự dừng nếu gói có email / mã nhân viên.

## 3. Chuẩn một bài review cuối năm (year-deck.js, gói có `industries`)
Bài review trả lời: đạt mục tiêu không · kết quả từng khóa · học viên nói gì · chỗ nào chưa tốt · năm sau làm gì, cần hỗ trợ gì.

**Cách viết** (người dùng đã góp ý):
- **Số làm tròn 1 chữ số thập phân**, kể cả điểm hài lòng thang 5 (4,73 → 4,7; 4,85 → 4,9, làm tròn lên). Chữ và ô số phải ra cùng một số.
- **Phân tích mỗi khóa** = bối cảnh + 3 mục: "Chuyển dịch phương pháp · N giờ dạy" (cách dạy đổi thế nào qua T8 GitHub / T9 MCQ / T10 Noova + giờ đứng lớp theo giai đoạn) → **Bất cập** → **Khắc phục** → **Cải tiến**. Giờ dạy (cột "Thời lượng" file Data): SPCB 3 buổi × 3 giờ = 9 giờ/lớp, HĐĐT 3 giờ/lớp → giờ đứng lớp (`kpi.myHours`, chỉ lớp tôi dạy, giảng viên ≠ E-Learning); E-Learning tính riêng 3 giờ/khóa là giờ vận hành (`kpi.elClasses`, `kpi.elHours`). Slide Tổng quan hiện cả hai dưới ô số lớp.
- "Học viên nói gì": mỗi chủ đề chỉ số ý kiến + tiêu đề + trích dẫn, không dòng diễn giải.
- Bộ slide gọn: không có Tóm tắt / Mục tiêu / Học viên nói gì / Đề xuất. Ý kiến học viên chèn 1 dòng (`kind: voice`) cuối phân tích khóa có khảo sát. Thứ tự: Tổng quan → các khóa → Thay đổi và nâng cấp khóa học → Ứng dụng AI trong đào tạo → Hoạt động hiện tại → Học được và nhìn lại → Kế hoạch (`narrative.planList`, gạch đầu dòng đơn giản) → Cảm ơn (1 dòng).
- Thay đổi khóa học: `platform[].points` liệt kê ngắn; `result` nói bằng lời thường, không số liệu. Hoạt động hiện tại: chỉ đầu mục việc đã/đang làm, không số/giờ. Chưa tốt: tiêu đề dễ hiểu + `fix` (cách xử lý).
- `meta.subtitle` = tên + chức danh, `meta.period` = "Số liệu được cập nhật đến …", `meta.sign` = tên không dấu hiện mờ góc phải mỗi slide.
- Tháng trống của khóa: `narrative.monthNotes.<KEY>` = {"2": "Tết|giải thích", "*": "Không dạy|giải thích"}. Cột tháng tính theo tháng chốt điểm; lớp mở năm trước (vd HT-2511) tự ghi "(mở T11/2025)".
- Slide "Học được và nhìn lại": chỉ phần Học được (không có `narrative.gaps`), mỗi ý một thẻ; viết dạng "Tiêu đề: nội dung" để thẻ tách tiêu đề in đậm.
- Màu ngành: FNB cam pastel, Salon tím pastel, Hotel xanh lá pastel (người dùng chọn để dễ phân biệt).
- Slide "Thay đổi hệ thống": lời thường — thay đổi gì, để làm gì, kết quả.
- Công cụ gọi là "Cẩm nang" (hoặc "Hệ thống quản lý công việc"), không gọi Trainer OS. Số lớp/HV dùng công cụ do người dùng tự đếm (8 lớp / 158 HV bài tập SPCB, 67 HV Kế toán 01).
- Tiêu đề slide **ngắn, đơn giản** (vd "SPCB", "Học viên nói gì"); số liệu để trong ô số và phần nhận xét, không nhồi vào tiêu đề.
- Nhận xét không máy móc: mỗi ý = con số + lý do + **lời học viên** (trích nguyên văn ý kiến tự viết trong khảo sát, không kèm tên). Tránh câu mẫu lặp lại giữa các khóa; rút ý riêng từ số liệu từng khóa (vd tỷ lệ phải thi lại, điểm trước/sau đổi đề).
- Không làm slide so sánh 3 giai đoạn bằng bảng chỉ số (người dùng thấy không có giá trị); thay đổi hệ thống chỉ cần 1 slide mốc + kết quả.
- SPCB và KV1 là hai khóa khác nhau. Có **6 khóa**, mỗi khóa một slide; tiêu đề + dòng phụ: SPCB (Khóa SPCB · Sales và Tái ký), Hóa đơn điện tử – Kế toán (Khóa Kế toán 01), **Retail** (Khóa KV1 - Retail 01), FNB (Khóa FNB 01), Salon (Khóa Salon 01), Hotel (Khóa Hotel 01).
- **SPCB Sales + Tái ký chung 1 slide**, phần phân tích có 2 tab Sales | Tái ký (`ind.tabs` → industry lớp phủ `SALES`, `TAIKY`, không cộng vào tổng). Đổi tab thì ô số đổi theo tuyến, biểu đồ làm mờ tuyến kia. Số từ sheet "Test sản phẩm" / "Test sản phẩm Tái Ký" → `_trackStats`. Tái ký có điểm **theo ngành** (cột "Điểm KV Retail" / "Điểm KV FNB") + "Điểm Kế toán 01" → `TAIKY.byInd`; Sales không có cột ngành (chỉ mã phòng ban DS/TS).
- Một số file nhập điểm dạng chữ ("97%"): `build_report.py` đọc cả dạng này (`is_score`).

Thứ tự (20 slide):
Bìa · Tóm tắt năm · **Hoạt động hiện tại** (3 việc: Giảng dạy / LMS = đưa thay đổi khóa học lên hệ thống / AI) · Mục tiêu và kết quả (người dùng điền mục tiêu, cột Kết quả tự chấm) · Tổng quan năm (rê chuột cột tháng) · SPCB (tab Sales/Tái ký) · HĐĐT · Retail · FNB · Salon · Hotel · **Học viên nói gì** (đếm ý kiến theo chủ đề + trích dẫn) · Thay đổi hệ thống · **Công cụ AI** (trong lớp học: Game demo, Bài tập SPCB, Bài tập Kế toán / cho vận hành: Cẩm nang — gọi là "Cẩm nang", không gọi "Trainer OS"; không đưa công cụ lịch) · Học được và chưa tốt · Kế hoạch năm sau · Đề xuất · Cảm ơn (19 slide).

**Ý kiến học viên**: `report/_tools/narrative_year.py` đọc cột góp ý / cảm nhận của 3 file khảo sát (chỉ năm báo cáo), bỏ câu "không có ý kiến", phân chủ đề bằng từ khóa (nặng/dài, thực hành, ồn/mạng, tài liệu/công cụ) và đếm. Đổi từ khóa thì in danh sách câu theo chủ đề ra kiểm lại, tránh bắt nhầm ("nguồn" ≠ "ồn", "rất nhiều" ≠ "quá nhiều").

**Ảnh công cụ AI**: chụp bằng Edge ẩn (CDP) vào `report/out/shots/*.jpg` (JPEG ~50 KB, 1080 px). Chụp từ **giao diện ngoài** rồi bấm qua từng bước (vd game: màn READY → quay tên → thẻ tình huống → tính giờ demo) thành chuỗi khung `<id>-1..n`; trong `tools[].imgs` một **mảng** id = chuỗi khung, rê chuột vào ảnh thì tự chạy demo (`flip`), một id lẻ = ảnh tĩnh. Trang giảng viên có tên học viên → **làm mờ tên trước khi chụp**, xem lại từng ảnh. Trang học viên cần đăng nhập → đặt `kv_trainer_profile` = "Học viên demo" trong localStorage của hồ sơ trình duyệt tạm, **không bấm nộp bài**. Ảnh nằm trong `pack.shots` (bỏ qua khi quét dữ liệu cá nhân); bấm ảnh để phóng to.

Nút **Xuất HTML**: 1 file chạy độc lập, có hiệu ứng, không thanh công cụ, không sửa chữ — để gửi sếp.
Nút **Trình Chiếu** trên Dashboard: bìa, tổng quan, từng khóa (nhận xét tự rút từ số liệu), điểm sáng / tồn đọng, cảm ơn.

## 4. Phân tích trước / sau khi đổi nền tảng
- Chia giai đoạn theo **mốc thay đổi thật** người dùng nêu (vd năm 2026: T8 khóa GitHub đổi giao diện · T9 MCQ đổi đề hằng tháng, đẩy lên LMS · T10 LMS chuyển Mona → Noova). Mốc khác năm khác: hỏi lại người dùng, sửa `PHASES` trong `build_year_pack.py`.
- Mỗi giai đoạn: số lớp, lượt HV, HV/lớp, tỷ lệ đạt, quiz Buổi 1–3, % HV dưới 80%, hài lòng (kèm **số phản hồi**), tài liệu – nền tảng.
- **Luôn ghi cỡ mẫu.** Lớp nhỏ / ít phản hồi → viết "xu hướng, chưa đủ kết luận", không phóng đại.
- So điểm TB trước / sau mốc đổi đề cho từng ngành (đề xáo mà điểm giữ / tăng là kết quả đáng nêu).
- Không bịa nguyên nhân: điều không có trong số liệu hay lời người dùng thì viết dạng đề xuất ("→ làm…"), hoặc để người dùng bổ sung bằng phím E.

## 5. Nội dung chữ
- Nằm ở `narrative` của gói (`heads`, `summary`, `goals`, `work`, `platform`, `insights.<KHÓA>` (có thể kèm `quote`), `voice`, `tools` (`group`, `text`, `imgs`, `links`, `metric`), `learned`, `gaps`, `planGoals`, `asks`, `thanks`); soạn trong `report/_tools/narrative_year.py` từ lời người dùng kể + số liệu + ý kiến học viên.
- Người dùng sửa thẳng trên slide (phím **E**), lưu trên máy. Câu ngắn, rõ, không sáo rỗng.

## 6. Quy tắc bắt buộc
- Bảo mật: không tên học viên, email, mã nhân viên trong gói / slide / commit. Mã lớp (26KV05, INV-2605…) thì được.
- Màu hợp mệnh Thủy: chỉ trắng, kem, xanh nước – xanh băng, bạc, đen. Không đỏ, hồng, cam, vàng, nâu cho trang trí / màu nhấn.
- Không lưu gì của dự án trên tài khoản Google công việc.
- Không tự công bố báo cáo lên mạng; hỏi trước.

## 7. Kiểm tra & đóng gói
- Test: `scripts/test_year_deck.js` (thêm test khi thêm logic), rồi `scripts/run_all_tests.js --sync` phải TẤT CẢ ĐẠT.
- Xem thật trên trình duyệt: mở `../report/out/slide-tong-ket-<năm>.html` (bản offline) và nút Trình Chiếu trên Dashboard (thử bằng dữ liệu giả chỉ trong bộ nhớ, trả lại như cũ sau khi thử). Rê chuột cột tháng, đổi bộ lọc tháng, đọc hết các slide, console không lỗi.
- Đóng gói theo skill `/release` khi người dùng nói "OKE, đóng gói": chỉ commit code (`year-deck.js`, test, skill…), **không** commit `../report/` hay `BACKLOG.md`.

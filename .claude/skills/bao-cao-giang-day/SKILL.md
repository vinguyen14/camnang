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
Bài review phải trả lời 5 câu: **đạt mục tiêu không · tạo tác động gì · phần nào là của mình · chỗ nào chưa tốt, học được gì · năm sau làm gì, đo bằng gì, cần hỗ trợ gì.**
- **Tiêu đề mỗi slide là câu kết luận** có số (`narrative.heads.*`), không phải nhãn. Vd "99,1% đạt, hài lòng 4,85/5 — giữ vững khi lên Noova".
- 13–14 slide chính cho 15–20 phút; chi tiết để **Phụ lục**.
- Việc mình trực tiếp làm (lớp đứng) tách khỏi việc mình vận hành (E-Learning).

Thứ tự:
1. Bìa · 2. **Tóm tắt năm** (3 kết quả nổi bật + 1 chưa tốt + 1 cần hỗ trợ) · 3. Công việc hiện tại (Giảng dạy / LMS / AI)
4. **Mục tiêu và thực tế** — người dùng điền cột Mục tiêu (≥ 95%, ≥ 4,8, ≤ 5%…), cột Kết quả tự chấm ✓ Đạt / ▲ Vượt / ▽ Chưa đạt
5. Con số + học viên theo tháng (rê chuột cột tháng → tỷ lệ từng khóa)
6–7. Lớp tôi đứng: SPCB, HĐĐT — bộ lọc tháng, cột theo tháng, 5 ô số, phân tích & nhận xét
8. Khóa E-Learning tôi vận hành (KV1, FNB, Salon, Hotel) gộp 1 slide
9. Chuyển nền tảng — các mốc, mỗi mốc có dòng Kết quả
10. Công cụ AI — mỗi công cụ một **con số tác động** (`metric`, người dùng điền nếu chưa có)
11. Học hỏi & cải thiện (học được · chưa tốt → cách xử lý)
12. Kế hoạch năm sau: bảng Nhóm (Giảng dạy / Học hỏi / Nâng cấp) · Mục tiêu · Đo bằng · Mốc quý
13. Đề xuất, cần hỗ trợ · 14. Cảm ơn
Phụ lục: trước / sau SPCB, KV1 & HĐĐT · từng khóa E-Learning · toàn cảnh hoạt động 4 nhóm · hành trình học AI.

Thông tin chỉ người dùng biết (mục tiêu đầu năm, tác động công cụ, đề xuất, kết quả sau đào tạo): hỏi; chưa có thì để ô trống "Nhấn E để điền" — bản xuất gửi sếp tự ẩn chữ nhắc.

Nút **Xuất HTML**: tải 1 file chạy độc lập, có hiệu ứng, không thanh công cụ, không sửa chữ — để gửi sếp.
Nút **Trình Chiếu** trên Dashboard: bìa, tổng quan, từng ngành (nhận xét tự rút từ số liệu), điểm sáng / tồn đọng, cảm ơn.

## 4. Phân tích trước / sau khi đổi nền tảng
- Chia giai đoạn theo **mốc thay đổi thật** người dùng nêu (vd năm 2026: T8 khóa GitHub đổi giao diện · T9 MCQ đổi đề hằng tháng, đẩy lên LMS · T10 LMS chuyển Mona → Noova). Mốc khác năm khác: hỏi lại người dùng, sửa `PHASES` trong `build_year_pack.py`.
- Mỗi giai đoạn: số lớp, lượt HV, HV/lớp, tỷ lệ đạt, quiz Buổi 1–3, % HV dưới 80%, hài lòng (kèm **số phản hồi**), tài liệu – nền tảng.
- **Luôn ghi cỡ mẫu.** Lớp nhỏ / ít phản hồi → viết "xu hướng, chưa đủ kết luận", không phóng đại.
- So điểm TB trước / sau mốc đổi đề cho từng ngành (đề xáo mà điểm giữ / tăng là kết quả đáng nêu).
- Không bịa nguyên nhân: điều không có trong số liệu hay lời người dùng thì viết dạng đề xuất ("→ làm…"), hoặc để người dùng bổ sung bằng phím E.

## 5. Nội dung chữ
- Nằm ở `narrative` của gói (`heads`, `summary`, `goals`, `work`, `platform`, `phaseNotes`, `insights.<KHÓA>`, `elearning`, `tools`, `learned`, `gaps`, `planGoals`, `asks`, `activities`, `learning`, `thanks`); soạn trong `build_year_pack.py` từ lời người dùng kể + số liệu.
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

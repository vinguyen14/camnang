---
name: release
description: Quy trình chuẩn 5 bước của Trainer OS (đề xuất & sửa code → test → Live View → chờ "OKE" → đóng gói lên nhánh + PR). Dùng khi người dùng gõ /release, yêu cầu làm một thay đổi theo SOP, hoặc nói "OKE, đóng gói".
---

# /release — SOP 5 bước của Trainer OS

Repo: thư mục chứa file này (`he-thong-quan-tri-v2-311026`), remote `vinguyen14/camnang` là **repo CÔNG KHAI** — mọi file được commit ai cũng đọc được.
Máy không có lệnh `node`: dùng `ELECTRON_RUN_AS_NODE=1 "/c/Users/vi.nln/AppData/Local/Programs/antigravity/Antigravity.exe" <script>` (Node 24).
Người dùng nói tiếng Việt; trả lời tiếng Việt, ngắn gọn.

## Bước 1 — Đề xuất & sửa code
- Thay đổi lớn: **gửi plan trước, chờ người dùng duyệt** rồi mới làm.
- Tạo nhánh mới từ main mới nhất: `git fetch -q origin && git checkout -b <ten-nhanh> origin/main`. Không làm trên `main`.
- Chỉ sửa file gốc (`.html`, `.js`, `code.js`). **Không sửa tay** file `.txt` / `trainer_database.js` (bản song sinh, tự đồng bộ ở bước 2).

## Bước 2 — Kiểm thử
- `node scripts/run_all_tests.js --sync` (đồng bộ mirror + V8 + toàn bộ unit test). Phải **TẤT CẢ ĐẠT**.
- Tính năng mới có logic → thêm test trong `scripts/test_*.js` và đăng ký vào danh sách trong `run_all_tests.js`.

## Bước 3 — Live View
- Có thay đổi hiển thị trên trang: `preview_start` với cấu hình `trainer-os-preview` (cổng 8088), kiểm tra console, sáng/tối, tương tác; chụp màn hình làm bằng chứng.
- Người dùng đang mở tab khác trong khung trình duyệt → mở tab mới, xong thì trả tab của họ lên trước.
- Dữ liệu mẫu khi kiểm tra: dùng mã khóa `...DEMO`, **xóa sạch** khỏi localStorage sau khi xem.
- Không có gì để xem trên trình duyệt → chạy `release --dry-run` (bước 5) thay cho Live View.

## Bước 4 — Cổng phê duyệt
- **Tuyệt đối chưa commit / push** trước khi người dùng nói "OKE" / "Đồng ý" / "đóng gói".
- Kết thúc lượt bằng tóm tắt: đã làm gì, đã kiểm tra gì, file nào thay đổi, còn gì chưa kiểm tra được.

## Bước 5 — Đóng gói (sau "OKE")
Dùng lệnh release an toàn (tự chạy lại toàn bộ test, tạo snapshot `_backups/`, chỉ add đúng file, quét bí mật, push nhánh, in link PR):

```
node scripts/backup_manager.js release --files <file1> <file2> ... --message-file <file-noi-dung-commit> [--dry-run]
```

- Liệt kê **đúng các file của thay đổi này** (xem `git status`). Không bao giờ `git add -A` / `git add .`.
- Nội dung commit: viết ra file tạm trong scratchpad, dòng cuối là dòng Co-Authored-By theo hướng dẫn hệ thống.
- Lệnh tự từ chối: nhánh `main`, BACKLOG.md, file `.txt`, `_backups/`, `agents/`, `.env`, file khóa, file `.xlsx/.csv`, và diff có token / khóa API / mật khẩu viết cứng, email người thật, mã nhân viên thật (dùng email mẫu `ten.ho@kiotviet.com`, mã mẫu `NV00001`). `--dry-run` cũng chạy bước quét này.
- Sau khi push: gửi link PR cho người dùng. **Không merge PR** — người dùng tự merge.
- Có sửa `code.js` → nhắc người dùng **deploy lại Apps Script** (Triển khai → Quản lý triển khai → sửa → Phiên bản mới).
- Cập nhật `BACKLOG.md` (chỉ lưu trên máy): thêm / sửa dòng CHG-… hoặc BKL-… với trạng thái "🟡 đã push nhánh … – chờ PR"; mục đã merge đổi thành "✅ Đã merge (PR #…)".

## Quy tắc bảo mật (luôn áp dụng)
- Repo công khai: không commit dữ liệu học viên (tên, email, điểm, danh sách), token, link Apps Script mới có quyền ghi, ID Sheet nội bộ mới, file dữ liệu.
- Không tự nhập API token / mật khẩu thật vào trang; token do người dùng tự nhập trong Cài đặt.
- Không tạo hay lưu gì trên tài khoản Google công việc của người dùng; file phụ để ở Gmail cá nhân.
- Agent / script tự động chỉ ĐỌC Google Sheets; kết quả để trong `agents/` (đã gitignore).

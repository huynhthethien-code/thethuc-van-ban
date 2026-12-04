# Kiểm tra thể thức văn bản

Công cụ soát và tự sửa thể thức văn bản theo **Nghị định 30/2020/NĐ-CP** (văn bản hành chính) và **Hướng dẫn 05-HD/VPTW ngày 27/5/2026** (văn bản của Đảng).

- **Bản web:** https://huynhthethien-code.github.io/thethuc-van-ban/. Thả file .docx/.pdf vào, không cần cài gì.
- **Đặt tên hồ sơ dự án (cho PM):** https://huynhthethien-code.github.io/thethuc-van-ban/dat-ten-ho-so.html. Sinh tên file, mã tài liệu, phiên bản vx.y theo QA-PC-10 / QA-10-AP-08; soát cả thư mục dự án và xuất script đổi tên.
- **Add-in Word và WPS:** https://huynhthethien-code.github.io/thethuc-van-ban/huong-dan.html

Mọi xử lý diễn ra trên máy người dùng; văn bản không được gửi đi đâu.

## Cấu trúc

| Thư mục / file | Nội dung |
|---|---|
| `src/core.js` | Lõi: bộ quy tắc NĐ 30 / HD 05, nhận diện thành phần, kiểm tra, tự sửa (docx, PDF, object model WPS/Word) |
| `src/naming/` | Tool đặt tên hồ sơ: lõi `naming-core.js` và giao diện |
| `src/web/` | Giao diện bản web và trang hướng dẫn cài |
| `src/addin/` | Khung kiểm tra dùng chung, nền tảng Word (Office.js) và WPS (JS add-in), manifest, script cài |
| `src/tests/` | File mẫu đúng/sai và script kiểm thử |
| `index.html`, `dat-ten-ho-so.html`, `huong-dan.html`, `thethuc/`, `wps/`, `manifest.xml`, `downloads/` | **Bản build**, do `build.py` sinh ra, GitHub Pages phục vụ trực tiếp |

## Sửa và build lại

```bash
npm install
npm test          # chạy kiểm thử trên các file mẫu
python3 build.py  # sinh lại bản web, add-in Word, add-in WPS, gói tải về
```

Sửa quy tắc trong `src/core.js` (mục `RULES`), build lại rồi commit. GitHub Pages tự cập nhật. Add-in Word ở mọi máy dùng bản mới ngay. Add-in WPS cần cài lại gói mới.

Dùng địa chỉ khác GitHub Pages: `BASE_URL=https://may-chu-noi-bo/thethuc-van-ban python3 build.py`.

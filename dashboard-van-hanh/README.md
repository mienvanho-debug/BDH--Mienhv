# Dashboard vận hành data khách hàng

Trang chia lô khách cho nhân sự, ghi kết quả gọi, theo dõi tiến độ theo tỉnh, khu vực và người.

**Thư mục này chỉ có mã nguồn, không có data khách.** Kho đang công khai, nên không đưa `leads.json` hay file Excel khách hàng lên đây. File `.gitignore` đã chặn sẵn các loại file đó.

## Các file

| File | Việc |
|---|---|
| `index.html` | Giao diện |
| `app.js` | Xử lý: lọc khách, chia lô, ghi trạng thái, xuất và nhập Excel |
| `build_data.py` | Tạo `leads.json` từ các file Excel khách hàng (cần Python và `openpyxl`) |
| `xlsx.mini.min.js` | Thư viện SheetJS 0.18.5 để đọc và ghi Excel |

## Dùng được đến đâu

- Mở từ GitHub: trang báo chưa tải được danh sách khách, vì không có `leads.json`.
- Đặt `leads.json` cạnh `index.html` trên máy riêng rồi chạy `python3 -m http.server`: xem, tìm và lọc khách được. Chưa lưu được kết quả gọi, chia lô hay tải phiếu Excel.
- Lưu kết quả, chia lô và phiếu Excel cần cơ sở dữ liệu của trang trên Claude (`window.claude`). Đội vẫn làm việc trên trang đó.

`build_data.py` đọc file ở `/mnt/project-files/data-khach-hang/`. Chạy ở nơi khác thì sửa biến `B`.

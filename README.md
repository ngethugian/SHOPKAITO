# SHOPKAITO – KAI TỒ BF

Bộ giao diện thử nghiệm cho shop game Blox Fruits.

## Có gì trong bản này?
- Trang chủ, cửa hàng, chi tiết sản phẩm
- Trang dịch vụ, nạp tiền (chỉ minh họa), đơn hàng, hồ sơ
- Đăng nhập/đăng ký (form giao diện, chưa xác thực)
- Khu vực Admin riêng tại `admin/index.html`
- Responsive cho máy tính và điện thoại
- Dữ liệu sản phẩm mẫu trong `assets/js/data.js`

## Chạy thử trên máy tính
1. Giải nén thư mục.
2. Mở `index.html` bằng Chrome hoặc Edge.
3. Vào `admin/index.html` để xem giao diện Admin.

## Đưa lên GitHub Pages
1. Tạo repository tên `SHOPKAITO`.
2. Chọn Public (nếu dùng GitHub Pages miễn phí).
3. Upload toàn bộ nội dung bên trong thư mục `SHOPKAITO` lên thư mục gốc repository.
4. Vào Settings → Pages.
5. Trong Build and deployment chọn Deploy from a branch.
6. Chọn branch `main`, folder `/ (root)`, nhấn Save.
7. Chờ GitHub triển khai và mở URL Pages được cung cấp.

## Chỉnh sản phẩm mẫu
Mở `assets/js/data.js`. Mỗi sản phẩm có:
- `id`: mã sản phẩm
- `name`: tên
- `category`: account, vip, item hoặc random
- `price`: giá dạng số VND
- `stock`: số lượng hiển thị
- `detail`: mô tả
- `icon`: biểu tượng

## Cảnh báo quan trọng
Đây chỉ là giao diện frontend. Không có đăng nhập thật, cơ sở dữ liệu, ví tiền, xác nhận nạp tiền, thanh toán hoặc phân quyền Admin an toàn. Không dùng cho giao dịch tiền thật, không nhập mật khẩu thật và không đưa thông tin tài khoản game thật vào bản này.

Trước khi vận hành thật, cần bổ sung backend có xác thực, phân quyền server-side, cơ chế giao dịch ví nguyên tử, nhật ký giao dịch, chống nạp trùng và lưu trữ thông tin nhạy cảm an toàn. Google Sheets không được dùng để lưu mật khẩu dạng rõ hoặc dữ liệu bí mật.

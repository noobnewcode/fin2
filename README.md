# FinTrack Pro v2 — Quản lý Chi tiêu, Thu nhập, Sổ nợ & Cá nhân hóa

Ứng dụng Web/PWA tối ưu cho **iPhone (Safari), Android (Chrome) và Máy tính**, xây dựng bằng **React 18 + Vite + TypeScript + Tailwind CSS + Recharts + Lucide Icons**.

## Các tính năng nổi bật (Bản nâng cấp v2)
1. **Đăng ký & Quên mật khẩu gửi mã OTP 6 số về Email:**
   - Hỗ trợ gửi Email thật trực tiếp qua **EmailJS** (miễn phí 200 email/tháng, cấu hình bằng 3 mã trong Vercel Environment Variables hoặc ngay trong nút *Cấu hình gửi Email thật* ở màn hình Đăng nhập).
   - Khi chưa cấu hình EmailJS, app tự bật **Hộp thư mô phỏng** hiển thị mã OTP ngay để kiểm thử luồng xác thực.
2. **Cá nhân hóa sâu theo sở thích:**
   - **Đổi Phông chữ:** 6 phông hỗ trợ tiếng Việt đầy đủ (`Be Vietnam Pro`, `Inter`, `Nunito`, `Quicksand`, `Merriweather`, `JetBrains Mono`) + chọn **Cỡ chữ (Nhỏ / Tiêu chuẩn / Lớn)**.
   - **Ảnh đại diện (Avatar):** 8 avatar thiết kế sẵn + tải ảnh từ máy/điện thoại (tự nén nhẹ nhàng).
   - **Ảnh nền ứng dụng (Wallpaper):** 6 hình nền nghệ thuật + tải ảnh nền cá nhân từ máy + thanh chỉnh **Độ mờ ảnh nền (Blur)** & **Độ trong suốt thẻ kính mờ (Glassmorphism)**.
   - Chế độ Sáng/Tối/Hệ thống, 6 bảng màu chủ đạo, mật độ hiển thị, độ bo góc, đơn vị tiền tệ (`₫` / `$`).
3. **Thông báo & Nhắc nhở thông minh:**
   - Chuông thông báo nội bộ, **Âm thanh báo chuông (Web Audio)** có thể bật/tắt, **Web Notification API**.
   - Nhắc ghi chép theo khung giờ & tần suất lặp (Mỗi ngày / T2–T6 / Cuối tuần), nhắc hóa đơn định kỳ, nút **Hẹn nhắc thử sau 5 giây** và thanh nhắc thông minh trên Tổng quan.
4. **Đầy đủ phân hệ tài chính:**
   - **Sổ Thu/Chi & Danh mục tùy chỉnh** + **Quản lý nhiều Ví & Chuyển khoản nội bộ**.
   - **Lịch tài chính (Calendar View)** theo ngày và khung giờ chi tiết.
   - **Báo cáo & Biểu đồ Tháng/Năm** (Donut bấm vào từng lát cắt để xem chi tiết + Biểu đồ cột Thu vs Chi).
   - **Mục tiêu Tiết kiệm, Mục tiêu Thu & Hạn mức Chi** (cảnh báo Xanh / Vàng / Đỏ).
   - **Sổ Nợ & Cho vay** (ghi nhận trả từng phần/tất toán, tự đồng bộ giao dịch vào ví, cảnh báo quá hạn).

## Cách đưa lên mạng và cài lên iPhone / Android
1. Giải nén file **`fintrack-pro-v2.zip`**, mở vào bên trong thư mục **`fintrack-pro`**.
2. Kéo thả toàn bộ các file/thư mục bên trong lên kho GitHub của bạn và **Deploy trên Vercel**.
3. Mở link Vercel trên điện thoại:
   - **iPhone:** Safari → nút Chia sẻ → **Thêm vào MH chính**.
   - **Android:** Chrome → dấu 3 chấm → **Cài đặt ứng dụng**.


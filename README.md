# Basis M15 • Báo sớm Recovery

Dừng bot cũ, sao lưu .env và thư mục DATA_DIR. Có thể chép src vào dự án cũ rồi chạy npm start. Nếu cài mới dùng Node.js 20+, npm ci, sao chép .env cũ hoặc điền Telegram vào .env.example rồi đổi tên thành .env. Giữ cùng DATA_DIR để tiếp tục chu kỳ.

RECOVERY_EARLY_ENABLED=true và RECOVERY_EARLY_SECONDS=30 là mặc định. SCAN_DELAY_SECONDS=10 điều khiển lượt quét sau đóng nến. Đặt BASIS_EXTREME_ENABLED=false nếu muốn tắt Pump.

Chỉ kiểm tra coin đã kích hoạt Recovery từ nến trước. Trong cửa sổ cuối, bot lấy nến Futures và Index qua REST, chờ 3 giây giữa các lượt. Ảnh báo sớm có BÁO SỚM và mũi tên vàng. Nếu đạt khi đóng nến, bot trả lời bằng ảnh thường. Nếu không đạt, bot trả lời hủy. Thời gian nhận phụ thuộc API, số coin và hàng đợi Telegram. Nếu thiếu dữ liệu đóng nến hoặc lỗi mạng, có thể không có phản hồi.

Kiểm tra riêng bằng node --test test/early.test.js. Hai test Pump cũ kỳ vọng báo khi đổi dấu, khác với quy tắc cùng dấu đang chạy.

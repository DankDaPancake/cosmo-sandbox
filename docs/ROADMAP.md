# Lộ trình Cosmo Sandbox

| Mốc | Kết quả cần đạt | Cách kiểm tra |
|---|---|---|
| 0 · Nền tảng | Git, 9 skill cộng đồng, 5 skill riêng, tài liệu, trang khởi động và đơn vị SI | `npm run check` và `npm run test:e2e` |
| 1 · Gravity Playground | The First Orbit, rồi chỉnh khối lượng và thêm thiên thể thứ ba | Đối chiếu [nghiệm chuẩn](PHYSICS.md), thử pause, reset, time warp, camera, vệt và nhãn |
| 2 · Interactive Solar System | Tám hành tinh, vệ tinh, thư viện, kéo thả, chọn/sửa/xóa/nhân bản, dự báo và hợp nhất | Kiểm tra dự báo trên bản sao, bảo toàn động lượng, đo FPS |
| 3 · Visual Experience | Ánh sáng, khí quyển, mây, vành đai, preset và lưu/tải | Đổi chế độ hiển thị không đổi trạng thái; JSON khôi phục được hệ |
| 4 · Advanced Astrophysics | Nhiệt, mật độ, giới hạn Roche, phân mảnh, sao đôi và thiên thể đặc | Ghi giới hạn và đối chiếu nghiệm chuẩn cho từng mô hình |
| 5 · Universe Exploration | Sinh hệ sao, thiên hà, LOD và chuyển vùng | Tái tạo theo seed, đo chi phí trước khi thay thuật toán |

## Đã triển khai trong Phase 1: The First Orbit

1. Viết kiểm thử hai vật thể và nghiệm giải tích độc lập. Tạo preset theo khối tâm.
2. Tính gia tốc theo cặp và tích phân KDK. Chạy bài thử năng lượng 100 chu kỳ trước khi kết nối renderer.
3. Tách thời gian mô phỏng khỏi FPS. Kiểm tra pause, reset, giới hạn bước và phát lại.
4. Dựng cảnh Three.js, camera, nhãn, vệt, điều khiển vận tốc. Dùng Playwright thử cả ba trường hợp trong [thiết kế](GAME_DESIGN.md).

Các mốc 2–5 là kế hoạch. Đã có dự báo ngắn hạn cho Trái Đất. Phase 2 sẽ mở rộng lựa chọn thiên thể và xử lý va chạm. Chưa đo hiệu năng hệ 100 thiên thể.

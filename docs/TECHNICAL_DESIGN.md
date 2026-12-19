# Kiến trúc Cosmo Sandbox

## Hiện tại — Phase 0

Node.js 24, npm, Vite, TypeScript strict. React gắn trang khởi động vào DOM. `src/core/units.ts` chứa các hằng số và phép đổi đơn vị. Vitest chạy trong Node, Playwright kiểm tra đường vào ứng dụng trên Chromium. Three.js và Zustand là dependency đã chọn cho Phase 1.

## Ranh giới cho Phase 1

| Thành phần dự kiến | Trách nhiệm |
|---|---|
| `core/` | Đơn vị, hằng số và phép toán thuần |
| `physics/` | Trạng thái SI, lực cặp, bước KDK và chẩn đoán; không import DOM, Three.js, React hoặc Zustand |
| `simulation/` | Sở hữu trạng thái đang chạy, tiếp nhận lệnh tại biên bước, tạo snapshot chỉ đọc |
| `rendering/` | Một vòng vẽ Three.js WebGL2, nội suy để hiển thị, camera và vệt quỹ đạo |
| `ui/` | React và Zustand cho lựa chọn, bảng thông tin và lệnh. Không đưa từng vector mỗi khung hình vào store |

Mỗi thiên thể có `id`, `massKg`, `radiusM`, `positionM` và `velocityMps`. Vector gồm ba số theo [quy ước SI](PHYSICS.md). Snapshot có `tick`, `timeS` và danh sách thiên thể cùng thời điểm. Đổi vận tốc khi đang tạm dừng phải vô hiệu hóa kết quả dự báo cũ. Reset phục hồi bản sao preset, xóa phần dư thời gian, lịch sử và lệnh chờ.

**Tỷ lệ hiển thị:** lấy hiệu giữa vị trí và gốc nhìn trong binary64, ánh xạ `(x,y,z) → (x,z,−y)`, chia cho số mét mỗi đơn vị cảnh trước khi đưa lên GPU. Mặc định 1 đơn vị cảnh = 1 AU. Dùng chung gốc cho camera, ánh sáng và các điểm vệt. Bán kính hiển thị có thể phóng đại độc lập với bán kính thật. Giải phóng tài nguyên GPU và listener khi tháo view.

**Ngân sách:** Phase 2 nhắm 60 FPS với 100 thiên thể. Ghi máy, trình duyệt, kích thước canvas, bước vật lý, tốc độ và phân vị thời gian khung hình khi đo. Chỉ chuyển sang Worker, WebAssembly hoặc WebGPU khi số liệu cho thấy cần thiết. Lưu trữ IndexedDB và import/export có phiên bản thuộc Phase 3.

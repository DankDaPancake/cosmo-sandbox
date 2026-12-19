# Kiến trúc Cosmo Sandbox

## Hiện tại — Phase 1

Node.js 24, npm, Vite, TypeScript strict. `src/core/units.ts` chứa các hằng số và phép đổi đơn vị. Vitest chạy trong Node, Playwright kiểm tra các thao tác và phục hồi WebGL trên Chromium. Vòng lặp Three.js gọi `Lab.advance`, sau đó chiếu trạng thái sang cảnh. React đọc số liệu khoảng 12 lần/giây và cập nhật ngay khi nhận lệnh. Zustand chưa cần dùng ở quy mô này.

## Ranh giới hiện tại

| Thành phần | Trách nhiệm |
|---|---|
| `core/` | Đơn vị, hằng số và phép toán thuần |
| `physics/` | Trạng thái SI, lực cặp, bước KDK và chẩn đoán; không import DOM, Three.js, React hoặc Zustand |
| `simulation/` | Sở hữu trạng thái đang chạy, lịch sử và dự báo trên bản sao |
| `rendering/` | Một vòng vẽ Three.js WebGL2, camera và vệt quỹ đạo |
| `main.tsx` | React cho lựa chọn, bảng thông tin và lệnh |

Thiên thể có `massKg`, `radiusM`, `positionM` và `velocityMps`, theo thứ tự sao, Trái Đất, hành tinh B. Vector gồm ba số theo [quy ước SI](PHYSICS.md). Thời gian là `tick * H`. Vệt lấy mẫu mỗi 4 bước, lưu tối đa 2049 mẫu. Dự báo Trái Đất chạy tối đa một chu kỳ ước tính hoặc 4096 bước, cập nhật khi chỉnh hệ và sau mỗi 1024 bước. Reset xóa phần dư thời gian và lịch sử.

**Tỷ lệ hiển thị:** lấy hiệu giữa vị trí và gốc nhìn trong binary64, ánh xạ `(x,y,z) → (x,z,−y)`, chia cho số mét mỗi đơn vị cảnh trước khi đưa lên GPU. Mặc định 1 đơn vị cảnh = 1 AU. Dùng chung gốc cho camera, ánh sáng và các điểm vệt. Bán kính hiển thị có thể phóng đại độc lập với bán kính thật. Giải phóng tài nguyên GPU và listener khi tháo view.

**Ngân sách:** Phase 2 nhắm 60 FPS với 100 thiên thể. Ghi máy, trình duyệt, kích thước canvas, bước vật lý, tốc độ và phân vị thời gian khung hình khi đo. Chỉ chuyển sang Worker, WebAssembly hoặc WebGPU khi số liệu cho thấy cần thiết. Lưu trữ IndexedDB và import/export có phiên bản thuộc Phase 3.

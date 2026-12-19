# Kiến trúc Cosmo Sandbox

## Hiện tại — Phase 2

Node.js 24, npm, Vite, TypeScript strict. `src/core/units.ts` chứa các hằng số và phép đổi đơn vị. Vitest chạy trong Node, Playwright kiểm tra các thao tác và phục hồi WebGL trên Chromium. Mỗi cảnh có một vòng lặp Three.js gọi `advance`, sau đó chiếu trạng thái sang cảnh. React đọc số liệu khoảng 10–12 lần/giây và cập nhật ngay khi nhận lệnh. Zustand chưa cần dùng ở quy mô này.

## Ranh giới hiện tại

| Thành phần | Trách nhiệm |
|---|---|
| `core/` | Đơn vị, hằng số và phép toán thuần |
| `physics/` | Trạng thái SI, lực cặp, bước KDK và chẩn đoán; không import DOM, Three.js, React hoặc Zustand |
| `simulation/` | Sở hữu trạng thái đang chạy, lịch sử và dự báo trên bản sao |
| `rendering/` | Một vòng vẽ Three.js WebGL2, camera và vệt quỹ đạo |
| `data/j2000.ts` | Dữ kiện JPL và khởi tạo danh mục SI |
| `main.tsx`, `Solar.tsx` | React cho lựa chọn, bảng thông tin và lệnh |

Thiên thể có `massKg`, `radiusM`, `positionM` và `velocityMps`. Vector gồm ba số theo [quy ước SI](PHYSICS.md). Đặt lại xóa phần dư thời gian và lịch sử.

**Hệ Mặt Trời:** `SolarLab` quản lý tối đa 100 thiên thể theo ID. `advanceSystem` xử lý tiếp cận và hợp nhất trên bản sao trước khi ghi cả bước. Vệt lấy mẫu mỗi 6 giờ, giữ 1.024 mẫu trên mỗi ID. Camera và lựa chọn chuyển sang ID còn lại khi hợp nhất. Số bước tối đa mỗi khung hình là `min(128, max(1, floor(12000/N²)))`. Khi quá tải, bỏ số bước nguyên vượt ngân sách và báo tốc độ thực tế của khung hình.

**The First Orbit:** thứ tự cố định là sao, Trái Đất, hành tinh B. Thời gian là `tick * H`. Vệt lấy mẫu mỗi 4 bước, lưu tối đa 2049 mẫu. Dự báo Trái Đất chạy tối đa một chu kỳ ước tính hoặc 4096 bước, cập nhật khi chỉnh hệ và sau mỗi 1024 bước.

**Tỷ lệ hiển thị:** lấy hiệu giữa vị trí và gốc nhìn trong binary64, ánh xạ `(x,y,z) → (x,z,−y)`, chia cho số mét mỗi đơn vị cảnh trước khi đưa lên GPU. Mặc định 1 đơn vị cảnh = 1 AU. Dùng chung gốc cho camera, ánh sáng và các điểm vệt. Bán kính hiển thị có thể phóng đại độc lập với bán kính thật. Giải phóng tài nguyên GPU và listener khi tháo view.

**Ngân sách:** Phase 2 nhắm 60 FPS với 100 thiên thể. Ghi máy, trình duyệt, kích thước canvas, bước vật lý, tốc độ và phân vị thời gian khung hình khi đo. Chỉ chuyển sang Worker, WebAssembly hoặc WebGPU khi số liệu cho thấy cần thiết. Lưu trữ IndexedDB và import/export có phiên bản thuộc Phase 3.

**Đo ngày 19/12/2026:** `npm run bench` trên Windows, i7-11800H, Chromium 161.0.8219.4 chạy ẩn với SwiftShader, canvas 958 × 576. Cảnh toàn hệ gồm 10 vật thể ban đầu và 90 bản sao Sao Thủy nối tiếp, bước 3.600 giây, yêu cầu 1 ngày/s. Sau 10 khung hình khởi động, đo 100 khoảng `requestAnimationFrame` mỗi lần. Ba lần đo sau khi dùng chung lưới đơn giản cho bán kính hiển thị ≤ 12 px: 57,1 / 60,0 / 59,4 FPS; trung vị 16,7 ms, p95 16,7–16,8 ms, p99 16,8–33,3 ms. Đây là mẫu ngắn với vệt còn ngắn, chưa bảo đảm 60 FPS liên tục hoặc khi tăng tốc.

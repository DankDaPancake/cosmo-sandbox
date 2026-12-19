# Kế hoạch triển khai Phase 4 · Vật lý thiên văn

**Mục tiêu:** Đo tác động của thay đổi khoảng cách, nguồn bức xạ và vận tốc va chạm trong cùng phòng thí nghiệm. [Thiết kế](../../GAME_DESIGN.md) · [Lộ trình](../../ROADMAP.md) · [Quy ước](../../PHYSICS.md).

**Kiến trúc:** TypeScript, Vitest, React, Three.js và Playwright hiện có. Các phép đo thuần đọc trạng thái SI. Va chạm và xé vỡ diễn ra trên bản sao của bước KDK; `SolarLab` chỉ nhận ID và sự kiện sau khi kiểm tra toàn bộ bước. Mọi điều khiển và tài liệu dùng tiếng Việt.

**Rủi ro cần kiểm tra:** hai tâm trùng nhau; hệ không sao hoặc nhiều sao; hết chỗ hoặc hết ID; xé vỡ lặp lại làm tăng số vật; bản lưu cũ bị thay đổi quy tắc va chạm. Giữ giới hạn 100 vật, bước 3.600 s, tách bán kính đồ họa khỏi vật lý.

## 0.4.1–0.4.3 · Đo tại thời điểm quan sát

- [x] Thêm `tests/astro.test.ts`, chạy `npm test` để thấy thiếu phép đo. Đối chiếu Trái Đất (9,82 m/s², 11,19 km/s), 1 AU (khoảng 255 K), hai nguồn, không nguồn, thủy triều giảm 8 lần khi nhân đôi khoảng cách và Roche Trái Đất–Mặt Trăng.
- [x] Viết `properties`, `radiation`, `strongestTide` trong `src/physics/astro.ts`, thêm công suất sao và hệ số phản xạ vào danh mục. Kiểm tra lại với Vitest, commit.

## 0.4.4 · Phân mảnh có giới hạn

- [x] Kiểm thử va chạm xuyên bước, bảo toàn khối lượng và động lượng, chế độ hợp nhất cũ, giới hạn số vật, ID, khôi phục sau lỗi, xé vỡ một lần trong `tests/destruction.test.ts`. Xác nhận lỗi trước khi sửa.
- [x] Mở rộng `advanceSystem` trong `src/physics/collisions.ts` bằng tùy chọn phá hủy; tạo các cặp mảnh đối xứng theo khối tâm. Cập nhật `src/simulation/solar.ts`, `src/simulation/saves.ts` cho lựa chọn, dự báo và JSON v2 đọc được v1. Chạy `npm test` và commit.

## 0.4.5–0.4.6 · Hệ sao và thao tác thí nghiệm

- [x] Viết kiểm thử quỹ đạo sao đôi, thông số thiên thể đặc, chạy tiếp từng mẫu và thử thao tác bằng `e2e/astro.spec.ts`; xác nhận thất bại trước khi tích hợp.
- [x] Tạo danh mục mở rộng và mẫu theo khối tâm. Kết nối `src/Solar.tsx`, `src/Library.tsx`, `src/style.css`, `src/rendering/appearance.ts` và `src/rendering/solarScene.ts` với phép đo, điều khiển, ánh sáng và khung nhìn phù hợp.
- [x] Kiểm tra ảnh thực, cập nhật phiên bản và hướng dẫn. Chạy `npm run check`, `npm run test:e2e`, `npm run bench`, rà soát thay đổi, commit và đẩy nhánh để duyệt.

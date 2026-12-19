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

## Đã triển khai trong Phase 2: Interactive Solar System

1. **0.2.1** — Danh mục J2000: Mặt Trời, tám hành tinh, Mặt Trăng. Đối chiếu nguồn và [quy ước](PHYSICS.md).
2. **0.2.2** — Chọn thiên thể và sửa khối lượng, bán kính, vận tốc.
3. **0.2.3** — Lấy nét, theo dõi, chuyển giữa vùng trong và toàn hệ.
4. **0.2.4** — Thêm, kéo thả, nhân bản, xóa, vectơ vận tốc và dự báo trên bản sao.
5. **0.2.5** — Quét tiếp xúc, hợp nhất và kiểm tra bảo toàn khối lượng, động lượng trong `tests/solar.test.ts`. Xem [kết quả đo 100 thiên thể](TECHNICAL_DESIGN.md).

## Đã triển khai trong Phase 3: Visual Experience

1. **0.3.1** — Bản đồ bề mặt của mười thiên thể, độ nghiêng và tự quay theo đồng hồ mô phỏng.
2. **0.3.2** — Ánh sáng ngày đêm, hào quang và quầng sáng tính trước quanh sao.
3. **0.3.3** — Viền khí quyển, mây Trái Đất và bốn dải vành đai Sao Thổ.
4. **0.3.4** — Nền Ngân Hà, cận cảnh, chuyển mục tiêu và bay quanh tự động.
5. **0.3.5** — Thư viện IndexedDB, ba mẫu hệ và JSON v1. `tests/saves.test.ts` đối chiếu chạy tiếp; `e2e/visual.spec.ts` kiểm tra đổi lớp, lưu, mở và nhập tệp.

## Đã triển khai trong Phase 4: Advanced Astrophysics

1. **0.4.1** — Thể tích, mật độ, trọng trường và vận tốc thoát trong bảng Vật lý thiên văn.
2. **0.4.2** — Thông lượng nhiều nguồn, công suất hấp thụ, nhiệt độ cân bằng, vành ôn hòa một sao và chỉnh hệ số phản xạ.
3. **0.4.3** — Chênh gia tốc thủy triều và giới hạn Roche chất lỏng. Đối chiếu ba mốc đầu bằng `tests/astro.test.ts`.
4. **0.4.4** — Phá hủy tùy chọn, mảnh vỡ có hấp dẫn, kiểm thử động lượng và chạy tiếp JSON v2 trong `tests/destruction.test.ts`.
5. **0.4.5** — Sao đôi và ba loại thiên thể đặc; kiểm tra quỹ đạo, bán kính và hấp thụ vật chất trong `tests/experiments.test.ts`.
6. **0.4.6** — Bảy mẫu bổ sung. `e2e/astro.spec.ts` thử bật/tắt phá hủy, chỉnh bức xạ, đổi hệ và quan sát hố đen.

## Đã triển khai trong Phase 5: Universe Exploration

1. **0.5.1** — Đổi km, AU, năm ánh sáng; kiểm tra chênh lệch 1 m tại 1 AU và phép chiếu ngược.
2. **0.5.2** — Sinh sao, hành tinh và vệ tinh bằng hạt giống; kiểm tra khối tâm và chạy tiếp sau khi lưu.
3. **0.5.3** — Hệ Mặt Trời và sáu sao gần, khoảng cách tham khảo, hướng minh họa.
4. **0.5.4** — Đĩa xoắn ốc bốn nhánh, lõi sao, tinh vân và các vùng có thể chọn.
5. **0.5.5** — Đổi mức chi tiết và khôi phục hệ đã ghé. `tests/universe.test.ts` kiểm tra dữ liệu các mốc 1–3 và 5.
6. **0.5.6** — Bản đồ, tìm kiếm, đánh dấu và du hành. `e2e/universe.spec.ts` thử hành trình qua các vùng, điều khiển cảm ứng và bộ nhớ bị chặn.

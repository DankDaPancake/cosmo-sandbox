# Cosmo Sandbox

> **Experimental · Thử nghiệm giới hạn của Astra 6.3**
>
> Astra 6.3 có thể đi xa đến đâu khi xây dựng một trình mô phỏng hấp dẫn 3D trên web? Dự án này kiểm chứng từng bước, từ độ chính xác của quỹ đạo đến khả năng tương tác theo thời gian thực. Các kết quả mô phỏng chỉ phục vụ thử nghiệm và học tập.

Phòng thí nghiệm hấp dẫn 3D trên web. **Phase 2 · Interactive Solar System** mở ở trạng thái tạm dừng với Mặt Trời, tám hành tinh và Mặt Trăng. Cần trình duyệt hỗ trợ WebGL2.

## Thử thay đổi Hệ Mặt Trời

1. Chọn **Toàn hệ** để thấy đến Sao Hải Vương. Nhấn vào thiên thể, nhãn hoặc chọn trong danh sách. **Lấy nét** đưa camera đến vị trí hiện tại, **Theo dõi** giữ thiên thể ở giữa khi chạy. Thử theo dõi Mặt Trăng.
2. Bật **Vectơ vận tốc**, chọn **Chỉnh sửa** để thay khối lượng, bán kính hoặc ba thành phần vận tốc. **Dự báo đường bay** tạm dừng và vẽ nét đứt từ bản sao của hệ. Đường elip mờ là quỹ đạo hai vật thể gần đúng; vệt đã đi lấy từ mô phỏng.
3. **Thêm thiên thể** từ thư viện rồi đặt vào cảnh. Kéo thân hành tinh để di chuyển, kéo nền để xoay. Thả vào tâm thiên thể khác rồi nhấn **Chạy** để thử hợp nhất. Có thể nhân bản, xóa hoặc **Đặt lại** để quay về J2000.

Trạng thái ban đầu lấy từ [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), lưu trong dự án. Sau thời điểm này, mô phỏng tính chuyển động bằng hấp dẫn Newton và Leapfrog KDK. Đổi cảnh sẽ khởi tạo lại thí nghiệm. Xem [nguồn và giới hạn](docs/PHYSICS.md).

## Thí nghiệm hai vật thể · The First Orbit

Chọn **The First Orbit** trên thanh đầu trang.

1. Nhấn **Chạy** ở mức **100%** để xem quỹ đạo tròn. Kéo chuột để xoay, cuộn để zoom. Nét liền là vệt đã đi, nét đứt là đường dự báo tính trên bản sao của hệ.
2. Chọn **80%** hoặc **150%** rồi nhấn **Chạy** để quan sát elip hoặc quỹ đạo thoát. Mỗi lựa chọn tạo lại hệ hai thiên thể, khối lượng sao bằng 1 M☉, ở trạng thái tạm dừng.
3. Kéo thanh khối lượng sao hoặc thêm hành tinh B để thay đổi hệ ngay tại thời điểm hiện tại. Nút đặt lại khôi phục hệ tròn ban đầu và góc nhìn. Tốc độ thời gian và tùy chọn hiển thị được giữ lại.

Kích thước hiển thị mặc định được phóng đại. Tắt **Phóng đại kích thước** để xem tỷ lệ thật; hành tinh có thể nhỏ hơn một pixel. Mô phỏng dừng khi bước tính không đủ nhỏ cho tiếp cận gần hoặc có nguy cơ va chạm. Xem [giới hạn vật lý](docs/PHYSICS.md).

## Chạy cục bộ

Dùng Node.js 24 và npm. Sau khi tải dự án lần đầu:

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in ra. Chọn **Đổi đơn vị** và nhập `0,5` hoặc `0.5` để đổi nửa AU sang km.

## Kiểm tra

```sh
npm run check
npx playwright install chromium --only-shell
npm run test:e2e
npm run bench
```

`check` kiểm tra danh mục skill, tài liệu, Vitest, TypeScript và bản build. Cài Chromium một lần cho mỗi phiên bản Playwright cần dùng. Playwright tự chạy Vite trên `127.0.0.1:4183` và đóng khi xong. Chạy riêng `bench` để đo tốc độ với 100 thiên thể. `npm run preview` phục vụ bản đã build.

## Tài liệu

- [Lộ trình](docs/ROADMAP.md) · [Kiến trúc](docs/TECHNICAL_DESIGN.md) · [Quy ước vật lý](docs/PHYSICS.md)
- [Hướng dẫn cho agent](AGENTS.md) · [Kế hoạch Phase 0](docs/superpowers/plans/2026-12-19-foundation.md)
- 9 skill từ [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) kèm [Apache 2.0](.agents/LICENSE) và [NOTICE](.agents/NOTICE), cùng 5 skill thiên văn riêng đã lưu trong `.agents/skills/`.

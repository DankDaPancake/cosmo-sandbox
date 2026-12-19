# Cosmo Sandbox

> **Experimental · Thử nghiệm giới hạn của Astra 6.3**
>
> Astra 6.3 có thể đi xa đến đâu khi xây dựng một trình mô phỏng hấp dẫn 3D trên web? Dự án này kiểm chứng từng bước, từ độ chính xác của quỹ đạo đến khả năng tương tác theo thời gian thực. Các kết quả mô phỏng chỉ phục vụ thử nghiệm và học tập.

Phòng thí nghiệm hấp dẫn 3D trên web. **Phase 5 · Universe Exploration · v0.5.6** mở ở trạng thái tạm dừng với Mặt Trời, tám hành tinh và Mặt Trăng. Cần trình duyệt hỗ trợ WebGL2.

**Ngôn ngữ:** Lần đầu mở, giao diện dùng **English**. Chọn **Tiếng Việt** ở góc trên bên phải để làm theo hướng dẫn bên dưới. Có thể đổi ngôn ngữ ngay khi mô phỏng đang chạy. Trình duyệt ghi nhớ lựa chọn trên thiết bị; nếu bộ nhớ bị chặn, lựa chọn chỉ có hiệu lực đến khi tải lại trang. Ô tìm kiếm nhận cả `Earth` và `trai dat`.

## Khám phá vũ trụ

1. Chọn **Cận cảnh** để quan sát Trái Đất. Nhấn **Bản đồ vũ trụ** hoặc thu nhỏ đến giới hạn của hệ. Đồng hồ tạm dừng. Kéo để xoay, dùng bánh xe, hai ngón tay hoặc nút **+ / −** để thay đổi cự ly. Các vòng trên bản đồ gần có bán kính 5, 10 và 15 năm ánh sáng.
2. Chọn **Proxima Centauri**, nhấn biểu tượng đánh dấu, rồi **Đến hệ**. Thử sửa vận tốc một hành tinh và nhấn **Chạy**. Mở lại bản đồ, nhập `trai dat`, chọn kết quả và nhấn **Đến hệ** để về Trái Đất. Nhấn **Esc** hoặc mũi tên quay lại nếu chỉ muốn đóng bản đồ.
3. Chọn **Thiên hà**, chọn vùng **Lam Vũ** rồi **Sao lân cận**. Mỗi vùng có bảy điểm đến. Có thể tìm tên hệ, số hạt giống của hệ hoặc tên thiên thể trong hệ đang mở và các hệ đã ghé. **Đặt lại** khôi phục điều kiện ban đầu của điểm đến hiện tại.
4. Mỗi hệ giữ thí nghiệm riêng trong bộ nhớ của trang. Dấu trang chỉ lưu địa chỉ hệ trên thiết bị. Trước khi tải lại trang, hãy lưu từng thí nghiệm cần giữ vào **Thư viện** hoặc xuất JSON. Mở mẫu hoặc nhập tệp sẽ thay thế thí nghiệm tại điểm đến đang mở.

Bản đồ minh họa 12 vùng trên một thiên hà xoắn ốc. Sáu sao lân cận dùng tên và khoảng cách tham khảo. Hướng, đặc tính sao, hành tinh và vệ tinh ngoài Hệ Mặt Trời đều là giả lập. Xem [dữ liệu bản đồ](docs/TECHNICAL_DESIGN.md) và [mô hình vật lý](docs/PHYSICS.md).

## Thử ngay trong Thư viện

- **Trái Đất ở 1 AU:** mở **Vật lý thiên văn**, xem nhiệt độ cân bằng rồi thay hệ số phản xạ trong **Chỉnh sửa**. Bật **Hiển thị → Vùng ôn hòa (một sao)**. Chọn Mặt Trời, tăng công suất phát sáng gấp bốn lần và quan sát hai biên dịch ra xa gấp đôi.
- **Va chạm hành tinh:** nhấn **Chạy** ở tốc độ 3 giờ/s, tạm dừng sau va chạm rồi chọn từng mảnh vỡ. Mở lại mẫu, tắt **Cho phép phá hủy** và chạy lại để so sánh với hợp nhất.
- **Xé vỡ thủy triều:** xem khoảng cách từ Mặt Trăng tới Trái Đất và giới hạn Roche trước khi chạy. Giảm khối lượng Trái Đất rồi thử lại từ cùng vị trí.
- **Hệ sao đôi:** quan sát hai sao quay quanh khối tâm. Ba mẫu còn lại đặt một hành tinh quanh **sao lùn trắng**, **sao neutron** hoặc **hố đen**. Có thể thêm từng loại từ **Thêm thiên thể**.

Các mẫu phá hủy bật sẵn phân mảnh. Mở lại mẫu trong Thư viện để lặp thí nghiệm. Nhiệt độ cân bằng, giới hạn Roche và hố đen đều có [giới hạn mô hình](docs/PHYSICS.md).

## Quan sát và lưu thí nghiệm

1. Chọn **Trái Đất → Cận cảnh**. Bật **Bay quanh** để camera di chuyển ngay cả khi tạm dừng. Chọn Sao Thổ để xem vành đai. Trong cận cảnh, kéo cả trên bề mặt để xoay camera. Nhấn **Góc nhìn ban đầu** để quay về vùng trong và kéo thả thiên thể.
2. Trong **Hiển thị**, thử tắt rồi bật khí quyển, mây, vành đai, Ngân Hà, hào quang và quầng sáng. Nhấn **Chạy** để thấy bề mặt tự quay theo thời gian mô phỏng. Xem [nguồn dữ liệu và giới hạn hình ảnh](docs/TECHNICAL_DESIGN.md).
3. Trong cảnh Hệ Mặt Trời, mở **Thư viện**, đặt tên và nhấn **Lưu hệ**. Chọn tên bản lưu để mở lại. Ngoài bảy thí nghiệm trên còn có Hệ Mặt Trời, các hành tinh trong, Trái Đất và Mặt Trăng. Lưu trước khi mở mẫu, đổi cảnh hoặc tải lại trang.
4. Bản lưu nằm trong IndexedDB của trình duyệt tại địa chỉ đang dùng. Xóa dữ liệu trang có thể làm mất bản lưu. Dùng **Xuất JSON** để sao lưu v2 hoặc chuyển máy; chọn **Nhập JSON** để khôi phục tệp v1 hoặc v2 (tối đa 1 MiB). Hệ mở lại ở trạng thái tạm dừng, với thời gian, tốc độ, thiên thể đang chọn và dữ liệu vật lý đã lưu. Camera, hiệu ứng, vệt cũ và dự báo không nằm trong tệp.

## Thử thay đổi Hệ Mặt Trời

1. Chọn **Toàn hệ** để thấy đến Sao Hải Vương. Nhấn vào thiên thể, nhãn hoặc chọn trong danh sách. **Lấy nét** đưa camera đến vị trí hiện tại, **Theo dõi** giữ thiên thể ở giữa khi chạy. Thử theo dõi Mặt Trăng.
2. Bật **Vectơ vận tốc**, chọn **Chỉnh sửa** để thay khối lượng, bán kính hoặc ba thành phần vận tốc. **Dự báo đường bay** tạm dừng và vẽ nét đứt từ bản sao của hệ. Đường elip mờ là quỹ đạo hai vật thể gần đúng; vệt đã đi lấy từ mô phỏng.
3. **Thêm thiên thể** từ thư viện rồi đặt vào cảnh. Kéo thân hành tinh để di chuyển, kéo nền để xoay. Thả vào tâm thiên thể khác rồi nhấn **Chạy** để thử hợp nhất. Có thể nhân bản, xóa hoặc **Đặt lại** để quay về J2000.

Trạng thái ban đầu lấy từ [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), lưu trong dự án. Sau thời điểm này, mô phỏng tính chuyển động bằng hấp dẫn Newton và Leapfrog KDK. Xem [nguồn và giới hạn](docs/PHYSICS.md).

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

`check` kiểm tra danh mục skill, tài liệu, Vitest, TypeScript và bản build. Cài Chromium một lần cho mỗi phiên bản Playwright cần dùng. Playwright tự chạy Vite trên `127.0.0.1:4183` và đóng khi xong. Chạy riêng `bench` để đo tốc độ với 100 thiên thể và khi xoay thiên hà. `npm run preview` phục vụ bản đã build.

## Tài liệu

- [Lộ trình](docs/ROADMAP.md) · [Kiến trúc](docs/TECHNICAL_DESIGN.md) · [Quy ước vật lý](docs/PHYSICS.md)
- [Hướng dẫn cho agent](AGENTS.md) · [Kế hoạch Phase 0](docs/superpowers/plans/2026-12-19-foundation.md)
- 9 skill từ [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) kèm [Apache 2.0](.agents/LICENSE) và [NOTICE](.agents/NOTICE), cùng 5 skill thiên văn riêng đã lưu trong `.agents/skills/`.

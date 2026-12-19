# Kiến trúc Cosmo Sandbox

## Hiện tại — Phase 5

Node.js 24, npm, Vite, TypeScript strict. `src/core/units.ts` chứa các hằng số và phép đổi đơn vị. Vitest chạy trong Node, Playwright kiểm tra các thao tác và phục hồi WebGL trên Chromium. Mỗi cảnh có một vòng lặp Three.js gọi `advance`, sau đó chiếu trạng thái sang cảnh. React đọc số liệu khoảng 10–12 lần/giây và cập nhật ngay khi nhận lệnh. Zustand chưa cần dùng ở quy mô này.

## Ranh giới hiện tại

| Thành phần | Trách nhiệm |
|---|---|
| `core/` | Đơn vị, hằng số và phép toán thuần |
| `physics/` | Trạng thái SI, lực cặp, bước KDK và chẩn đoán; không import DOM, Three.js, React hoặc Zustand |
| `simulation/` | Sở hữu trạng thái đang chạy, lịch sử và dự báo trên bản sao |
| `rendering/` | Một vòng vẽ Three.js WebGL2, camera và vệt quỹ đạo |
| `data/j2000.ts`, `data/catalog.ts` | Dữ kiện JPL, thiên thể đặc và mẫu mảnh vỡ |
| `main.tsx`, `Solar.tsx`, `AstroPanel.tsx`, `Library.tsx` | React cho lựa chọn, bảng thông tin, thư viện và lệnh |
| `storage.ts` | Giao dịch IndexedDB của thư viện |
| `data/atlas.ts`, `simulation/generate.ts`, `simulation/universe.ts` | Danh mục điểm đến, khởi tạo theo hạt giống, chuyển hệ và giữ thí nghiệm trong phiên |
| `rendering/atlasScene.ts`, `Navigator.tsx` | Camera bản đồ, tải vùng, chọn điểm, tìm kiếm và đánh dấu |

Thiên thể có `massKg`, `radiusM`, `positionM` và `velocityMps`. Vector gồm ba số theo [quy ước SI](PHYSICS.md). Đặt lại xóa phần dư thời gian và lịch sử.

**Hệ Mặt Trời:** `SolarLab` quản lý tối đa 100 thiên thể theo ID. `advanceSystem` xử lý tiếp cận và hợp nhất trên bản sao trước khi ghi cả bước. Vệt lấy mẫu mỗi 6 giờ, giữ 1.024 mẫu trên mỗi ID. Camera và lựa chọn chuyển sang ID còn lại khi hợp nhất. Số bước tối đa mỗi khung hình là `min(128, max(1, floor(12000/N²)))`. Khi quá tải, bỏ số bước nguyên vượt ngân sách và báo tốc độ thực tế của khung hình.

**The First Orbit:** thứ tự cố định là sao, Trái Đất, hành tinh B. Thời gian là `tick * H`. Vệt lấy mẫu mỗi 4 bước, lưu tối đa 2049 mẫu. Dự báo Trái Đất chạy tối đa một chu kỳ ước tính hoặc 4096 bước, cập nhật khi chỉnh hệ và sau mỗi 1024 bước.

**Tỷ lệ hiển thị:** lấy hiệu giữa vị trí và gốc nhìn trong binary64, ánh xạ `(x,y,z) → (x,z,−y)`, chia cho số mét mỗi đơn vị cảnh trước khi đưa lên GPU. Mặc định 1 đơn vị cảnh = 1 AU. Dùng chung gốc cho camera, ánh sáng và các điểm vệt. Bán kính hiển thị có thể phóng đại độc lập với bán kính thật. Giải phóng tài nguyên GPU và listener khi tháo view.

## Hiển thị và lưu trữ

**Nguồn:** `public/maps` chứa WebP 1.024 × 512. Dữ liệu đất liền từ [Natural Earth 1:110m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), [phạm vi công cộng](https://www.naturalearthdata.com/about/terms-of-use/). Các chi tiết địa hình, màu sắc, mây, vân khí và Ngân Hà do thuật toán tạo, chỉ mang tính minh họa. Muốn tạo lại, dùng Python với NumPy, SciPy và Pillow, chạy `python scripts/textures.py ne_110m_land.geojson` với tệp đã tải. Người chơi không cần Python.

`src/rendering/appearance.ts` dùng chung bản đồ màu sRGB, mặt nạ mây tuyến tính, lưới và vật liệu phụ trong một cảnh. Chu kỳ và độ nghiêng xấp xỉ theo [bảng thông số NASA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/); kinh tuyến ban đầu và hướng trục là quy ước đồ họa. Mây Trái Đất, viền khí quyển và vành đai chi tiết chỉ hiện khi bán kính trên màn hình lớn hơn 12 px. Lớp Ngân Hà dịch theo hướng nhìn, không biểu diễn tọa độ sao thực.

Đồ họa dùng tối đa hai nguồn mạnh nhất, chia cường độ theo công suất và không giảm theo khoảng cách để dễ quan sát. Nếu hệ không có sao, dùng nguồn sáng minh họa. Phép tính nhiệt trong `physics/astro.ts` dùng mọi nguồn và khoảng cách SI. Hào quang và quầng sáng dùng lớp cộng màu; quầng sáng làm mờ đĩa sao trước ở ba độ rộng. Không tính tán xạ vật lý, bóng che khuất hay độ sáng HDR toàn cảnh. Camera bay quanh dùng thời gian thực, tự quay bề mặt dùng thời gian mô phỏng.

**Phá hủy:** `simulation/experiments.ts` khởi tạo bảy mẫu lý tưởng hóa. `physics/collisions.ts` cấp ngân sách cục bộ cho `physics/fragments.ts`; chỉ sau khi cả bước hợp lệ mới ghi bộ đếm ID, lựa chọn và lịch sử. Dự báo dừng trước bước có sự kiện. Xem [công thức và giới hạn](PHYSICS.md).

**JSON v2:** trường `destruction` cho cả hệ; `luminosityW`, `albedo` và dấu `fractured` tùy chọn cho từng vật. Dùng ID mẫu 901–904 cho sao lùn trắng, sao neutron, hố đen và mảnh vỡ. Bộ đọc v1 chỉ nhận danh mục cũ, bổ sung thông số mặc định và tắt phá hủy. Các giá trị suy ra từ trạng thái hiện tại không lưu riêng.

**Lưu hệ:** `src/simulation/saves.ts` kiểm tra phiên bản, giới hạn số lượng, mẫu gốc, ID, đại lượng SI và đồng hồ trước khi thay toàn bộ hệ. `snapshot()` sao chép cả phần dư bước và bộ đếm ID. `restore()` tạm dừng, hủy theo dõi, xóa vệt và dự báo rồi ghi mẫu mới. Hệ con khởi tạo từ J2000 sau khi trừ vị trí và vận tốc khối tâm của nhóm. `src/storage.ts` lưu từng bản bằng khóa tăng tự động; xuất nhập JSON độc lập với IndexedDB.

## Dữ liệu bản đồ

`data/atlas.ts` dùng tên và khoảng cách làm tròn của sáu sao gần Mặt Trời, đối chiếu [bảng sao gần](https://en.wikipedia.org/wiki/List_of_nearest_stars). Hướng, độ cao, cấu trúc đĩa và 11 vùng xa là minh họa. Đặc tính sao và các hành tinh ngoài Hệ Mặt Trời do [bộ sinh thí nghiệm](PHYSICS.md) quyết định. Không dùng bản đồ này để xác định phương hướng quan sát trên trời.

Chỉ mục gồm 84 vị trí. `Universe` giữ một `SolarLab` và tối đa 83 ảnh trạng thái v2 trong bộ nhớ; chỉ tạo hành tinh khi đến. Khi chuyển hệ, lưu trạng thái cũ và khôi phục hệ mới ở chế độ tạm dừng. Vệt và dự báo được khởi tạo lại. Tên ngắn hợp lệ trong JSON v2 được giữ khi mở lại; mẫu vẫn quyết định vật liệu. Tệp chỉ chứa một thí nghiệm.

`atlasScene` dùng chung WebGLRenderer và vòng vẽ của `solarScene`. Bản đồ sao gần lấy hiệu với tâm vùng bằng năm ánh sáng trước khi chiếu; cảnh hành tinh tiếp tục dùng mét và AU. Khi thu nhỏ qua giới hạn, đổi sang cảnh vùng rồi thiên hà. Các mức có camera riêng với hiệu ứng chuyển cự ly; không nội suy vị trí vật lý qua khoảng liên sao. Bản đồ dừng tích phân và ẩn nhãn cục bộ. Đĩa gồm 52.000 điểm minh họa cùng bốn nhóm điểm có kích thước khác nhau cho lõi và tinh vân. Các nút trên bản đồ là điểm đến; sao nền chỉ làm cảnh. Dấu trang lưu ID hệ trong `localStorage`, dùng bộ nhớ tạm khi bị chặn.

## Ngôn ngữ giao diện

`src/i18n.ts` cung cấp tiếng Anh mặc định và tiếng Việt qua React Context. Khóa `cosmo.language` trong `localStorage` lưu `en` hoặc `vi`. Khi đổi ngôn ngữ, cảnh Three.js cập nhật nhãn tại chỗ và giữ nguyên camera, đồng hồ, trạng thái SI cùng các dấu trang. Tên trong danh mục và bản lưu JSON giữ nguyên; giao diện dịch tên dựng sẵn khi hiển thị. Bộ tìm kiếm dùng tên gốc và tên tiếng Anh. Sự kiện va chạm lưu loại sự kiện và hai tên để có thể đổi ngôn ngữ ngay khi thông báo đang hiện.

## Hiệu năng

**Phase 5:** `npm run bench` trên Chromium 161, i7-11800H, SwiftShader, canvas 958 × 576. Lần kiểm tra cuối với 100 thiên thể đạt 52,2 FPS (trung vị 16,7 ms, p95 33,3 ms, p99 33,4 ms). Xoay thiên hà đạt 33,2 FPS (trung vị 33,3 ms, p95 và p99 33,4 ms). Đây là phép đo trên trình kết xuất phần mềm, dưới mục tiêu 60 FPS. Không suy rộng sang GPU điện thoại.

**Phase 4:** cùng kịch bản 100 thiên thể bên dưới, hai lần đo đều đạt 54,5 FPS, trung vị 16,7 ms, p95 33,3 ms và p99 33,4 ms. Mẫu đo dùng chế độ hợp nhất mặc định, không đại diện cho chi phí khi nhiều vật đang tiếp cận gần.

**Phase 3:** với cùng cấu hình và kịch bản dưới đây, sau khi chuyển nền Ngân Hà từ lưới cầu sang lớp CSS, hai lần đo đạt 60,0 và 57,1 FPS. Lần cuối có trung vị 16,7 ms, p95 16,8 ms và p99 33,3 ms. Chỉ đo góc nhìn toàn hệ; cảnh cận có nhiều chi tiết hơn.

**Ngân sách:** mục tiêu 60 FPS với 100 thiên thể. Ghi máy, trình duyệt, kích thước canvas, bước vật lý, tốc độ và phân vị thời gian khung hình khi đo. Chỉ chuyển sang Worker, WebAssembly hoặc WebGPU khi số liệu cho thấy cần thiết.

**Đo ngày 19/12/2026:** `npm run bench` trên Windows, i7-11800H, Chromium 161.0.8219.4 chạy ẩn với SwiftShader, canvas 958 × 576. Cảnh toàn hệ gồm 10 vật thể ban đầu và 90 bản sao Sao Thủy nối tiếp, bước 3.600 giây, yêu cầu 1 ngày/s. Sau 10 khung hình khởi động, đo 100 khoảng `requestAnimationFrame` mỗi lần. Ba lần đo sau khi dùng chung lưới đơn giản cho bán kính hiển thị ≤ 12 px: 57,1 / 60,0 / 59,4 FPS; trung vị 16,7 ms, p95 16,7–16,8 ms, p99 16,8–33,3 ms. Đây là mẫu ngắn với vệt còn ngắn, chưa bảo đảm 60 FPS liên tục hoặc khi tăng tốc.

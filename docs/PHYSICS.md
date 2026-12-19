# Quy ước vật lý

## Nền tảng hiện tại

Lõi dùng `number` (IEEE 754 binary64), mét, giây, kilogram, radian; vận tốc m/s. Đặt hậu tố đơn vị trên dữ liệu qua ranh giới module. Khoảng cách vô hướng phải hữu hạn và không âm; thành phần vector có thể âm. Mọi chuyển đổi sang AU, ngày hoặc km/s phục vụ nhập và hiển thị.

| Hằng số | Giá trị dùng cho bài thử |
|---|---:|
| 1 AU | 149 597 870 700 m, chính xác |
| G | 6,67430 × 10⁻¹¹ m³ kg⁻¹ s⁻² |
| Khối lượng sao mẫu | 1,98847 × 10³⁰ kg |
| Khối lượng hành tinh mẫu | 5,9722 × 10²⁴ kg |

Tham khảo [JPL — đơn vị thiên văn](https://ssd.jpl.nasa.gov/astro_par.html) và [NIST — G](https://physics.nist.gov/cgi-bin/cuu/Value?bg). Hai khối lượng là giá trị xấp xỉ cho thí nghiệm, không dùng để tái dựng vị trí thực vào một ngày cụ thể. Khi nhập [Horizons](https://ssd.jpl.nasa.gov/horizons/), ghi rõ thời điểm, thang thời gian, tâm, hệ trục và đơn vị của mọi vật thể.

## Hệ Mặt Trời · Phase 2

`src/data/j2000.ts` lưu các số liệu từ [NASA/JPL Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html). Tra lần lượt `COMMAND` 10, 199, 299, 399, 301, 499, 599, 699, 799, 899 (tâm từng thiên thể). Dùng `EPHEM_TYPE=VECTORS`, `CENTER='500@0'` (khối tâm Hệ Mặt Trời), `TLIST=2451545.0` (01/01/2000 12:00 TDB), `REF_SYSTEM=ICRF`, `REF_PLANE=ECLIPTIC` (hoàng đạo J2000), `VEC_TABLE=2`, `VEC_CORR=NONE`, `OUT_UNITS=KM-S`. Nhân tọa độ và vận tốc với 1.000, tính khối lượng từ GM (km³/s²) × 10⁹ / G và lấy bán kính trung bình. Chỉ lưu dữ kiện số, không dùng hình ảnh của JPL. Vật liệu và nền sao được tạo tại máy.

- Dữ liệu JPL chỉ xác định trạng thái ban đầu. Hệ bỏ qua vệ tinh khác, tiểu hành tinh và hiệu chỉnh tương đối tính. Không dùng để tính lịch thiên văn chính xác. Khi thêm thiên thể, ước lượng vận tốc tiếp tuyến tròn trong mặt phẳng XY quanh vật nặng nhất.
- Mỗi bước 3.600 giây được chia nhỏ khi cần, giới hạn từng bước con ở 4% thời gian động lực và 4% thời gian đi hết khoảng cách tương đối ở đầu bước. Nếu cần hơn 1.024 bước con, hủy bước đang tính và tạm dừng. Chỉ ghi thời gian đã mô phỏng.
- Xử lý chồng lấn trước khi tính lực; tìm lần tiếp xúc sớm nhất trên từng đoạn trôi tuyến tính bằng bán kính thật. Hợp nhất mềm hoàn toàn: cộng khối lượng, cộng thể tích, lấy vị trí khối tâm và vận tốc bằng tổng động lượng chia tổng khối lượng. Giữ ID của vật nặng hơn. Động năng có thể giảm. Chưa có phân mảnh, nhiệt hay mô men quay.
- Dự báo trên bản sao với cùng bước tính, tối đa `min(720, floor(100000/N²))` giờ; dừng trước bước có va chạm hoặc lỗi. Chọn lại, sửa hoặc chạy sẽ xóa dự báo. Elip gần đúng dùng trạng thái tức thời và được làm mới sau mỗi ba ngày mô phỏng hoặc khi sửa hệ.

## Hiển thị và khôi phục · Phase 3

Viền khí quyển, mây, vành đai, tự quay và ánh sáng không tham gia tích phân hay tính tiếp xúc. Mở mẫu con sẽ trừ trạng thái khối tâm của các vật đã chọn ở J2000; chuyển động tương đối ban đầu được giữ nguyên. Tệp JSON lưu trạng thái SI của hệ, số bước nguyên và phần dư để chạy tiếp. [Chi tiết định dạng và lớp hình ảnh](TECHNICAL_DESIGN.md).

## Mô hình Phase 1

Hệ quán tính thuận tay phải, gốc tại khối tâm ban đầu, mặt phẳng XY, +Z hướng lên. Đặt `r = (1 AU, 0, 0)`, `μ = G(M+m)`, `v = (0, f√(μ/|r|), 0)`. Với cả vị trí và vận tốc tương đối, nhân `-m/(M+m)` cho sao và `M/(M+m)` cho hành tinh. Vận tốc tròn khoảng 29,78 km/s. Chu kỳ tham chiếu `T = 2π√(|r|³/μ)`.

- Tính từng cặp `i < j` một lần. Với `d = xj - xi`, cộng `G mj d / |d|³` vào gia tốc i, trừ `G mi d / |d|³` khỏi gia tốc j.
- Leapfrog KDK: cập nhật mọi vận tốc nửa bước, mọi vị trí một bước, tính lại gia tốc, cập nhật mọi vận tốc nửa bước còn lại. Xóa cache khi sửa hệ.
- Điều khiển tốc độ bằng số bước cố định. Chỉ cộng thời gian đã tính. Khi vượt ngân sách, báo tốc độ thực tế. Kiểm tra tiếp cận gần và quét va chạm dọc bước; dừng trước bước không an toàn cho đến khi hỗ trợ xử lý. Không chia cho khoảng cách bằng không.

### Giới hạn khi chạy trên web

Ứng dụng dùng bước cố định T/4096 theo chu kỳ tham chiếu ban đầu; tối đa 128 bước mỗi khung hình. Khi quá tải, bỏ số bước nguyên vượt ngân sách và chỉ cộng thời gian đã tính. Thanh tốc độ chỉ định số ngày mô phỏng mong muốn trên mỗi giây thực. Nếu thay khối lượng sao (0,25–3 M☉), vận tốc và vị trí hiện tại được giữ nguyên. Hành tinh B có 318 khối lượng Trái Đất và được thêm cách sao 1,55 AU theo hướng −X với vận tốc tròn tương đối theo −Y.

Kiểm tra khoảng cách gần nhất trên đoạn trôi tuyến tính của từng cặp. Dừng trước bước nếu hai bán kính chạm nhau, dịch chuyển tương đối vượt 5% khoảng cách gần nhất hoặc bước vượt 5% thời gian động lực `√(r³/μ)` tại đó. Đây là quy tắc phòng ngừa, chưa mô phỏng hợp nhất hay phân mảnh.

### Tiêu chí nghiệm thu và kết quả

Trong `tests/gravity.test.ts`, quỹ đạo tròn chuẩn cho sai số năng lượng tương đối cực đại khoảng `3,54 × 10⁻¹⁰`, phần dư động lượng chuẩn hóa khoảng `2,67 × 10⁻¹⁴`. Chạy `npx vitest run tests/gravity.test.ts --reporter verbose --silent=false` để xem số đo. Các giá trị này chỉ áp dụng cho hệ hai vật thể chuẩn.

1. Hệ cô lập `f = 1`, bước `h = T/1024`. Qua 102 400 bước (100 chu kỳ), lấy cực đại `|E(t)−E(0)|/|E(0)|` ở **mọi** bước, yêu cầu `< 10⁻⁴`. `E` là tổng động năng cộng thế năng `−G mi mj / rij` của từng cặp. Kiểm tra riêng sai lệch pha và hội tụ khi giảm một nửa bước.
2. Đo `|P(t)−P(0)| / Σ|pi(0)|` để tránh chia cho tổng động lượng ban đầu bằng 0. Tách khoảng đo khi người chơi sửa trạng thái. Va chạm hợp nhất cần bảo toàn khối lượng và động lượng, có thể mất động năng.
3. Tại `f = 0,8` phải có `e = 0,36`; `f = 1,5` cho năng lượng riêng dương và `e = 1,25`. Đây là kết quả giải tích của vận tốc tiếp tuyến.
4. Phát lại cùng lệnh theo chỉ số bước ở 30, 60, 144 FPS và các mức tăng tốc. So sánh trạng thái tại cùng số bước. Chạy lại từ đầu sau reset.

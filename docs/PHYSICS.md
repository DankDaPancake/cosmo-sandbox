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

## Đặc tả Phase 1 — chưa triển khai

Hệ quán tính thuận tay phải, gốc tại khối tâm ban đầu, mặt phẳng XY, +Z hướng lên. Đặt `r = (1 AU, 0, 0)`, `μ = G(M+m)`, `v = (0, f√(μ/|r|), 0)`. Với cả vị trí và vận tốc tương đối, nhân `-m/(M+m)` cho sao và `M/(M+m)` cho hành tinh. Vận tốc tròn khoảng 29,78 km/s. Chu kỳ tham chiếu `T = 2π√(|r|³/μ)`.

- Tính từng cặp `i < j` một lần. Với `d = xj - xi`, cộng `G mj d / |d|³` vào gia tốc i, trừ `G mi d / |d|³` khỏi gia tốc j.
- Leapfrog KDK: cập nhật mọi vận tốc nửa bước, mọi vị trí một bước, tính lại gia tốc, cập nhật mọi vận tốc nửa bước còn lại. Xóa cache khi sửa hệ.
- Điều khiển tốc độ bằng số bước cố định. Chỉ cộng thời gian đã tính. Khi vượt ngân sách, báo tốc độ thực tế. Kiểm tra tiếp cận gần và quét va chạm dọc bước; dừng trước bước không an toàn cho đến khi hỗ trợ xử lý. Không chia cho khoảng cách bằng không.

### Tiêu chí nghiệm thu dự kiến

1. Hệ cô lập `f = 1`, bước `h = T/1024`. Qua 102 400 bước (100 chu kỳ), lấy cực đại `|E(t)−E(0)|/|E(0)|` ở **mọi** bước, yêu cầu `< 10⁻⁴`. `E` là tổng động năng cộng thế năng `−G mi mj / rij` của từng cặp. Kiểm tra riêng sai lệch pha và hội tụ khi giảm một nửa bước.
2. Đo `|P(t)−P(0)| / Σ|pi(0)|` để tránh chia cho tổng động lượng ban đầu bằng 0. Tách khoảng đo khi người chơi sửa trạng thái. Va chạm hợp nhất cần bảo toàn khối lượng và động lượng, có thể mất động năng.
3. Tại `f = 0,8` phải có `e = 0,36`; `f = 1,5` cho năng lượng riêng dương và `e = 1,25`. Đây là kết quả giải tích của vận tốc tiếp tuyến.
4. Phát lại cùng lệnh theo chỉ số bước ở 30, 60, 144 FPS và các mức tăng tốc. So sánh trạng thái tại cùng số bước. Chạy lại từ đầu sau reset.

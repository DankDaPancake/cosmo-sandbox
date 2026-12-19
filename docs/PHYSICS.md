# Quy ước vật lý

## Nền tảng hiện tại

Lõi dùng `number` (IEEE 754 binary64), mét, giây, kilogram, radian; vận tốc m/s. Đặt hậu tố đơn vị trên dữ liệu qua ranh giới module. Khoảng cách vô hướng phải hữu hạn và không âm; thành phần vector có thể âm. Mọi chuyển đổi sang AU, ngày hoặc km/s phục vụ nhập và hiển thị.

| Hằng số | Giá trị dùng cho bài thử |
|---|---:|
| 1 AU | 149 597 870 700 m, chính xác |
| 1 năm ánh sáng | 9 460 730 472 580 800 m (299 792 458 m/s × 365,25 ngày Julius) |
| G | 6,67430 × 10⁻¹¹ m³ kg⁻¹ s⁻² |
| Khối lượng sao mẫu | 1,98847 × 10³⁰ kg |
| Khối lượng hành tinh mẫu | 5,9722 × 10²⁴ kg |

Tham khảo [JPL — đơn vị thiên văn](https://ssd.jpl.nasa.gov/astro_par.html) và [NIST — G](https://physics.nist.gov/cgi-bin/cuu/Value?bg). Hai khối lượng là giá trị xấp xỉ cho thí nghiệm, không dùng để tái dựng vị trí thực vào một ngày cụ thể. Khi nhập [Horizons](https://ssd.jpl.nasa.gov/horizons/), ghi rõ thời điểm, thang thời gian, tâm, hệ trục và đơn vị của mọi vật thể.

## Hệ sinh tự động · Phase 5

Mỗi điểm đến ngoài Hệ Mặt Trời dùng hạt giống nguyên 32 bit để tạo một sao từ 0,45 đến dưới 1,55 khối lượng Mặt Trời, 4–7 hành tinh và một vệ tinh quanh hành tinh thứ hai. Bán kính và công suất sao theo tỷ lệ khối lượng lũy thừa 0,8 và 3,5. Các hệ dùng lại mẫu bề mặt trong danh mục; khối lượng hành tinh nhân hệ số từ 0,6 đến dưới 1,5 và giữ mật độ. Các quan hệ này phục vụ thí nghiệm, không dự đoán thành phần hệ thật.

Khởi tạo từng quỹ đạo với vận tốc tương đối tiếp tuyến `√(G(M+m)/r)` trong mặt phẳng nghiêng ngẫu nhiên, cộng vận tốc vật chủ, rồi trừ vị trí và vận tốc khối tâm toàn hệ. Các vật khác gây nhiễu ngay khi chạy. `tests/universe.test.ts` kiểm tra bốn hạt giống trong 30 ngày, bước 3.600 s, số vật, quỹ đạo ban đầu của vệ tinh, sai số cơ năng tương đối cuối kỳ dưới 10⁻⁵ và chạy tiếp sau khi mở JSON. Chưa kiểm chứng ổn định dài hạn.

Trên bản đồ, các hệ có vị trí cố định. Không ghép lực hấp dẫn giữa các hệ, tiến hóa thiên hà hay tính thời gian bay vật lý. Chỉ trạng thái cục bộ của hệ đang mở tham gia tích phân.

## Vật lý thiên văn · Phase 4

**Đại lượng tức thời.** Với quả cầu khối lượng M, bán kính thật R: `V = 4πR³/3`, `ρ = M/V`, `g = GM/R²`, `v_thoát = √(2GM/R)`. Các phép đo này bỏ qua tự quay và ảnh hưởng của vật khác. Với hố đen, giao diện thay các đại lượng bề mặt bằng bán kính chân trời.

**Bức xạ.** Cộng `F = Σ Lᵢ/(4πdᵢ²)` từ mọi nguồn khác; khi chồng lấn lấy d tối thiểu bằng tổng bán kính. Với hệ số phản xạ A, công suất hấp thụ `P = πR²F(1−A)` và `T = [(P+L)/(4πR²σ)]^(1/4)` theo [Stefan–Boltzmann](https://physics.nist.gov/cgi-bin/cuu/Value?sigma), σ = 5,670374419 × 10⁻⁸ W m⁻² K⁻⁴. Mặt Trời dùng công suất danh định 3,828 × 10²⁶ W; có thể sửa độc lập với khối lượng. A mặc định 0,3 cho hành tinh, 0,12 cho Mặt Trăng. Trái Đất ở 1 AU nhận khoảng 1.361 W/m² và đạt 255 K. Đây là cân bằng tức thời, phát xạ đều, không có quán tính nhiệt, nhà kính, che khuất hay nhiệt nền. Vật không phát sáng và không nhận bức xạ cho 0 K trong mô hình. Vùng ôn hòa dùng ngưỡng minh họa 0,36–1,1 lần 1.361 W/m²; chưa thể kết luận khả năng duy trì sự sống. Chỉ vẽ vành trên mặt phẳng XY khi có đúng một nguồn.

**Thủy triều.** Chọn nguồn gây chênh gia tốc tâm–bề mặt lớn nhất `2GM_nguồn R/d³` trong các nguồn nặng ít nhất 10 lần vật đang xét, bỏ qua cặp đã tiếp xúc. Nếu không có nguồn đủ nặng, chỉ hiển thị chênh gia tốc mạnh nhất. Giới hạn Roche của vệ tinh chất lỏng `d_R = 2,44 R ∛(M_nguồn/M)` tính từ tâm nguồn. Đây là ước lượng cho vệ tinh nhỏ, bỏ qua độ bền và quay riêng. Khi bật phá hủy, xét tất cả vệ tinh đủ điều kiện `d < d_R` tại đầu mỗi bước con, ưu tiên ID nhỏ khi thiếu chỗ. Quy tắc này không mô phỏng biến dạng liên tục hay tiêu tán thủy triều.

**Phân mảnh.** Khi bật phá hủy, xét hai vật thường chưa vỡ với tổng khối lượng M, thể tích gộp tương ứng bán kính R. Nếu động năng riêng trong hệ khối tâm `Q = m₁m₂|Δv|²/(2M²)` vượt `3GM/(5R)`, tạo lõi 60% và bốn mảnh 10% cùng mật độ. Hai cặp đối xứng cách tâm 1,65R, tốc độ tương đối `√(2Q)`; khi xé do thủy triều dùng vận tốc thoát ban đầu. Đây là quy tắc minh họa. Giữ khối lượng, khối tâm và động lượng tuyến tính; không bảo toàn cơ năng hay mô men động lượng trong sự kiện. Lõi và mảnh không tự phân mảnh tiếp, vẫn chịu hấp dẫn và có thể hợp nhất. Nếu thiếu bốn chỗ sau khi gộp, thiếu ID hoặc mảnh nhỏ hơn 1 kg hay 1 m, va chạm chỉ hợp nhất và xé do thủy triều bị bỏ qua.

**Hệ sao.** Mẫu sao đôi dùng hai Mặt Trời cách nhau 0,5 AU, chia vị trí và vận tốc tròn tương đối theo khối tâm. Các mẫu thiên thể đặc dùng thông số minh họa cố định: sao lùn trắng 0,6 M☉, 8.500 km, 5 × 10²³ W; sao neutron 1,4 M☉, 12 km, 10²⁵ W; hố đen không quay 5 M☉, không phát sáng. Bán kính hố đen `2GM/c²` với c = 299.792.458 m/s, tính lại khi sửa khối lượng hoặc hợp nhất. Tiếp xúc vẫn xét tổng hai bán kính. Không mô phỏng thuyết tương đối, thấu kính, bồi tụ hay tiến hóa sao. Vành sáng chỉ đánh dấu hố đen. Gần thiên thể đặc, giới hạn bước con có thể làm mô phỏng tạm dừng.

Khi vật còn lại sau hợp nhất là sao neutron hoặc sao lùn trắng, mô hình giữ bán kính và công suất trước va chạm của nó. Mô hình chưa tính sự co nén, phát sáng do va chạm hay chuyển loại sao khi vượt ngưỡng khối lượng.

**Kiểm chứng ngày 19/12/2026.** Với `tests/experiments.test.ts`, kiểm tra từng bước 3.600 s của mẫu sao đôi trong 125 ngày (3.000 bước): sai số năng lượng tương đối cực đại 1,69 × 10⁻¹¹. Với `tests/destruction.test.ts`, sau mỗi bước của ngày đầu, sai số khối lượng tương đối cực đại 2,22 × 10⁻¹⁶ cho cả hai mẫu. Phần dư động lượng chuẩn hóa cực đại 4,03 × 10⁻¹⁶ khi Trái Đất và Sao Hỏa cách nhau 160.000 km, lao vào nhau ở 55 km/s; 1,25 × 10⁻¹⁵ khi Mặt Trăng khởi hành trên quỹ đạo tròn cách tâm Trái Đất 17.000 km. Các số đo được làm tròn; cơ năng có thể thay đổi mạnh trong hai mẫu phá hủy.

## Hệ Mặt Trời · Phase 2

`src/data/j2000.ts` lưu các số liệu từ [NASA/JPL Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html). Tra lần lượt `COMMAND` 10, 199, 299, 399, 301, 499, 599, 699, 799, 899 (tâm từng thiên thể). Dùng `EPHEM_TYPE=VECTORS`, `CENTER='500@0'` (khối tâm Hệ Mặt Trời), `TLIST=2451545.0` (01/01/2000 12:00 TDB), `REF_SYSTEM=ICRF`, `REF_PLANE=ECLIPTIC` (hoàng đạo J2000), `VEC_TABLE=2`, `VEC_CORR=NONE`, `OUT_UNITS=KM-S`. Nhân tọa độ và vận tốc với 1.000, tính khối lượng từ GM (km³/s²) × 10⁹ / G và lấy bán kính trung bình. Chỉ lưu dữ kiện số, không dùng hình ảnh của JPL. Vật liệu và nền sao được tạo tại máy.

- Dữ liệu JPL chỉ xác định trạng thái ban đầu. Hệ bỏ qua vệ tinh khác, tiểu hành tinh và hiệu chỉnh tương đối tính. Không dùng để tính lịch thiên văn chính xác. Khi thêm thiên thể, ước lượng vận tốc tiếp tuyến tròn trong mặt phẳng XY quanh vật nặng nhất.
- Mỗi bước 3.600 giây được chia nhỏ khi cần, giới hạn từng bước con ở 4% thời gian động lực và 4% thời gian đi hết khoảng cách tương đối ở đầu bước. Nếu cần hơn 1.024 bước con, hủy bước đang tính và tạm dừng. Chỉ ghi thời gian đã mô phỏng.
- Xử lý chồng lấn trước khi tính lực; tìm lần tiếp xúc sớm nhất trên từng đoạn trôi tuyến tính bằng bán kính thật. Mặc định hợp nhất mềm hoàn toàn: cộng khối lượng, cộng thể tích, lấy vị trí khối tâm và vận tốc bằng tổng động lượng chia tổng khối lượng. Giữ ID của vật nặng hơn, ưu tiên hố đen nếu có. Động năng có thể giảm. Xem ngoại lệ về hố đen và phân mảnh ở Phase 4.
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

# Cosmo Sandbox — Thiết kế sản phẩm

**Đã duyệt:** Web 3D ưu tiên desktop, trọng tâm là thí nghiệm hấp dẫn. **Mốc hiện tại:** Phase 5, Universe Exploration. [Lộ trình](ROADMAP.md) phân biệt mục tiêu với tính năng đã có.

## Trải nghiệm cốt lõi

Người chơi đặt một giả thuyết, thay đúng một thông số, chạy thời gian, quan sát rồi đặt lại để so sánh. Câu hỏi đầu tiên: *Điều gì xảy ra nếu một hành tinh đang quay tròn chạy nhanh hơn 50%?* Mỗi thí nghiệm dùng cùng trạng thái ban đầu để người chơi có thể lặp lại.

### Khám phá vũ trụ — v0.5.6

Từ Trái Đất, mở bản đồ sao gần rồi quan sát các nhánh thiên hà. Chọn một vùng, đánh dấu một hệ, đến đó để sửa vận tốc của hành tinh và chạy thử. Tìm Trái Đất để quay lại, sau đó dùng dấu đã lưu để tiếp tục thí nghiệm ở hệ kia trong cùng phiên. Các điểm đến ngoài Hệ Mặt Trời là [hệ minh họa tái tạo theo hạt giống](PHYSICS.md).

### Vật lý thiên văn — v0.4.6

So sánh cùng một va chạm khi bật và tắt phá hủy. Chọn mảnh vỡ để kiểm tra vận tốc và theo dõi đường bay. Trong mẫu thủy triều, dùng giới hạn Roche để dự đoán kết quả trước khi chạy. Đổi công suất của một sao để quan sát nhiệt độ cân bằng, sau đó thử hệ hai sao và các thiên thể đặc. [Kịch bản và thao tác](../README.md) · [Phạm vi xấp xỉ](PHYSICS.md).

### Quan sát và lưu thí nghiệm — v0.3.5

Quan sát Trái Đất ở cự ly gần, thay đổi góc nhìn để phân biệt mặt ngày với mặt đêm. Tắt từng lớp hình ảnh trong khi tạm dừng để thấy hiệu ứng của chúng ở cùng thời điểm. Lưu hệ trước khi sửa, chạy thử rồi mở lại để so sánh. Các mẫu cô lập giúp tách chuyển động của Mặt Trăng khỏi ảnh hưởng của Mặt Trời. [Cách thao tác](../README.md) · [Giới hạn mô hình hiển thị](TECHNICAL_DESIGN.md).

### Hệ Mặt Trời — v0.2.5

Chọn Trái Đất, quan sát quỹ đạo và dự báo trước khi sửa vận tốc. Thử chuyển sang Mặt Trăng để xem thay đổi khoảng cách khi chạy. Người chơi có thể kéo, thêm, nhân bản và xóa thiên thể. Khi kéo đè hai tâm, mô phỏng tạm dừng để người chơi có thể sửa trước khi quyết định chạy và hợp nhất. [Cách thử](../README.md) · [Mô hình và dữ liệu](PHYSICS.md).

### The First Orbit — lát cắt đầu tiên của v0.1

1. Mở hệ hai vật thể cô lập ở trạng thái tạm dừng. Một sao và một hành tinh cách nhau 1 AU. Vận tốc tương đối vuông góc với đường nối hai tâm.
2. Chọn vận tốc tiếp tuyến theo tỷ lệ của vận tốc tròn: **100%** cho quỹ đạo tròn, **80%** cho elip xuất phát tại viễn điểm, **150%** cho quỹ đạo thoát. Không gán sẵn hình dạng đường bay.
3. Chạy, tạm dừng, thay đổi tốc độ thời gian. Xoay và zoom để quan sát vệt đã đi. Phân biệt vệt lịch sử với quỹ đạo dự báo nếu thêm dự báo về sau.
4. Đặt lại cả thời gian, trạng thái và vệt cũ trước lần thử kế tiếp. Sau lát cắt này mới mở rộng sang chỉnh khối lượng và thêm thiên thể thứ ba.

## Nguyên tắc

- Kết quả do mô phỏng quyết định. Trình bày rõ đơn vị, mô hình xấp xỉ và giới hạn khi tăng tốc thời gian.
- Cho phép phóng đại hình ảnh của hành tinh để dễ chọn. Ghi nhãn chế độ và giữ bán kính va chạm theo giá trị vật lý.
- Thiết kế giao diện, nhận diện và tài nguyên riêng. Ghi nguồn, quyền sử dụng dữ liệu và texture trước khi đưa vào dự án.
- Khí hậu chi tiết, địa hình và động lực học toàn thiên hà nằm ngoài phạm vi hiện tại.

## Phạm vi Phase 0

Git cục bộ, 9 skill từ bộ GameDev, 5 skill riêng, hướng dẫn cho agent, bộ tài liệu này, môi trường Web 3D và kiểm thử quy ước vật lý. Bản khởi động chỉ cần chứng minh giao diện nạp được và quy ước có thể được kiểm tra. Mô phỏng tương tác thuộc Phase 1.

[Kiến trúc](TECHNICAL_DESIGN.md) · [Vật lý và nghiệm chuẩn](PHYSICS.md) · [Lộ trình](ROADMAP.md)

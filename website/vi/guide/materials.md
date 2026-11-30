# Vật liệu và bài thử

## Thư viện vật liệu

**File → Thư viện vật liệu…** lưu các thông số đã thử theo máy, đầu laser, vật liệu, độ dày và thao tác.

![Thư viện vật liệu](/img/guide/library-vi.webp)

- Mặc định chỉ hiện mẫu của máy và đầu laser đang dùng. Bỏ tích bộ lọc để xem tất cả.
- **Áp dụng cho một lớp:** trong cài đặt cắt của lớp, bấm **Lấy từ thư viện**, rồi **Áp dụng** ở một mẫu. Mẫu khắc ảnh chỉ áp được cho lớp ảnh, mẫu vector chỉ cho lớp vector.
- **Lưu:** **Lưu vào thư viện** trong cài đặt cắt, hoặc **Mẫu mới** trong thư viện. Có thể sửa, nhân bản và xóa mẫu.
- **Nhập / Xuất** chia sẻ thư viện dưới dạng file `.json`. Khi nhập, mẫu trùng id được cập nhật, mẫu mới được thêm vào.
- Thư viện có sẵn các mẫu khởi đầu cho Sculpfun S30 10W.

## Bảng thử vật liệu

**File → Bảng thử vật liệu…** tạo một lưới mà mỗi ô có tốc độ và công suất riêng.

![Bảng thử vật liệu](/img/guide/test-grid-vi.webp)

1. Chọn **Ô tô kín** (khắc) hoặc **Viền ô** (cắt và vạch).
2. Đặt khoảng tốc độ và số bước (cột), khoảng công suất và số bước (hàng), cỡ ô, khoảng cách và số lượt.
3. Khi tích **Khắc kèm giá trị tốc độ và công suất**, các con số được khắc trên một lớp công suất thấp riêng.
4. Bấm **Tạo**, chạy khung trên một mẩu vật liệu thừa rồi chạy.
5. Chọn ô đẹp nhất trên màn hình. Tab Đối tượng hiện **Thông số riêng** của ô đó; bấm **Lưu thành mẫu vật liệu**.

Các lớp thử được đặt trên cùng danh sách lớp nên chạy trước. Xóa chúng khi thử xong.

## Bù lệch quét

Khi khắc 2 chiều, đường đi sang trái và đường đi sang phải không khớp hẳn nhau, nên mép bị nhòe hoặc như bị đúp. Cách sửa:

1. **File → Bảng thử vật liệu…** → kiểu ô **Bù lệch quét (khắc 2 chiều)**.
2. Chạy bảng thử. Mỗi ô là một nhóm vạch dọc khắc cả hai chiều, với độ lệch khác nhau.
3. Soi bằng kính lúp. Ở mỗi cột tốc độ, chọn ô có mép vạch sắc nhất rồi bấm **Dùng độ lệch này cho tốc độ này**.

Độ lệch được lưu trong cài đặt máy và dùng cho mọi lần khắc 2 chiều.

## Bài thử khoảng dòng

**File → Bài thử khoảng dòng…** khắc một hàng ô vuông với khoảng dòng khác nhau, để tìm khoảng dòng nhỏ nhất mà vẫn tô đều trên vật liệu của bạn.

## Kerf

Trong cài đặt cắt của lớp Nét, bấm **Tính kerf từ một lần cắt thử**: cắt một hình vuông với kerf 0, đo bằng thước kẹp rồi nhập kích thước thiết kế và kích thước đo được. App sẽ tính kerf.

## Thông số khởi đầu cho laser diode 10 W

::: warning
Chỉ là điểm bắt đầu. Loại gỗ, keo và độ ẩm đều làm kết quả khác đi. Hãy thử trên mẩu thừa và kiểm tra lấy nét.
:::

| Việc | Chế độ | Tốc độ (mm/ph) | Công suất | Số lượt |
|---|---|---|---|---|
| Cắt ván ép hoặc MDF 3 mm | Nét | 300–400 | 100 % | 1–2 |
| Cắt ván ép 5 mm | Nét | 250–300 | 100 % | 2–3 |
| Cắt bìa carton 2 mm | Nét | 1000–1500 | 80 % | 1 |
| Vạch nét trên gỗ | Nét | 3000 | 25–35 % | 1 |
| Khắc tô chữ trên gỗ | Tô | 4000–6000 | 30–45 % | 1 |
| Khắc ảnh trên gỗ | Ảnh (Jarvis) | 3000 | 20–30 % | 1 |

::: tip Ván ép cắt chỗ đứt chỗ không?
Ván ép thường có túi keo và chỗ rỗng. Thử nhiều lượt hơn với tốc độ cao hơn một chút (ví dụ 400 mm/ph × 3), lấy nét sâu vào vật liệu khoảng 1 mm, luôn bật thổi khí và lau sạch thấu kính.
:::

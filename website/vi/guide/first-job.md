# Lần khắc đầu tiên

Ví dụ này cắt và khắc một chiếc đế lót ly từ ván ép 3 mm. Lần đầu mất khoảng mười phút.

![Màn hình làm việc](/img/guide/workspace-vi.webp)

## 1. Kết nối máy

1. Cắm cáp USB và bật máy laser.
2. Ở cột bên phải, mở tab **Laser**. Chọn cổng COM, giữ **115200**, rồi bấm **Kết nối**.
3. Góc dưới bên phải hiện `Idle` là máy đã sẵn sàng. Nếu hiện `Alarm`, chọn **Laser → Mở khóa $X** (hoặc **Homing** nếu máy có công tắc hành trình).

Ngay sau khi kết nối, app đọc cài đặt của bo mạch. Trước mỗi lần chạy, app sẽ cảnh báo nếu laser mode đang tắt (`$32=0`) hoặc S max không khớp `$30`.

## 2. Đưa hình lên bàn máy

- **Nhập file** bằng **File → Nhập file…** (Ctrl+I), hoặc kéo file SVG, DXF, PDF, ảnh từ Explorer thả vào cửa sổ.
- Hoặc tự vẽ: chọn công cụ **Elip / hình tròn** (E), giữ Shift và kéo một hình tròn 90 mm. Sau đó thêm chữ bằng công cụ **Chữ** (T).

Mỗi màu trong bản thiết kế là một **lớp**. Các lớp mặc định là *Khắc ảnh*, *Khắc tô*, *Khắc nét* và *Cắt*. Muốn đưa một hình sang lớp khác, chọn hình rồi bấm một màu ở thanh màu phía dưới.

## 3. Đặt tốc độ và công suất

Nhấp đúp một lớp trong tab **Lớp** để mở **Cài đặt cắt**. Thông số khởi đầu cho máy laser diode 10 W:

| Lớp | Chế độ | Tốc độ | Công suất | Số lượt |
|---|---|---|---|---|
| Khắc tô (chữ) | Tô | 6000 mm/ph | 40 % | 1 |
| Khắc nét (đường mảnh) | Nét | 3000 mm/ph | 30 % | 1 |
| Cắt ván ép 3 mm | Nét | 300 mm/ph | 100 % | 1–2 |

Các lớp chạy từ trên xuống, nên phần khắc xong trước rồi đế lót ly mới được cắt rời. Với vật liệu của bạn, hãy chạy [bảng thử vật liệu](./materials#bang-thu-vat-lieu) một lần.

## 4. Chọn vị trí chạy

Trong tab **Laser**, mục **Bắt đầu từ** quyết định hình nằm ở đâu trên bàn máy:

- **Theo gốc làm việc**: đúng vị trí trên màn hình, tính từ gốc tọa độ.
- **Từ vị trí đầu laser hiện tại**: quanh đầu laser, theo một trong 9 điểm neo.
- **Gốc người dùng**: quanh một điểm bạn đã lưu trước.

Xem chi tiết ở [Chạy job](./running#hinh-chay-o-đau).

## 5. Lấy nét, chạy khung, bắt đầu

1. Lấy nét laser trên bề mặt vật liệu (theo cách lấy nét của máy bạn).
2. Bấm **Chạy khung**. Đầu laser chạy quanh viền job bằng tia mờ. Xê dịch vật liệu cho đến khi đúng chỗ.
3. Đeo kính bảo hộ rồi bấm **Bắt đầu**. App kiểm tra máy trước và hỏi xác nhận.

Khi đang chạy, bạn có thể **Tạm dừng** hoặc bấm **DỪNG**. DỪNG giữ đầu laser lại trước rồi mới reset bo mạch, nên không mất vị trí. Sau đó có thể đưa đầu laser về chỗ bắt đầu, hoặc chạy tiếp job từ chỗ đã dừng.

::: tip Xem trước đã
**Xem → Cửa sổ xem trước…** (Alt+P) phát lại toàn bộ đường chạy kèm thời gian ước tính, giúp phát hiện thứ tự lớp sai trước khi phí vật liệu.
:::

# Cài đặt máy

Mở cài đặt máy bằng **Laser → Cài đặt máy…** hoặc nút ⚙ trên thanh công cụ.

![Cài đặt máy](/img/guide/machine-vi.webp)

## Nhiều máy

Hàng đầu tiên của hộp thoại chứa các hồ sơ máy:

- **Danh sách máy**: chuyển sang máy khác. Cũng có thể chuyển nhanh ở **Laser → Máy: …**.
- **＋ Thêm máy…** mở [trình cài đặt máy](./#_3-mo-app-lan-đau): chọn dòng máy trong danh sách hoặc tự nhập kích thước.
- **🗑** xóa hồ sơ đang chọn (luôn giữ lại ít nhất một máy).
- **⇩ Đọc từ máy** (khi đã kết nối) lấy vùng làm việc (`$130`/`$131`), S max (`$30`) và tốc độ G0 (`$110`/`$111`) từ GRBL. Nếu laser mode đang tắt, app đề nghị bật (`$32=1`).

Không đổi được máy khi đang chạy job. Thư viện vật liệu lọc mẫu theo tên máy và đầu laser, nên mỗi máy thấy thông số của riêng nó.

## Máy

| Mục | Tác dụng |
|---|---|
| Máy, Đầu laser | Tên, dùng để lọc thư viện vật liệu. |
| Bàn máy W×H | Vùng làm việc. Job vượt ra ngoài sẽ bị từ chối. |
| S max ($30) | Phải bằng `$30` của bo mạch (thường là 1000). App kiểm tra trước mỗi lần chạy. |
| Thổi khí (M8/M9) | Bật tắt bơm khí bằng M8/M9. Bỏ chọn nếu firmware không nhận M8. Khi bật, mỗi lớp tự chọn có thổi khí hay không. |
| Tốc độ di chuyển G0 | Dùng để ước tính thời gian. Tự đọc từ `$110`/`$111` khi kết nối. |
| Tự Home khi kết nối | Gửi `$H` sau khi kết nối. Chỉ dùng cho máy có công tắc hành trình (`$22=1`). |

## Chạy khung và tia định vị

| Mục | Tác dụng |
|---|---|
| Tốc độ chạy khung | Tốc độ đầu laser chạy quanh khung. |
| Công suất khung | Công suất tia mờ khi chạy khung (1 % thấy chấm sáng mà không cháy). Nút ☀ cạnh **Chạy khung** đổi giữa tia mờ và tắt laser. |
| Công suất Fire | Công suất tia định vị (nút **Bắn tia** trong tab Di chuyển). |
| Fire tự tắt sau | Tia định vị tự tắt sau số giây này (10–300). |

## Khắc: bù lệch quét

Khi khắc 2 chiều, vết cháy trễ một chút so với đầu laser, nên mép của đường đi sang trái và đường đi sang phải không khớp nhau. Đo một lần bằng **File → Bảng thử vật liệu… → Bù lệch quét**, rồi lưu ô sắc nét nhất của mỗi tốc độ. Bảng ở đây liệt kê các độ lệch đã lưu. Xem [Vật liệu và bài thử](./materials#bu-lech-quet).

## Rotary

Cho cốc và chai. Xem [Rotary và công cụ đặc biệt](./rotary).

## Đầu và cuối job, danh sách kiểm tra

- **G-code đầu job / G-code cuối job** được gửi ở đầu và cuối mỗi job, ví dụ để bật quạt hút.
- **Danh sách kiểm tra trước khi chạy**: mỗi dòng một mục (đã đeo kính, đã bật khí, đã đóng nắp…). Phải tích đủ mới chạy được. Để trống nếu không cần.

## Cài đặt GRBL

**Laser → Cài đặt GRBL ($$)…** liệt kê mọi cài đặt của bo mạch kèm giải thích dễ hiểu, và cho sửa trực tiếp. Những mục quan trọng nhất với máy laser:

| Cài đặt | Nên là |
|---|---|
| `$32` laser mode | `1` |
| `$30` tốc độ spindle tối đa | bằng S max trong app |
| `$130`, `$131` hành trình tối đa | vùng làm việc thật, tính bằng mm |
| `$22` homing | `1` chỉ khi máy có công tắc hành trình |

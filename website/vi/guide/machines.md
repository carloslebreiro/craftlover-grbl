# Máy được hỗ trợ

CraftLover GRBL điều khiển các bo **GRBL 1.1** qua cổng USB (bo grblHAL cũng sẽ chạy được). Như vậy là gần hết các máy laser diode khung mở. Trình cài đặt có sẵn các máy sau:

| Hãng | Dòng máy | Đầu laser | Vùng làm việc (mm) |
|---|---|---|---|
| Sculpfun | S9 | 5.5W | 410 × 400 |
| Sculpfun | S10 | 10W | 410 × 400 |
| Sculpfun | S30 | 10W, 5W | 410 × 400 |
| Sculpfun | S30 Pro | 10W | 410 × 400 |
| Sculpfun | S30 Pro Max | 20W | 410 × 400 |
| Sculpfun | S30 Ultra | 33W, 22W, 11W | 600 × 600 |
| Ortur | Laser Master 2 Pro | 10W, 5.5W | 400 × 430 |
| Ortur | Laser Master 3 | 10W | 400 × 380 |
| Ortur | Aufero Laser 2 | 10W, 5W | 390 × 390 |
| Atomstack | A5 Pro | 5W | 410 × 400 |
| Atomstack | A10 Pro | 10W | 410 × 400 |
| Atomstack | A20 Pro | 20W | 400 × 400 |
| Atomstack | S20 Pro | 20W | 400 × 400 |
| Atomstack | X20 Pro | 20W | 400 × 400 |
| Creality | Falcon (CR-Laser) | 5W, 10W | 400 × 415 |
| Creality | Falcon2 | 22W, 12W | 400 × 415 |
| Longer | Ray5 | 10W, 5W, 20W | 400 × 400 |
| Two Trees | TTS-55 | 5.5W | 300 × 300 |
| Two Trees | TTS-10 Pro | 10W | 300 × 300 |
| Comgrow | Z1 | 10W, 5W | 410 × 400 |
| xTool | D1 Pro | 10W, 20W, 5W | 430 × 390 |
| CNC | 3018 + laser | 5.5W | 300 × 180 |

Vùng làm việc là số hãng công bố và có thể khác giữa các phiên bản. Kết nối máy rồi bấm **Đọc từ máy** trong Cài đặt máy để lấy số thật từ GRBL (`$130`, `$131`).

## Máy không có trong danh sách?

Chọn **Máy khác (GRBL)** trong trình cài đặt rồi nhập vùng làm việc. Máy nào nói chuyện bằng GRBL 1.1 qua cổng serial đều dùng được, miễn là:

- **Laser mode đang bật** (`$32=1`). App kiểm tra trước mỗi lần chạy và có thể bật giúp bạn.
- **S max** trong app khớp với `$30` của bo mạch (thường là 1000).

Biết một dòng máy nên có trong danh sách? [Báo cho chúng tôi](https://github.com/craft-lover-lab/craftlover-grbl/issues) tên máy và vùng làm việc.

::: warning Không hỗ trợ
Các máy dùng firmware đóng riêng, không nói GRBL (ví dụ Glowforge, hoặc máy xTool chỉ chạy qua xTool Creative Space) thì app không điều khiển được.
:::

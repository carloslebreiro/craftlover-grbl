# Chữ, mã QR và số serial

## Chữ

Chọn công cụ **Chữ** (T) và nhấp lên bàn máy. Trong hộp thoại:

- **Font**: mọi font đã cài trên Windows, hoặc một **phông một nét** (khắc nhanh). Phông một nét được đốt thành một nét mỗi đường: đặt chúng vào lớp *Nét* (khắc nét), không phải lớp *Tô*.
- **Cỡ chữ** tính bằng mm, **căn lề** và **lớp**.
- **Hàn chữ**: các chữ chồng lên nhau (font viết tay) thành một đường viền, để chỗ nối không bị cắt hay khắc hai lần.

Muốn sửa chữ sau này, nhấp đúp vào chữ trên vùng vẽ, hoặc bấm **Sửa chữ** ở tab Đối tượng.

## Chữ theo đường

1. Chọn một đối tượng chữ và một hình, ví dụ hình tròn.
2. Chọn **Công cụ → Chữ theo đường…**
3. Chỉnh vị trí trên đường (%), khoảng cách tới đường, và phía đặt chữ.

Ctrl+Z để quay lại chữ thẳng.

## Mã QR

**Công cụ → Mã QR…** tạo mã QR từ đường link, đoạn chữ, số điện thoại hoặc thông tin WiFi (`WIFI:T:WPA;S:tên;P:mật-khẩu;;`).

- Đặt mã vào lớp **Tô**.
- Ô nhỏ hơn khoảng 0,5 mm khó quét. Hãy làm mã to hơn hoặc giảm mức sửa lỗi.
- **Đảo màu** khắc các ô sáng, cho vật liệu sáng màu lên khi khắc (đá slate, nhôm anod đen, bề mặt sơn).
- Luôn quét thử sản phẩm thật bằng điện thoại.

## Số serial, ngày tháng và tên từ danh sách

**Công cụ → Chữ biến đổi…** điền giá trị vào các chỗ giữ chỗ trong mọi chữ hoặc mã QR:

| Chỗ giữ chỗ | Trở thành |
|---|---|
| `{serial}` | Số serial (giá trị bắt đầu, bước tăng và số chữ số chỉnh trong hộp thoại) |
| `{date}` | Ngày hôm nay |
| `{time}` | Giờ hiện tại |
| `{csv:Ten}` | Cột *Ten* của dòng hiện tại trong file CSV |

1. Viết chỗ giữ chỗ vào chữ, ví dụ `Số {serial}` hoặc `{csv:Ten}`.
2. Trong **Chữ biến đổi…**, đặt số serial hoặc nạp file CSV. Dòng đầu của file phải là tên các cột.
3. Tích **Sau mỗi job chạy xong: tăng số serial và sang dòng kế tiếp**.

Kết hợp với **Số lần chạy** trong tab Laser (xem [Chạy job](./running#chay-mot-job-nhieu-lan)), bạn có thể khắc cả danh sách bảng tên liên tiếp.

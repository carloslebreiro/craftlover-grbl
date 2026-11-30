# Màn hình làm việc

![Màn hình làm việc](/img/guide/workspace-vi.webp)

| Vùng | Có gì |
|---|---|
| Thanh menu | File, Sửa, Sắp xếp, Công cụ, Xem, Laser, Trợ giúp. |
| Thanh công cụ | Mới, mở, lưu, nhập file, hoàn tác/làm lại, *Xem đường chạy*, cài đặt máy, xuất G-code, cửa sổ xem trước, **Chạy khung**, **Bắt đầu**, **DỪNG**. |
| Thanh công cụ trái | Các công cụ vẽ và chỉnh hình. |
| Thanh thuộc tính | Vị trí, kích thước, xoay, lật, căn chỉnh và sắp xếp cho vùng đang chọn. |
| Vùng vẽ | Bàn máy với lưới 10 mm. X0 Y0 là góc dưới bên trái. |
| Thanh màu | Các màu ở dưới cùng: bấm một màu để đưa vùng chọn sang lớp đó. **T1** và **T2** là lớp công cụ, không bao giờ gửi ra máy. |
| Cột phải | Trên: tab **Lớp** và **Đối tượng**. Dưới: tab **Laser**, **Di chuyển** và **Console**. Kéo thanh ngăn giữa để đổi kích thước. |
| Thanh trạng thái | Vị trí đầu laser, kích thước vùng chọn, trạng thái máy. |

## Công cụ

| Công cụ | Phím | Cách dùng |
|---|---|---|
| Chọn | V, Esc | Nhấp để chọn, Shift/Ctrl+nhấp để thêm hoặc bớt. Kéo trái→phải chọn hình nằm trọn trong khung; kéo phải→trái chọn mọi hình chạm khung. |
| Sửa nút | N | Kéo nút để di chuyển, Delete xóa nút, nhấp đúp lên đường để thêm nút. |
| Vẽ đường (bút) | L | Nhấp để thêm điểm; nhấp đúp hoặc Enter để kết thúc; nhấp vào điểm đầu để khép kín. Shift: bước 15°. Backspace: xóa điểm cuối. |
| Hình chữ nhật | R | Kéo để vẽ. Shift: hình vuông. Ctrl: vẽ từ tâm. Bo góc chỉnh ở tab Đối tượng. |
| Elip / hình tròn | E | Kéo để vẽ. Shift: hình tròn. Ctrl: vẽ từ tâm. |
| Đa giác đều | P | Kéo từ tâm ra ngoài. Số cạnh chỉnh trên thanh công cụ. |
| Ngôi sao | | Số cánh trên thanh công cụ, độ lõi ở tab Đối tượng. |
| Chữ | T | Nhấp vào chỗ muốn đặt chữ. Xem [Chữ, mã QR và số serial](./text). |
| Cắt tỉa | Ctrl+K | Nhấp vào một đoạn đường để xóa nó tới các điểm giao gần nhất. |
| Đo | Alt+M | Kéo để đo khoảng cách và góc. |

## Di chuyển và đổi kích thước

- **Tay nắm:** 8 ô vuông quanh vùng chọn để đổi kích thước (góc giữ tỉ lệ, giữ Shift để kéo tự do); tay nắm tròn phía trên để xoay (Shift: bước 15°).
- **Thanh thuộc tính:** chọn điểm tham chiếu trong lưới 9 chấm, rồi gõ X, Y, rộng, cao. 🔒 giữ tỉ lệ.
- **Phím mũi tên** dịch vùng chọn 1 mm, Shift+mũi tên 10 mm.
- **Bắt điểm:** điểm tự bắt vào lưới 0,5 mm, và vào các hình khác nếu bật **Xem → Bắt điểm vào hình**. Giữ **Alt** để tắt bắt điểm.
- **Khóa** một hình (chuột phải) để không lỡ tay di chuyển hay xóa nó.

## Xem

| Thao tác | Cách làm |
|---|---|
| Phóng to/thu nhỏ tại con trỏ | Lăn chuột |
| Kéo màn hình | Kéo chuột giữa hoặc chuột phải, hoặc Space + kéo |
| Toàn bộ bàn máy | Ctrl+0 |
| Phóng tới vùng chọn (hoặc mọi hình) | F |
| Dạng khung dây | **Xem → Dạng khung dây**: chỉ vẽ viền, nhanh hơn khi có ảnh lớn |
| Xem đường chạy | Alt+Shift+P hiện đường cắt và đường di chuyển ngay trên vùng vẽ, thời gian ước tính hiện trên thanh công cụ |

## Dự án

- **File → Lưu** (Ctrl+S) lưu mọi thứ, cả ảnh, vào một file dự án `.lzr`. **Dự án gần đây** liệt kê mười file mới nhất.
- App tự lưu một bản sao vài giây một lần. Nếu app bị tắt đột ngột, lần mở sau app sẽ hỏi có khôi phục bản đó không.
- Mỗi hộp thoại Mở và Lưu mở sẵn thư mục bạn dùng lần trước cho loại file đó.
- Có thể kéo file dự án `.lzr` hoặc file G-code thả vào cửa sổ để mở.

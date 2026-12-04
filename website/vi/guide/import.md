# Nhập file

Dùng **File → Nhập file…** (Ctrl+I), hoặc kéo file từ Explorer thả vào cửa sổ. Có thể nhập nhiều file cùng lúc.

| Định dạng | Kết quả |
|---|---|
| SVG | Đường vector đúng kích thước thật (theo đơn vị mm, in, pt hoặc px). Mỗi màu nét hoặc màu tô thành một lớp riêng. File có nhiều món được tách ra: mỗi viền và phần khắc bên trong nó thành một nhóm, nên mỗi món di chuyển như một khối. Chữ trong SVG phải chuyển thành đường trước (*Object to Path* trong Inkscape). |
| DXF | Line, polyline (có cung), circle, arc, ellipse, spline và block. Đơn vị đọc từ file (`$INSUNITS`) và đổi sang mm. Các đoạn thẳng rời chạm nhau được nối thành hình kín. Mỗi màu DXF thành một lớp. Chữ và hatch bị bỏ qua và được liệt kê trong console. |
| PDF, AI | Đường vector để cắt. Các hình trắng hoàn toàn (nền trang) bị bỏ. Nếu trang có chữ hoặc ảnh, app thêm một bản ảnh để khắc. |
| EPS | Chuyển sang PDF bằng Ghostscript (cài bản 64-bit), rồi xử lý như PDF. |
| PNG, JPG, BMP, GIF, WEBP | Ảnh để khắc. Vùng trong suốt thành màu trắng, và lề trắng quanh ảnh được tự cắt bỏ. |

::: tip Chữ trong file PDF hoặc SVG
Nếu chữ trong file không cắt được, hãy chuyển chữ thành đường viền trong phần mềm thiết kế (*Create Outlines* trong Illustrator, *Convert to curves* trong CorelDRAW, *Object to Path* trong Inkscape) rồi xuất lại.
:::

## Dò viền ảnh

Biến hình vẽ đen trắng thành đường cắt:

1. Chọn ảnh.
2. Ở tab **Đối tượng**, chỉnh **Ngưỡng** và **Làm mượt**.
3. Bấm **Dò viền**. Một bản vector được đặt lên trên ảnh.

Dò viền có thể để lại các chấm nhỏ. **Sửa → Chọn hình nhỏ hơn…** chọn hết chúng để xóa một lần.

## Dọn bản vẽ nhập vào

| Lệnh | Dùng khi |
|---|---|
| **Sắp xếp → Nối đường hở** | Nối các đầu đường gần chạm nhau, để hình tô hoặc cắt được gọn. |
| **Sắp xếp → Xóa nét trùng** | Xóa các nét nằm chồng khít lên nhau (hay gặp ở file DXF), để không bị cắt hai lần. |
| **Sửa → Chọn nét hở** | Tìm các đường chưa khép kín, loại không tô được. |
| **Sắp xếp → Rã nhóm** (Ctrl+U) | Bỏ nhóm; đối tượng không nằm trong nhóm thì được tách thành các hình riêng. |
| **Sắp xếp → Tách rời** (Alt+B) | Mỗi đường viền thành một đối tượng riêng, kể cả các lỗ. |

## Xuất file

- **File → Xuất SVG…** và **Xuất DXF…** lưu bản thiết kế cho phần mềm khác.
- **File → Lưu ảnh đã xử lý…** lưu ảnh đúng như sẽ khắc (sau khi xử lý chấm).
- **File → Lưu G-code…** lưu job để chạy bằng phần mềm khác hoặc từ thẻ SD.

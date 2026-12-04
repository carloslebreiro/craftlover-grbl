# Lớp và cài đặt cắt

Mỗi màu trong bản thiết kế là một lớp với thông số riêng. Tab **Lớp** liệt kê chúng:

- Các lớp chạy **từ trên xuống dưới**. Kéo một dòng để đổi thứ tự. Để lớp cắt viền ngoài chạy cuối, để chi tiết không bị xê dịch khi đang khắc.
- **Xuất**: bỏ tích để bỏ qua lớp (Bắt đầu, Chạy khung và Lưu G-code đều bỏ qua nó).
- **Hiện**: ẩn lớp trên vùng vẽ. Lớp ẩn vẫn chạy nếu cột Xuất đang tích.
- **Khí**: thổi khí cho lớp này (cần bật *Thổi khí (M8/M9)* trong cài đặt máy).
- Nhấp một dòng để chọn làm lớp hiện tại (hình mới vẽ sẽ vào đó). Nhấp đúp để mở **Cài đặt cắt**. Chuột phải để có thêm lựa chọn: chép và dán thông số, chọn các đối tượng của lớp, chỉ xuất lớp này…
- **＋** thêm lớp. **Mặc định** đặt lại bốn lớp mặc định.

![Cài đặt cắt](/img/guide/cut-settings-vi.webp)

## Chế độ

| Chế độ | Dùng cho |
|---|---|
| **Nét** (cắt / vạch theo nét) | Laser chạy theo đường viền. Để cắt đứt và vạch đường mảnh. |
| **Tô** (khắc tô kín vector) | Bên trong hình kín được khắc từng dòng. Cho chữ và logo. |
| **Ảnh** | Ảnh được khắc từng chấm. Xem [Khắc ảnh](./images). |

## Thông số chung

| Mục | Ý nghĩa |
|---|---|
| Tốc độ (mm/ph) | Chậm hơn thì cháy sâu hơn. |
| Công suất (%) | Phần trăm của S max. |
| Số lượt | Số lần lớp được chạy. Vật liệu dày cần nhiều lượt hơn. |
| Thổi khí | Bật bơm khí cho lớp này. |
| Công suất không đổi (M3) | Tắt (mặc định): công suất động M4, laser yếu đi khi đầu laser chạy chậm lại ở góc. Bật: đủ công suất cả ở góc. Một số máy diode cắt đều hơn với M3. |

## Lớp Nét (cắt)

| Mục | Ý nghĩa |
|---|---|
| Kerf (mm) | Độ rộng tia. Đường cắt kín được bù một nửa giá trị này, nên chi tiết ra đúng kích thước. Nút **Tính kerf từ một lần cắt thử** tính kerf từ chi tiết đo được. |
| Tab giữ chi tiết | Các đoạn nhỏ không cắt trên mỗi hình, để chi tiết còn dính vào tấm cho tới khi bạn bẻ ra. |
| Lead-in | Đường cắt kín bắt đầu cách xa một đoạn về phía phần bỏ, để vết đâm không nằm trên mép thành phẩm. |
| Cắt lố | Đường cắt kín chạy quá điểm bắt đầu một đoạn, để đầu và cuối gặp nhau gọn gàng. |
| Đục lỗ | Cắt nét đứt (cắt, bỏ, cắt…) cho đường xé và đường gấp. |

## Lớp Tô và lớp Ảnh (khắc)

| Mục | Ý nghĩa |
|---|---|
| Khoảng dòng (mm) | Khoảng cách giữa các dòng quét, kèm giá trị DPI. 0,1 mm (254 DPI) là thông dụng. |
| Đi quá biên (mm) | Đầu laser chạy quá mỗi dòng một đoạn, để tốc độ đều ở mép. |
| Quét 2 chiều | Khắc cả chiều đi lẫn chiều về, nhanh gấp khoảng hai lần. Nếu mép bị nhòe, hãy đo [bù lệch quét](./materials#bu-lech-quet). |
| Chạy nhanh qua chỗ trống (G0) | Những đoạn trống dài trong một dòng được chạy với tốc độ di chuyển. Nhanh hơn nhiều với hình có nhiều khoảng trống. |
| Tự chọn hướng quét | Hình rỗng và hình mảnh (khung, vòng, viền ngôi sao, lục giác, hình cao và hẹp) được chia thành từng phần, mỗi phần khắc theo trục X hoặc Y tuỳ hướng nào nhanh hơn: đầu khắc không còn lướt qua khoảng rỗng ở giữa. Bật sẵn; dùng khi góc quét là 0 và không quét chéo. (Lớp Tô) |
| Góc quét, Quét chéo | Hướng các đường tô; lượt thứ hai xoay 90° cho màu đậm và đều hơn. (Lớp Tô) |
| Đi viền sau khi khắc | Chạy lại đường viền một lần sau khi tô, cho mép sắc nét. (Lớp Tô) |
| Tô tất cả một lượt | Quét mọi hình của lớp cùng lúc, từng dòng qua tất cả. Tắt: xong hình này mới sang hình khác. (Lớp Tô) |

## Sub-layer

Một lớp có thể có **sub-layer**: thêm thao tác trên cùng các hình, chạy ngay sau lớp đó. Ví dụ lớp Tô có một sub-layer Nét sẽ khắc hình rồi cắt viền, không cần nhân đôi hình.

## Thông số riêng cho từng hình

Ở tab **Đối tượng**, một hình có thể có **Công suất %** riêng (so với công suất của lớp) và **Thứ tự cắt** trong lớp (số nhỏ chạy trước). Các ô của bảng thử vật liệu dùng **Thông số riêng**: tốc độ và công suất của riêng ô đó.

## Thứ tự cắt

**Laser → Tối ưu đường chạy…** quyết định thứ tự các đường cắt và vạch:

| Tùy chọn | Tác dụng |
|---|---|
| Giảm chạy không | Đường gần nhất chạy tiếp theo. |
| Cắt hình bên trong trước | Lỗ và chi tiết bên trong được cắt trước đường viền bao quanh, nên không bị rơi hay xê dịch. Nên luôn bật khi cắt. |
| Chọn điểm bắt đầu / chiều cắt tốt nhất | Hình bắt đầu ở góc gần đầu laser nhất; đường hở có thể cắt từ đầu nào cũng được. |
| Xong từng đối tượng rồi mới sang cái khác | Cắt hết các đường của một đối tượng rồi mới đi tiếp. |
| Bỏ nét chồng nhau | Cạnh chung chỉ cắt một lần. |

## Thư viện vật liệu và mặc định theo màu

- **Lấy từ thư viện** áp thông số đã lưu cho lớp, **Lưu vào thư viện** lưu lại thông số hiện tại. Xem [Vật liệu và bài thử](./materials).
- **Mặc định cho màu này**: các lớp mới cùng màu (từ file nhập vào hoặc thanh màu) sẽ bắt đầu với thông số này.

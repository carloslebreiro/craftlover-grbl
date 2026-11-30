# Chạy job

![Tab Laser](/img/guide/laser-panel-vi.webp)

## Kết nối

Trong tab **Laser**, chọn cổng COM và tốc độ baud (115200 cho gần như mọi bo GRBL) rồi bấm **Kết nối**. ⟳ quét lại các cổng. Tab **Console** hiện phản hồi của bo mạch; dòng `error` và `ALARM` có màu đỏ kèm giải thích dễ hiểu. Bạn có thể gõ lệnh G-code hoặc `$` ở đó.

## Di chuyển đầu laser

Tab **Di chuyển** có:

- Các nút **jog** với bước (0,1 tới 50 mm) và tốc độ. Nhấp để đi một bước; giữ để đi liên tục tới khi thả tay. Bàn phím số hoặc Alt+phím mũi tên cũng dùng để jog.
- **⌂** về gốc làm việc, **Đặt gốc tại đây** lấy vị trí đầu laser hiện tại làm X0 Y0.
- **Bắn tia** bật tia định vị yếu. Tia tự tắt sau thời gian đặt trong cài đặt máy. Không để tia đứng yên một chỗ.
- **Bơm khí** bật/tắt, để kiểm tra M8/M9 có chạy không.
- **Đi tới tọa độ** (X/Y), **Đưa laser tới điểm nhấp** (Alt+L), và **Vị trí đã lưu** để quay lại sau.

**Laser → Homing** chạy về gốc máy (chỉ khi có công tắc hành trình). **Mở khóa $X** gỡ báo động.

## Hình chạy ở đâu

Mục **Bắt đầu từ** trong tab Laser:

| Tùy chọn | Hình được đặt… |
|---|---|
| Theo gốc làm việc | đúng vị trí trên màn hình, tính từ gốc làm việc (X0 Y0). Cho vật liệu đặt cố định một chỗ. |
| Từ vị trí đầu laser hiện tại | quanh đầu laser, theo một trong 9 điểm neo (ví dụ chính giữa). Khung màu cam trên màn hình cho thấy vùng sẽ chạy. Cho vật đặt bất kỳ đâu trên bàn. |
| Gốc người dùng | quanh một điểm đã lưu bằng **Đặt tại đầu laser**. Cho đồ gá dùng đi dùng lại. |

**Khi xong**: về chỗ bắt đầu, về X0 Y0, hoặc đứng yên tại chỗ kết thúc.

**Chỉ chạy vùng chọn** chỉ chạy các hình đang chọn (Bắt đầu, Chạy khung, Xem trước và Lưu G-code).

## Chạy khung

**Chạy khung** cho đầu laser chạy quanh một hình chữ nhật bao job bằng tia mờ (hoặc tắt laser, xem nút ☀ bên cạnh), để kiểm tra vị trí.

- **Laser → Chạy khung ôm sát** chạy theo đúng đường viền của hình thay vì hình chữ nhật.
- **Chạy khung liên tục** chạy vòng này tới vòng khác cho tới khi bạn bấm **Dừng khung**, để vừa chạy vừa chỉnh vật liệu.

## Trước khi chạy

App từ chối chạy, kèm lý do, khi:

- máy đang báo động (Alarm) hoặc chưa rảnh;
- laser mode đang tắt (`$32` khác 1);
- S max không khớp `$30`;
- đường chạy, kể cả phần đi quá biên và di chuyển, ra ngoài bàn máy hoặc hành trình máy (`$130`/`$131`, kiểm tra khi máy đã homing);
- còn mục trong [danh sách kiểm tra](./machine-setup#đau-va-cuoi-job-danh-sach-kiem-tra) chưa tích.

Sau đó app hỏi xác nhận, kèm số dòng lệnh và thời gian ước tính.

## Khi đang chạy

- **Tạm dừng** giữ đầu laser lại; **Tiếp tục** để chạy tiếp.
- Nút **Tốc độ** và **Công suất** chỉnh job đang chạy ±10 % (Shift+nhấp: ±1 %).
- Thanh trạng thái hiện tiến độ, thời gian đã chạy và còn lại.
- Lệnh tay bị khóa cho tới khi job xong.

## DỪNG

**DỪNG** (Ctrl+Break) giữ đầu laser lại, rồi reset bo mạch và tắt laser. Vị trí không bị mất. Sau đó:

- **Về vị trí bắt đầu** đưa đầu laser (tắt tia) về chỗ job bắt đầu.
- **Laser → Chạy tiếp job đã dừng…** mở job trong cửa sổ xem trước, lùi lại một chút so với chỗ đã dừng, để chạy lại từ đó, ví dụ sau khi mất điện hay một lượt bị lỗi.

DỪNG là dừng bằng phần mềm. Luôn để công tắc nguồn của máy trong tầm tay.

## Cửa sổ xem trước

**Xem → Cửa sổ xem trước…** (Alt+P) phát lại toàn bộ đường chạy, kể cả di chuyển, kèm thời gian ước tính, quãng đường bật laser và quãng đường di chuyển. Kéo thanh trượt tới dòng bất kỳ và bấm **Bắt đầu từ đây** để chạy từ điểm đó.

![Cửa sổ xem trước](/img/guide/preview-vi.webp)

## Chạy một job nhiều lần

- **Số lần chạy** lặp lại job, ví dụ làm từng sản phẩm một. Chọn **hỏi trước mỗi lần** để xác nhận sản phẩm tiếp theo đã đặt vào, hoặc đặt thời gian **Chờ** giữa các lần.
- [Chữ biến đổi](./text#so-serial-ngay-thang-va-ten-tu-danh-sach) tự sang số hoặc dòng CSV tiếp theo sau mỗi lần chạy.
- **Đã chạy xong** đếm mọi job chạy xong (vẫn giữ sau khi tắt app); **Đặt lại** đưa về 0.

## File G-code và macro

- **File → Lưu G-code…** lưu job cho phần mềm khác hoặc thẻ SD.
- **File → Chạy file G-code…** (hoặc kéo file `.gcode`, `.nc` thả vào cửa sổ) mở file G-code trong cửa sổ xem trước để kiểm tra và chạy. Các bước kiểm tra an toàn vẫn áp dụng.
- **Laser → Macro** gửi vài dòng G-code bằng một cú nhấp, ví dụ bật khí hoặc đưa đầu laser về chỗ đỗ. Ctrl+Shift+1…9 chạy chín macro đầu tiên.

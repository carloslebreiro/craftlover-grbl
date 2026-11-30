# Cài đặt

CraftLover GRBL chạy trên **Windows 10 và 11** (64-bit). App miễn phí, không cần tài khoản và dùng được khi không có mạng.

## 1. Tải về

[Tải CraftLover-GRBL-Setup.exe](https://github.com/craft-lover-lab/craftlover-grbl/releases/latest/download/CraftLover-GRBL-Setup.exe) (luôn là bản mới nhất). Các bản cũ và ghi chú thay đổi ở [trang phát hành](https://github.com/craft-lover-lab/craftlover-grbl/releases).

::: info Windows có thể cảnh báo
Bộ cài chưa có chữ ký số, nên Windows SmartScreen có thể hiện "Windows protected your PC". Bấm **More info → Run anyway**. Mã nguồn công khai trên GitHub, bạn có thể tự build bộ cài.
:::

## 2. Cài driver USB

Phần lớn bo GRBL dùng chip USB **CH340** hoặc **CP210x**. Windows 10/11 thường tự cài driver. Nếu app không thấy cổng COM của máy, hãy tải driver từ trang của hãng máy laser.

## 3. Mở app lần đầu

Lần đầu mở app, trình cài đặt ngắn sẽ hỏi:

1. **Ngôn ngữ**: English, Tiếng Việt, Español hoặc Deutsch.
2. **Máy**: chọn máy trong [danh sách](./machines), hoặc chọn *Máy khác (GRBL)* rồi nhập vùng làm việc.
3. **Kết nối** (không bắt buộc): cắm cáp USB, bật máy rồi bấm **Kết nối**. App đọc vùng làm việc (`$130`/`$131`), S max (`$30`) và laser mode (`$32`) từ GRBL. Nếu laser mode đang tắt, app sẽ đề nghị bật.

Mọi thứ đều đổi lại được trong **Laser → Cài đặt máy**, và thêm máy khác ở **Laser → Máy → Thêm máy…**

## 4. Lần khắc đầu tiên

1. **Nhập file** SVG, DXF, PDF hoặc ảnh, hoặc kéo file thả vào cửa sổ.
2. Mỗi màu thành một **lớp**. Chọn chế độ (Nét, Tô, Ảnh), tốc độ và công suất.
3. Lấy nét laser trên bề mặt vật liệu.
4. Bấm **Chạy khung** để tia mờ chạy quanh viền, xem hình sẽ nằm ở đâu.
5. Bấm **Bắt đầu**.

::: danger An toàn
Không bao giờ để máy laser chạy khi không có người trông, đeo kính đúng bước sóng laser và để bình chữa cháy gần máy.
:::

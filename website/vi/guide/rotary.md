# Rotary và công cụ đặc biệt

## Rotary (cốc, chai, bình giữ nhiệt)

Bộ rotary được cắm thay cho động cơ trục Y. App quấn hình quanh vật bằng cách nhân tỉ lệ các chuyển động Y. Cài đặt ở **Laser → Cài đặt máy… → Rotary (trục xoay)**:

1. Tích **Bật rotary** và chọn loại: **Con lăn** (vật nằm trên con lăn) hoặc **Mâm cặp** (kẹp một đầu vật).
2. Nhập **đường kính con lăn** (loại con lăn) hoặc **đường kính vật** (loại mâm cặp).
3. **Quãng Y cho một vòng**: GRBL phải chạy trục Y bao nhiêu mm để con lăn hoặc mâm cặp quay đúng một vòng. Đánh dấu lên một vật thử, bấm **Thử một vòng** (laser tắt) và chỉnh giá trị tới khi vật quay đúng một vòng.

Khi rotary đang bật, nhãn **Rotary** hiện trên thanh công cụ. Nhớ tắt khi quay lại khắc phẳng.

::: tip
Chạy khung trước mỗi job rotary và kiểm tra đầu laser không vướng quai cốc.
:::

## Tìm tâm (3 điểm)

Cho vật tròn: **Laser → Tìm tâm (3 điểm)…**. Đưa laser (bật tia định vị) tới ba điểm trên mép vật và bấm **Vị trí laser** ở mỗi điểm. App tính ra tâm và đường kính. Sau đó **Đưa laser tới tâm** hoặc **Dùng làm gốc job**.

## Print & Cut (2 điểm)

Cho tấm đã in sẵn cần cắt theo hình in, có hai dấu canh (ví dụ dấu cộng nhỏ):

1. Trong bản thiết kế, chọn hai hình dấu canh rồi mở **Laser → Print & Cut (2 điểm)…**
2. Với mỗi dấu, đưa laser đúng lên dấu đã in và bấm **Ghi**.
3. App cho biết bản in bị xoay, lệch và co giãn bao nhiêu. **Áp dụng** dời bản thiết kế khớp lên bản in.

Nếu khoảng cách giữa hai dấu lệch hơn 1 % so với thiết kế, hãy kiểm tra máy in đã in đúng 100 % chưa.

## Đưa laser tới điểm nhấp và vị trí đã lưu

**Laser → Đưa laser tới điểm nhấp** (Alt+L): nhấp lên bàn máy và đầu laser đi tới đó với tia tắt. Trong tab **Di chuyển** có thể lưu vị trí (vị trí đầu laser, hoặc X/Y gõ tay) để quay lại sau, ví dụ góc của đồ gá.

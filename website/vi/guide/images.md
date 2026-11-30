# Khắc ảnh

Nhập một ảnh chụp hoặc hình (PNG, JPG, BMP, GIF, WEBP) và đặt vào lớp ở chế độ **Ảnh** (lớp *Khắc ảnh* mặc định). Sau đó nhấp đúp vào lớp: phần cài đặt cắt có khung xem trước đúng như laser sẽ khắc.

![Cài đặt khắc ảnh có xem trước](/img/guide/image-engrave-vi.webp)

## Khung xem trước

- Đen là chỗ bị đốt, trắng là không. Kéo thanh trượt nào là ảnh xem trước đổi ngay.
- **Ảnh gốc** hiện ảnh trước khi xử lý.
- **Điểm thật (1:1)** hiện mỗi chấm khắc là một điểm ảnh trên màn hình, để thấy đúng độ hạt.
- Trên gỗ, kết quả trông đậm hơn ảnh xem trước vì mỗi chấm loang ra một chút. Hãy để khuôn mặt hơi sáng trong ảnh xem trước.

## Các kiểu xử lý ảnh

| Kiểu | Hợp với |
|---|---|
| Jarvis (mịn) | Ảnh chụp, chân dung; tông mềm và đều. Nên thử đầu tiên khi khắc gỗ. |
| Stucki (sắc nét) | Ảnh có nhiều chi tiết nhỏ. |
| Floyd–Steinberg (chấm) | Ảnh chụp; hạt hơi thô hơn. |
| Atkinson (tương phản cao) | Ảnh tương phản mạnh; vùng sáng giữ sạch. |
| Burkes, Sierra, Sierra Lite | Các biến thể khác: thử khi các kiểu trên quá rối hoặc quá nhạt. |
| Ordered (dạng lưới) | Chấm xếp theo lưới đều. |
| Halftone (chấm tròn), Newsprint (vạch kẻ) | Kiểu như ảnh in báo. Chỉnh ô lưới và góc lưới. |
| Sketch (chỉ đường viền) | Chỉ khắc đường nét của ảnh, như tranh vẽ. |
| Đen trắng (ngưỡng) | Logo và hình nét: mỗi chấm hoặc đốt hoặc không. |
| Thang xám (đổi công suất) | Công suất theo độ đậm. Hợp với vật liệu sẫm màu đều; đặt **Công suất min**. |

## Chỉnh ảnh

| Mục | Tác dụng |
|---|---|
| Nền trắng từ mức | Các mức xám sáng bằng hoặc hơn mức này được xem là trắng và không bao giờ khắc. Giúp nền trắng ngà không bị lấm tấm chấm. Hạ xuống nếu nền xám nhạt vẫn bị chấm; 255 là tắt. |
| Âm bản | Khắc phần sáng thay vì phần tối (đá slate, nhôm anod đen). |
| Độ sáng, Tương phản | Như trong phần mềm chỉnh ảnh. |
| Gamma | Trên 1 làm sáng tông giữa, dưới 1 làm tối. Gỗ thường cần 1,2–1,6. |
| Đặt lại chỉnh ảnh | Trở về mặc định. |

## Khoảng dòng và tốc độ

- **Khoảng dòng** quyết định độ phân giải: 0,1 mm (254 DPI) hợp với đa số máy diode. Nhỏ hơn kích thước điểm tia chỉ làm cháy đậm hơn, không nét hơn.
- Khắc ảnh chạy tốc độ đều với rất nhiều lần đổi công suất. Khoảng **3000 mm/ph** là mức an toàn để bắt đầu; nếu máy bị giật, giảm tốc độ hoặc tăng khoảng dòng.
- Lề trắng quanh ảnh nhập vào được tự cắt bỏ, để laser không phải chạy qua khoảng trống.

## Thông số khởi đầu trên ván ép (laser diode 10 W)

Jarvis · khoảng dòng 0,1 mm · 3000 mm/ph · công suất 25 % · gamma 1,4 · tương phản +20. Luôn khắc thử một mẩu nhỏ trước: mỗi loại gỗ một khác.

**File → Lưu ảnh đã xử lý…** lưu ảnh sau khi xử lý chấm, ví dụ để xem kỹ ở kích thước thật.

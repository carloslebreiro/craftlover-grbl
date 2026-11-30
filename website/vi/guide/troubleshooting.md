# Xử lý sự cố

## Kết nối

| Vấn đề | Cách xử lý |
|---|---|
| Không thấy cổng COM nào | Dùng cáp USB có truyền dữ liệu, không phải cáp chỉ sạc. Cài driver CH340 hoặc CP210x rồi bấm ⟳. Tắt các phần mềm khác đang giữ cổng (LightBurn, LaserGRBL). |
| Đã kết nối nhưng máy không phản hồi | Kiểm tra tốc độ baud (115200 với gần như mọi bo GRBL). Rút cáp, cắm lại rồi kết nối lại. |
| Đang chạy thì mất kết nối | Dùng cáp USB ngắn, tốt, để xa dây động cơ, và tắt chế độ tiết kiệm điện USB trong Windows. |

## Máy

| Vấn đề | Cách xử lý |
|---|---|
| `ALARM` | Đọc giải thích trong console. Bấm **Mở khóa $X**, hoặc **Homing** nếu máy có công tắc hành trình. |
| App không cho chạy job | Thông báo nói rõ lý do: báo động, laser mode tắt, S max không khớp, hình ra ngoài bàn máy. Sửa đúng điểm đó; không có nút "vẫn chạy". |
| "Laser mode đang tắt" | Gửi `$32=1` (hoặc dùng nút trong Cài đặt máy → Đọc từ máy). Nếu không bật, laser sẽ đốt đậm ở góc và vẫn sáng khi di chuyển. |
| "S max không khớp" | Đặt S max trong Cài đặt máy bằng `$30`, hoặc gửi `$30=1000` cho khớp với app. |
| Laser không bắn | Kiểm tra `$32=1` và S max, công suất của lớp, và cột **Xuất** của lớp đã tích chưa. |
| Homing không chạy hoặc báo động | Homing cần công tắc hành trình và `$22=1`. Không có công tắc thì đặt gốc bằng **Đặt gốc tại đây**. |

## Kết quả

| Vấn đề | Cách xử lý |
|---|---|
| Cắt không đứt hẳn | Kiểm tra lấy nét và lau thấu kính. Tăng số lượt, giảm tốc độ, bật thổi khí. Ván ép có túi keo: xem mẹo ở [Vật liệu và bài thử](./materials#thong-so-khoi-đau-cho-laser-diode-10-w). |
| Mép hình khắc bị nhòe hoặc đúp | Đo [bù lệch quét](./materials#bu-lech-quet), hoặc tắt **Quét 2 chiều**. |
| Nền trắng bị lấm tấm chấm | Hạ **Nền trắng từ mức** trong phần chỉnh ảnh (ví dụ 240). |
| Ảnh khắc quá đậm | Giảm công suất, tăng gamma, hoặc tăng khoảng dòng. |
| Khắc bị giật | Giảm tốc độ (khoảng 3000 mm/ph) hoặc tăng khoảng dòng. Bật **Chạy nhanh qua chỗ trống (G0)** cho hình có nhiều khoảng trống. |
| Job chạy sai chỗ | Kiểm tra **Bắt đầu từ** trong tab Laser và chạy khung trước khi bắt đầu. Kiểm tra dây đai có bị trượt không. |
| Chi tiết hơi nhỏ hơn thiết kế | Đặt **Kerf** cho lớp (xem [Kerf](./materials#kerf)). |

## File

| Vấn đề | Cách xử lý |
|---|---|
| Chữ trong PDF hoặc SVG không cắt được | Chuyển chữ thành đường viền trong phần mềm thiết kế rồi xuất lại. |
| EPS báo lỗi Ghostscript | Cài Ghostscript bản 64-bit rồi mở lại app. |
| Chi tiết trong file DXF không khép kín | **Sắp xếp → Nối đường hở**, rồi **Xóa nét trùng**. |

## Cập nhật

**Trợ giúp → Kiểm tra bản cập nhật…** kiểm tra bản mới trên GitHub. Bản cập nhật tải về trong nền và được cài khi bạn bấm **Khởi động lại và cài** (không bao giờ khi đang chạy job). Nếu cập nhật lỗi, tải bộ cài ở [trang phát hành](https://github.com/craft-lover-lab/craftlover-grbl/releases/latest) và cài đè lên bản cũ; cài đặt của bạn vẫn được giữ.

Vẫn chưa được? [Báo lỗi](https://github.com/craft-lover-lab/craftlover-grbl/issues) kèm các dòng trong console và tên máy của bạn.

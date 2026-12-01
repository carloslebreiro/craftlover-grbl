---
title: Chính sách ký mã (Code signing policy)
outline: false
---

# Chính sách ký mã (Code signing policy)

Ký mã miễn phí do [SignPath.io](https://about.signpath.io) cung cấp, chứng chỉ của [SignPath Foundation](https://signpath.org).

## Những gì được ký

Chỉ bộ cài Windows `CraftLover-GRBL-Setup.exe` đăng trên [trang phát hành GitHub](https://github.com/craft-lover-lab/craftlover-grbl/releases) được ký. Bộ cài được build từ mã nguồn công khai trong [craft-lover-lab/craftlover-grbl](https://github.com/craft-lover-lab/craftlover-grbl) bằng GitHub Actions ([quy trình phát hành](https://github.com/craft-lover-lab/craftlover-grbl/blob/master/.github/workflows/release.yml)) trên máy chủ của GitHub. Không có file nào build trên máy cá nhân được ký.

## Vai trò trong nhóm

| Vai trò | Ai |
|---|---|
| Người đóng góp mã và người duyệt | [Thành viên tổ chức craft-lover-lab](https://github.com/orgs/craft-lover-lab/people) |
| Người phê duyệt ký | [Chủ sở hữu tổ chức craft-lover-lab](https://github.com/orgs/craft-lover-lab/people?query=role%3Aowner) |

- Mọi thay đổi từ người ngoài nhóm đều được một thành viên duyệt trước khi gộp vào.
- Mọi yêu cầu ký đều được người phê duyệt duyệt bằng tay.
- Mọi thành viên đều dùng xác thực nhiều lớp cho GitHub và SignPath.

## Quyền riêng tư

Chương trình không gửi thông tin tới hệ thống mạng nào khác nếu người dùng hoặc người cài đặt, vận hành không yêu cầu, trừ một ngoại lệ đã được công bố và có thể tắt: kiểm tra cập nhật, hỏi GitHub phiên bản mới nhất khi app khởi động. Xem [chính sách quyền riêng tư](./privacy).

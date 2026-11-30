# PFlow – Project Flow

Demo nền tảng quản lý và điều phối tiến độ triển khai dự án.

## Công nghệ
- Next.js 14 App Router, React, TypeScript
- Tailwind CSS
- JSON Storage qua API Route phía server
- Recharts và Lucide React

## Chạy dự án
```bash
npm install
npm run dev
```
Mở http://localhost:3000

## Tài khoản demo
| Vai trò | Tài khoản | Mật khẩu |
|---|---|---|
| Kinh doanh | kd.demo | 1234@1234 |
| Quản lý dự án | qlda.demo | 1234@1234 |
| Nhân viên lập trình | tvda.demo | 1234@1234 |
| Lãnh đạo | lanhdao.demo | 1234@1234 |

## Lưu trữ dữ liệu
Dữ liệu demo được lưu trong `data/*.json`. Các API Route đọc/ghi ở server; không truy cập file JSON trực tiếp từ trình duyệt. File tải lên được lưu trong `storage/uploads`.

Đây là JSON Storage phục vụ demo local/đơn instance, không phù hợp cho production nhiều người dùng đồng thời. Khi triển khai thật, thay lớp repository bằng PostgreSQL hoặc Backend API, bật HTTPS, session/cookie an toàn, CSRF protection, RBAC server-side và lưu file ở object storage.

## AI
Hiện tại có Mock AI Service mô phỏng quá trình phân tích tài liệu. Không có lời gọi mô hình AI thật. Có thể thay thế provider tại `src/lib/mock-ai.ts`.

## Lưu ý
- Tài khoản và mật khẩu demo chỉ dùng trong môi trường local.
- Dữ liệu mẫu cố định trong `data/`.
- Có thể reset bằng cách khôi phục các file JSON từ bản ZIP gốc.

## Mô hình dữ liệu Developer

Ứng dụng hiện lưu schema bằng các mảng JSON; các quan hệ dưới đây tương ứng với bảng quan hệ khi chuyển sang PostgreSQL:

- `project_functions`: phạm vi chức năng thuộc dự án.
- `tasks`: một task gốc gắn `projectId` + `functionId` là một lần giao chức năng; `assigneeId` là Developer, `progress` là phần trăm, `status` là trạng thái và `hasIssue` là cờ cần hỗ trợ. Task con vẫn dùng `parentId`.
- `task_updates`: lịch sử cập nhật gồm `taskId`, `projectId`, `updatedBy`, `progress`, `status`, `note`, `createdAt`.
- `task_comments`: trao đổi nội bộ gồm `taskId`, `projectId`, `senderId`, `content`, `isIssueReport`, `readBy`, `createdAt`.
- `notifications`: thông báo theo người nhận gồm `recipientId`, `projectId`, `taskId`, `type`, `title`, `content`, `readAt`, `createdAt`.
- `project_members`: danh sách Developer đang tham gia dự án; một Developer có thể thuộc nhiều dự án.

API chính: `POST /api/v1/tasks/[id]/progress`, `GET|POST /api/v1/tasks/[id]/comments`, `GET /api/v1/tasks/[id]/updates`, `PATCH /api/v1/tasks/[id]/issue`, `GET /api/v1/notifications` và `POST /api/v1/notifications/[id]/read`. Thông báo được cập nhật bằng polling mỗi 15 giây; khung chat polling mỗi 8 giây. Hội thoại và lịch sử chỉ cho Developer được giao và PM phụ trách; Sales chỉ xem tiến độ/người phụ trách trong trang dự án.

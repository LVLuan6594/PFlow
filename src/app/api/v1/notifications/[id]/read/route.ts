import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readData, writeData } from "@/lib/storage";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const notifications = await readData<any[]>("notifications");
  const index = notifications.findIndex(item => item.id === params.id);
  if (index < 0) return NextResponse.json({ error: "Không tìm thấy thông báo" }, { status: 404 });
  const item = notifications[index];
  if (item.recipientId !== user.id && !item.recipientIds?.includes(user.id)) return NextResponse.json({ error: "Thông báo không thuộc về bạn" }, { status: 403 });
  notifications[index] = { ...item, readAt: item.readAt || new Date().toISOString(), read: true };
  await writeData("notifications", notifications);
  return NextResponse.json({ data: notifications[index] });
}

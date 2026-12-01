import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canReadTaskUpdates, getTaskContext } from "@/lib/task-access";
import { readData } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const { task, project } = await getTaskContext(params.id);
  if (!task || !project) return NextResponse.json({ error: "Không tìm thấy chức năng" }, { status: 404 });
  if (!canReadTaskUpdates(user, task, project)) return NextResponse.json({ error: "Bạn không có quyền xem lịch sử chức năng này" }, { status: 403 });
  const [updates, users] = await Promise.all([readData<any[]>("task_updates"), readData<any[]>("users")]);
  const data = updates.filter(item => item.taskId === task.id).map(item => ({
    ...item,
    updaterName: users.find(person => person.id === item.updatedBy)?.name || "Người dùng",
  }));
  return NextResponse.json({ data });
}

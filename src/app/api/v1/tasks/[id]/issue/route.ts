import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canDiscussTask, getTaskContext } from "@/lib/task-access";
import { readData, writeData } from "@/lib/storage";
import { createNotification } from "@/lib/notifications";

export async function PATCH(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const { tasks, task, project } = await getTaskContext(params.id);
  if (!task || !project) return NextResponse.json({ error: "Không tìm thấy chức năng" }, { status: 404 });
  if (!canDiscussTask(user, task, project)) return NextResponse.json({ error: "Chỉ Developer và Quản lý dự án được cập nhật khó khăn" }, { status: 403 });
  const index = tasks.findIndex(item => item.id === task.id);
  const now = new Date().toISOString();
  const status = task.progress >= 100 ? "Hoàn thành" : task.progress > 0 ? "Đang thực hiện" : "Chưa bắt đầu";
  tasks[index] = { ...task, hasIssue: false, status, updatedAt: now };
  const updates = await readData<any[]>("task_updates");
  updates.push({ id: `update_${Date.now()}`, taskId: task.id, projectId: project.id, updatedBy: user.id, progress: task.progress, status, note: "Đã giải quyết khó khăn", kind: "issue_resolved", createdAt: now });
  await writeData("tasks", tasks);
  await writeData("task_updates", updates);
  await createNotification({
    recipientId: user.role === "pm" ? task.assigneeId : project.managerId,
    projectId: project.id,
    taskId: task.id,
    title: "Khó khăn đã được giải quyết",
    content: `${user.name}: ${task.name}`,
    type: "issue_resolved",
  });
  return NextResponse.json({ data: tasks[index] });
}

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readData, writeData } from "@/lib/storage";
import { createNotification } from "@/lib/notifications";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (user.role !== "member") return NextResponse.json({ error: "Chỉ nhân viên lập trình được cập nhật tiến độ công việc của mình" }, { status: 403 });

  const tasks = await readData<any[]>("tasks");
  const index = tasks.findIndex(task => task.id === params.id);
  if (index < 0) return NextResponse.json({ error: "Không tìm thấy chức năng được giao" }, { status: 404 });
  const task = tasks[index];
  if (task.assigneeId !== user.id) return NextResponse.json({ error: "Bạn không được giao chức năng này" }, { status: 403 });

  const body = await req.json();
  const progress = Number(body.progress);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    return NextResponse.json({ error: "Tiến độ phải là số nguyên từ 0 đến 100" }, { status: 400 });
  }
  const projects = await readData<any[]>("projects");
  const project = projects.find(item => item.id === task.projectId);
  if (!project) return NextResponse.json({ error: "Không tìm thấy dự án" }, { status: 404 });

  const wasComplete = task.progress === 100;
  const wasBlocked = Boolean(task.hasIssue) || task.status === "Bị chặn";
  const hasIssue = wasBlocked || body.hasIssue === true;
  const status = hasIssue ? "Bị chặn" : progress === 100 ? "Hoàn thành" : progress > 0 ? "Đang thực hiện" : "Chưa bắt đầu";
  const now = new Date().toISOString();
  tasks[index] = { ...task, progress, status, hasIssue, updatedAt: now };

  const updates = await readData<any[]>("task_updates");
  updates.push({
    id: `update_${Date.now()}`,
    taskId: task.id,
    projectId: task.projectId,
    updatedBy: user.id,
    progress,
    status,
    note: typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "",
    createdAt: now,
  });
  await writeData("tasks", tasks);
  await writeData("task_updates", updates);

  if (!wasComplete && progress === 100) {
    await createNotification({
      recipientId: project.managerId,
      projectId: project.id,
      taskId: task.id,
      title: "Chức năng đã hoàn thành",
      content: `${user.name}: ${task.name} đã đạt 100%`,
      type: "progress_complete",
    });
  }
  if (!wasBlocked && hasIssue) await createNotification({
    recipientId: project.managerId,
    projectId: project.id,
    taskId: task.id,
    title: "Developer cần hỗ trợ",
    content: `${user.name}: ${task.name} đang gặp khó khăn`,
    type: "blocker",
  });

  return NextResponse.json({ data: tasks[index] });
}

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canDiscussTask, getTaskContext } from "@/lib/task-access";
import { readData, writeData } from "@/lib/storage";
import { createNotification } from "@/lib/notifications";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const { task, project } = await getTaskContext(params.id);
  if (!task || !project) return NextResponse.json({ error: "Không tìm thấy chức năng" }, { status: 404 });
  if (!canDiscussTask(user, task, project)) return NextResponse.json({ error: "Trao đổi nội bộ chỉ dành cho Developer và Quản lý dự án" }, { status: 403 });

  const [comments, users] = await Promise.all([readData<any[]>("task_comments"), readData<any[]>("users")]);
  let changed = false;
  const data = comments.filter(comment => comment.taskId === task.id).map(comment => {
    const readBy = Array.isArray(comment.readBy) ? [...comment.readBy] : [];
    if (comment.senderId !== user.id && !readBy.includes(user.id)) {
      readBy.push(user.id);
      comment.readBy = readBy;
      changed = true;
    }
    const sender = users.find(item => item.id === comment.senderId);
    const peerId = user.role === "pm" ? task.assigneeId : project.managerId;
    return {
      ...comment,
      senderName: sender?.name || "Người dùng",
      senderRole: sender?.role === "pm" ? "Quản lý dự án" : "Developer",
      isRead: comment.senderId === user.id && readBy.includes(peerId),
    };
  });
  if (changed) await writeData("task_comments", comments);
  return NextResponse.json({ data });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const { task, project } = await getTaskContext(params.id);
  if (!task || !project) return NextResponse.json({ error: "Không tìm thấy chức năng" }, { status: 404 });
  if (!canDiscussTask(user, task, project)) return NextResponse.json({ error: "Trao đổi nội bộ chỉ dành cho Developer và Quản lý dự án" }, { status: 403 });

  const body = await req.json();
  const content = typeof body.content === "string" ? body.content.trim().slice(0, 4000) : "";
  if (!content) return NextResponse.json({ error: "Nội dung trao đổi không được để trống" }, { status: 400 });
  const isIssueReport = Boolean(body.isIssueReport);
  const now = new Date().toISOString();
  const comment = {
    id: `comment_${Date.now()}`,
    taskId: task.id,
    projectId: task.projectId,
    senderId: user.id,
    content,
    isIssueReport,
    readBy: [user.id],
    createdAt: now,
  };
  const comments = await readData<any[]>("task_comments");
  comments.push(comment);

  if (isIssueReport) {
    const tasks = await readData<any[]>("tasks");
    const index = tasks.findIndex(item => item.id === task.id);
    if (index >= 0) tasks[index] = { ...tasks[index], hasIssue: true, status: "Bị chặn", updatedAt: now };
    const updates = await readData<any[]>("task_updates");
    updates.push({ id: `update_${Date.now()}`, taskId: task.id, projectId: task.projectId, updatedBy: user.id, progress: task.progress, status: "Bị chặn", note: `Báo cáo khó khăn: ${content.slice(0, 900)}`, kind: "issue_reported", createdAt: now });
    await writeData("tasks", tasks);
    await writeData("task_updates", updates);
  }
  await writeData("task_comments", comments);
  await createNotification({
    recipientId: user.role === "pm" ? task.assigneeId : project.managerId,
    projectId: project.id,
    taskId: task.id,
    title: isIssueReport ? "Báo cáo khó khăn mới" : "Tin nhắn mới trong chức năng",
    content: `${user.name}: ${content.slice(0, 140)}`,
    type: isIssueReport ? "blocker" : "comment",
  });
  const senderRole = user.role === "pm" ? "Quản lý dự án" : "Developer";
  return NextResponse.json({ data: { ...comment, senderName: user.name, senderRole, isRead: false } }, { status: 201 });
}

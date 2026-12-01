import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isProjectManager } from "@/lib/access";
import { readData, writeData } from "@/lib/storage";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (user.role !== "pm") return NextResponse.json({ error: "Chỉ Quản lý dự án mới được giao chức năng" }, { status: 403 });
  if (!(await isProjectManager(user, params.id))) return NextResponse.json({ error: "Dự án không thuộc phạm vi bạn quản lý" }, { status: 403 });

  const body = await req.json();
  const functionIds = Array.isArray(body.functionIds) ? [...new Set(body.functionIds.filter((id: unknown) => typeof id === "string"))] as string[] : [];
  if (!functionIds.length) return NextResponse.json({ error: "Hãy chọn ít nhất một chức năng" }, { status: 400 });

  const [projects, functions, tasks, users, members, notifications] = await Promise.all([
    readData<any[]>("projects"),
    readData<any[]>("project_functions"),
    readData<any[]>("tasks"),
    readData<any[]>("users"),
    readData<any[]>("project_members"),
    readData<any[]>("notifications"),
  ]);
  const project = projects.find(item => item.id === params.id);
  const assignee = users.find(item => item.id === body.assigneeId && item.role === "member");
  if (!project) return NextResponse.json({ error: "Không tìm thấy dự án" }, { status: 404 });
  if (!assignee) return NextResponse.json({ error: "Hãy chọn Nhân viên dự án hợp lệ" }, { status: 400 });

  const selected = functions.filter(fn => fn.projectId === params.id && functionIds.includes(fn.id));
  if (selected.length !== functionIds.length) return NextResponse.json({ error: "Một số chức năng không thuộc dự án này" }, { status: 400 });
  if (selected.some(fn => !fn.confirmed)) return NextResponse.json({ error: "Chỉ có thể giao chức năng đã xác nhận" }, { status: 400 });

  const startDate = typeof body.startDate === "string" && body.startDate ? body.startDate : project.startDate;
  const dueDate = typeof body.dueDate === "string" && body.dueDate ? body.dueDate : project.dueDate;
  const priority = ["Cao", "Trung bình", "Thấp"].includes(body.priority) ? body.priority : "Trung bình";
  if (startDate > dueDate) return NextResponse.json({ error: "Ngày bắt đầu phải trước hạn hoàn thành" }, { status: 400 });
  const now = new Date().toISOString();
  const changedTasks: any[] = [];
  const assignmentNotifications: any[] = [];

  selected.forEach((fn, index) => {
    const root = tasks.find(task => task.projectId === params.id && task.functionId === fn.id && !task.parentId);
    const previousAssigneeId = root?.assigneeId;
    if (root) {
      Object.assign(root, { assigneeId: assignee.id, startDate, dueDate, priority, updatedAt: now });
      changedTasks.push(root);
    } else {
      const task = {
        id: `task_${Date.now()}_${index}`,
        projectId: params.id,
        functionId: fn.id,
        parentId: null,
        name: fn.name,
        assigneeId: assignee.id,
        startDate,
        dueDate,
        weight: 100,
        progress: 0,
        status: "Chưa bắt đầu",
        priority,
        hasIssue: false,
        description: fn.description || "",
        createdAt: now,
        createdBy: user.id,
      };
      tasks.push(task);
      changedTasks.push(task);
    }
    if (previousAssigneeId !== assignee.id) {
      const assignedTask = changedTasks[changedTasks.length - 1];
      if (previousAssigneeId) assignmentNotifications.push({
        id: `notification_${Date.now()}_${index}_old`,
        recipientId: previousAssigneeId,
        projectId: params.id,
        title: "Chức năng đã được chuyển giao",
        content: `${project.name}: ${fn.name}`,
        type: "assignment_changed",
        readAt: null,
        createdAt: now,
      });
      assignmentNotifications.push({
        id: `notification_${Date.now()}_${index}`,
        recipientId: assignee.id,
        projectId: params.id,
        taskId: assignedTask.id,
        title: previousAssigneeId ? "Phân công chức năng đã thay đổi" : "Bạn được giao chức năng mới",
        content: `${project.name}: ${fn.name}`,
        type: "assignment",
        readAt: null,
        createdAt: now,
      });
    }
  });

  const activeAssigneeIds = new Set(tasks.filter(task => task.projectId === params.id && task.assigneeId).map(task => task.assigneeId));
  const retainedMembers = members.map(item => item.projectId === params.id && item.role === "Nhân viên lập trình" && !activeAssigneeIds.has(item.userId)
    ? { ...item, role: "Thành viên dự án" }
    : item);
  const member = retainedMembers.find(item => item.projectId === params.id && item.userId === assignee.id);
  if (member) member.role = "Nhân viên lập trình";
  else retainedMembers.push({ projectId: params.id, userId: assignee.id, role: "Nhân viên lập trình", createdAt: now, createdBy: user.id });
  if (project.status === "Chờ phân công" || project.status === "Chờ lập kế hoạch") {
    project.status = "Đang triển khai";
    project.updatedAt = now;
  }

  await writeData("tasks", tasks);
  await writeData("project_members", retainedMembers);
  await writeData("projects", projects);
  if (assignmentNotifications.length) {
    notifications.push(...assignmentNotifications);
    await writeData("notifications", notifications);
  }
  return NextResponse.json({ data: { assigned: changedTasks.length, assignee: { id: assignee.id, name: assignee.name } } });
}

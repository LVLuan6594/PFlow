import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readData } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const [notifications, projects] = await Promise.all([readData<any[]>("notifications"), readData<any[]>("projects")]);
  const unreadOnly = req.nextUrl.searchParams.get("unread") === "true";
  const data = notifications
    .filter(item => item.recipientId === user.id || item.recipientIds?.includes(user.id))
    .filter(item => !unreadOnly || !(item.readAt || item.read))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(item => ({ ...item, projectName: projects.find(project => project.id === item.projectId)?.name || "Dự án" }));
  return NextResponse.json({ data, unreadCount: data.filter(item => !(item.readAt || item.read)).length });
}

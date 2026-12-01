import { readData } from "@/lib/storage";
import type { User } from "@/types";

export async function getVisibleProjectIds(user: User): Promise<Set<string>> {
  const projects = await readData<any[]>("projects");
  if (user.role === "leader") return new Set(projects.map(project => project.id));
  if (user.role === "business") {
    return new Set(projects.filter(project => project.businessId === user.id).map(project => project.id));
  }
  if (user.role === "pm") {
    return new Set(projects.filter(project => project.managerId === user.id).map(project => project.id));
  }

  const [members, tasks] = await Promise.all([
    readData<any[]>("project_members"),
    readData<any[]>("tasks"),
  ]);
  return new Set([
    ...members.filter(member => member.userId === user.id).map(member => member.projectId),
    ...tasks.filter(task => task.assigneeId === user.id).map(task => task.projectId),
  ]);
}

export async function isProjectManager(user: User, projectId: string): Promise<boolean> {
  if (user.role === "leader") return true;
  if (user.role !== "pm") return false;
  const projects = await readData<any[]>("projects");
  return projects.some(project => project.id === projectId && project.managerId === user.id);
}

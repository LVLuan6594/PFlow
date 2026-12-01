import type { User } from "@/types";
import { readData } from "@/lib/storage";

export async function getTaskContext(taskId: string) {
  const tasks = await readData<any[]>("tasks");
  const task = tasks.find(item => item.id === taskId);
  if (!task) return { tasks, task: null, project: null };
  const projects = await readData<any[]>("projects");
  return { tasks, task, project: projects.find(item => item.id === task.projectId) ?? null };
}

export function canDiscussTask(user: User, task: any, project: any): boolean {
  if (!task || !project) return false;
  return (user.role === "pm" && project.managerId === user.id)
    || (user.role === "member" && task.assigneeId === user.id);
}

export function canReadTaskUpdates(user: User, task: any, project: any): boolean {
  return canDiscussTask(user, task, project);
}

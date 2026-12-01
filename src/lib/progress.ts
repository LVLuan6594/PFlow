import type { Task, ProjectFunction, Project } from "@/types";

export function taskProgress(task: Task, all: Task[]): number {
  const children = all.filter(t => t.parentId === task.id && t.status !== "Hủy");
  if (!children.length) return task.progress ?? 0;
  const total = children.reduce((s,t)=>s + Math.max(0,t.weight),0);
  if (!total) return 0;
  return Math.round(children.reduce((s,t)=>s + taskProgress(t, all)*Math.max(0,t.weight),0)/total);
}
export function functionProgress(fn: ProjectFunction, tasks: Task[]): number | null {
  const roots = tasks.filter(t=>t.functionId===fn.id && !t.parentId && t.status!=="Hủy");
  if (!roots.length) return null;
  const total = roots.reduce((s,t)=>s+Math.max(0,t.weight),0);
  if (!total) return null;
  return Math.round(roots.reduce((s,t)=>s+taskProgress(t,tasks)*Math.max(0,t.weight),0)/total);
}
export function projectProgress(project: Project, functions: ProjectFunction[], tasks: Task[]): number | null {
  const fns = functions.filter(f=>f.projectId===project.id);
  const valid = fns.map(f=>({f,p:functionProgress(f,tasks)})).filter(x=>x.p!==null) as {f:ProjectFunction;p:number}[];
  if (!valid.length) return null;
  const total = valid.reduce((s,x)=>s+Math.max(0,x.f.weight),0);
  if (!total) return null;
  return Math.round(valid.reduce((s,x)=>s+x.p*Math.max(0,x.f.weight),0)/total);
}

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readData } from "@/lib/storage";
import { projectProgress } from "@/lib/progress";
import { getVisibleProjectIds } from "@/lib/access";
export async function GET(){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
 const [projects,functions,tasks]=await Promise.all([readData<any[]>("projects"),readData<any[]>("project_functions"),readData<any[]>("tasks")]);
 const projectIds=await getVisibleProjectIds(user);
 const visible=projects.filter(p=>projectIds.has(p.id));
 const data=visible.map(p=>({...p,progress:projectProgress(p,functions,tasks)}));
 const visibleTasks=tasks.filter(task=>projectIds.has(task.projectId) && (user.role!=="member" || task.assigneeId===user.id));
 const visibleFunctions=functions.filter(fn=>projectIds.has(fn.projectId));
 const summary={
  totalProjects:visible.length,
  activeProjects:visible.filter(project=>project.status==="Đang triển khai").length,
  atRiskProjects:visible.filter(project=>project.status==="Có nguy cơ chậm").length,
  delayedProjects:visible.filter(project=>project.status==="Chậm tiến độ").length,
  completedProjects:visible.filter(project=>project.status==="Hoàn thành").length,
  unassignedFunctions:visibleFunctions.filter(fn=>!tasks.some(task=>task.projectId===fn.projectId&&task.functionId===fn.id&&!task.parentId)).length,
  overdueTasks:visibleTasks.filter(task=>task.progress<100&&task.dueDate<new Date().toISOString().slice(0,10)).length,
  openTasks:visibleTasks.filter(task=>task.status!=="Hoàn thành"&&task.status!=="Hủy").length,
 };
 return NextResponse.json({data,summary});
}

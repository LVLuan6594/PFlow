import { NextRequest, NextResponse } from "next/server";
import { readData, writeData } from "@/lib/storage";
import { getCurrentUser } from "@/lib/auth";
import { projectProgress } from "@/lib/progress";
import { getVisibleProjectIds, isProjectManager } from "@/lib/access";

const allowed = ["projects","project_functions","project_members","tasks","task_dependencies","task_updates","issues","reminders","notifications","documents","milestones","project_phases","acceptance_records","audit_logs","ai_analyses","users"];
export async function GET(_req:NextRequest,{params}:{params:{resource:string}}){
  const user=await getCurrentUser(); if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
  if(!allowed.includes(params.resource))return NextResponse.json({error:"Không hỗ trợ tài nguyên"},{status:404});
  if(user.role==="business"&&params.resource==="task_updates")return NextResponse.json({error:"Lịch sử cập nhật nội bộ chỉ dành cho Developer và Quản lý dự án"},{status:403});
  let data:any[]=await readData<any[]>(params.resource);
  const projectIds=await getVisibleProjectIds(user);
  if(params.resource==="projects") data=data.filter(x=>projectIds.has(x.id));
  else if(params.resource!=="users" && data.some(x=>x.projectId!==undefined)) data=data.filter(x=>projectIds.has(x.projectId));
  if(user.role==="member" && params.resource==="tasks") data=data.filter(x=>x.assigneeId===user.id);
  if(user.role==="member" && params.resource==="task_updates"){
   const tasks=await readData<any[]>("tasks");const assignedIds=new Set(tasks.filter(task=>task.assigneeId===user.id).map(task=>task.id));data=data.filter(update=>assignedIds.has(update.taskId));
  }
  if(user.role==="member" && params.resource==="project_members") data=data.filter(x=>x.userId===user.id);
  if(params.resource==="users") data=data.map(({passwordHash,...u})=>u);
  return NextResponse.json({data});
}
export async function POST(req:NextRequest,{params}:{params:{resource:string}}){
  const user=await getCurrentUser(); if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
  if(!allowed.includes(params.resource) || params.resource==="users")return NextResponse.json({error:"Không hỗ trợ"},{status:404});
  if(user.role==="business"&&!["projects","acceptance_records"].includes(params.resource))return NextResponse.json({error:"Vai trò kinh doanh không được tạo tài nguyên này"},{status:403});
  if(user.role==="member" && !["tasks","issues","reminders"].includes(params.resource))return NextResponse.json({error:"Không đủ quyền"},{status:403});
  if(params.resource==="notifications")return NextResponse.json({error:"Thông báo chỉ được tạo từ luồng hệ thống"},{status:403});
  if(user.role==="pm" && !["project_functions","project_members","tasks","task_dependencies","issues","reminders","milestones","project_phases"].includes(params.resource))return NextResponse.json({error:"Quản lý dự án không được tạo tài nguyên này"},{status:403});
  const body=await req.json();
  if(user.role==="business"&&params.resource==="projects"){
   if(body.businessId&&body.businessId!==user.id)return NextResponse.json({error:"Không thể tạo dự án cho người dùng khác"},{status:403});
   const users=await readData<any[]>("users");
   if(!body.managerId || !users.some(candidate=>candidate.id===body.managerId&&candidate.role==="pm"))return NextResponse.json({error:"Vui lòng chọn Quản lý dự án hợp lệ"},{status:400});
   body.businessId=user.id;
   body.status="Chờ phân công";
  }
  if(body.projectId && user.role==="pm" && !(await isProjectManager(user,body.projectId)))return NextResponse.json({error:"Bạn chỉ được thao tác trên dự án mình quản lý"},{status:403});
  if(body.projectId && user.role==="member" && !(await getVisibleProjectIds(user)).has(body.projectId))return NextResponse.json({error:"Bạn không thuộc dự án này"},{status:403});
  if(user.role==="pm" && params.resource==="project_members"){
   const users=await readData<any[]>("users");
   if(!users.some(candidate=>candidate.id===body.userId&&candidate.role==="member"))return NextResponse.json({error:"Chỉ có thể giao việc cho Nhân viên dự án"},{status:400});
  }
  if(user.role==="pm" && params.resource==="tasks"){
   const [users,functions]=await Promise.all([readData<any[]>("users"),readData<any[]>("project_functions")]);
   if(!users.some(candidate=>candidate.id===body.assigneeId&&candidate.role==="member"))return NextResponse.json({error:"Chỉ có thể giao việc cho Nhân viên dự án"},{status:400});
   if(body.functionId&&!functions.some(fn=>fn.id===body.functionId&&fn.projectId===body.projectId))return NextResponse.json({error:"Nhóm chức năng không thuộc dự án này"},{status:400});
  }
  if(user.role==="member" && params.resource==="tasks"){
   if(body.assigneeId!==user.id)return NextResponse.json({error:"Bạn chỉ được tạo công việc cho chính mình"},{status:403});
   if(body.functionId){const functions=await readData<any[]>("project_functions");if(!functions.some(fn=>fn.id===body.functionId&&fn.projectId===body.projectId))return NextResponse.json({error:"Nhóm chức năng không thuộc dự án này"},{status:400});}
  }
  if(user.role==="business"&&params.resource==="acceptance_records"){
   const projects=await readData<any[]>("projects");
   const project=projects.find(p=>p.id===body.projectId);
   if(!project||project.businessId!==user.id)return NextResponse.json({error:"Không thể nghiệm thu dự án không do bạn tạo"},{status:403});
   const [functions,tasks]=await Promise.all([readData<any[]>("project_functions"),readData<any[]>("tasks")]);
   if(projectProgress(project,functions,tasks)!==100)return NextResponse.json({error:"Chỉ nghiệm thu dự án đã hoàn thành 100%"},{status:400});
   const existing=await readData<any[]>("acceptance_records");
   if(existing.some(record=>record.projectId===project.id&&record.status==="Hoàn thành"))return NextResponse.json({error:"Dự án đã được nghiệm thu"} ,{status:400});
  }
  const list=await readData<any[]>(params.resource);
  const item={...body,id:body.id??`${params.resource.slice(0,3)}_${Date.now()}`,createdAt:new Date().toISOString(),createdBy:user.id};
  list.push(item); await writeData(params.resource,list);
  if(user.role==="business"&&params.resource==="acceptance_records"){
   const projects=await readData<any[]>("projects");
   const projectIndex=projects.findIndex(project=>project.id===body.projectId);
   if(projectIndex>=0){
    projects[projectIndex]={...projects[projectIndex],status:"Hoàn thành",updatedAt:new Date().toISOString()};
    await writeData("projects",projects);
   }
  }
  return NextResponse.json({data:item},{status:201});
}

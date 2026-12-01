import { NextRequest, NextResponse } from "next/server";
import { readData, writeData } from "@/lib/storage";
import { getCurrentUser } from "@/lib/auth";
import { projectProgress } from "@/lib/progress";
import { getVisibleProjectIds, isProjectManager } from "@/lib/access";
const allowed=["projects","project_functions","project_members","tasks","task_dependencies","issues","reminders","notifications","documents","milestones","project_phases","acceptance_records"];
export async function PUT(req:NextRequest,{params}:{params:{resource:string;id:string}}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
 if(!allowed.includes(params.resource))return NextResponse.json({error:"Không hỗ trợ"},{status:404});
 const list=await readData<any[]>(params.resource);const idx=list.findIndex(x=>x.id===params.id);if(idx<0)return NextResponse.json({error:"Không tìm thấy dữ liệu"},{status:404});
 if(user.role==="business"&&! ["projects","acceptance_records"].includes(params.resource))return NextResponse.json({error:"Kinh doanh chỉ được cập nhật dự án và nghiệm thu của mình"},{status:403});
 if(user.role==="pm"&&! ["issues","reminders"].includes(params.resource))return NextResponse.json({error:"Quản lý dự án không được cập nhật tài nguyên này"},{status:403});
 if(user.role==="member")return NextResponse.json({error:"Hãy dùng API cập nhật tiến độ để lưu đúng quyền và lịch sử"},{status:403});
 const current=list[idx];
 if(current.projectId&&user.role==="pm"&&!(await isProjectManager(user,current.projectId)))return NextResponse.json({error:"Bạn chỉ được thao tác trên dự án mình quản lý"},{status:403});
 if(current.projectId&&user.role==="business"&&!(await getVisibleProjectIds(user)).has(current.projectId))return NextResponse.json({error:"Dự án không thuộc phạm vi của bạn"},{status:403});
 if(user.role==="business"&&params.resource==="projects"&&list[idx].businessId!==user.id)return NextResponse.json({error:"Không thể cập nhật dự án không do bạn tạo"},{status:403});
 if(user.role==="business"&&params.resource==="acceptance_records"){
  const projects=await readData<any[]>("projects");
  const project=projects.find(p=>p.id===list[idx].projectId);
  if(!project||project.businessId!==user.id)return NextResponse.json({error:"Không thể cập nhật nghiệm thu dự án không do bạn tạo"},{status:403});
 }
 const body=await req.json();
 if(user.role==="business"&&params.resource==="projects"&&body.status==="Hoàn thành"){
  const [functions,tasks]=await Promise.all([readData<any[]>("project_functions"),readData<any[]>("tasks")]);
  if(projectProgress(list[idx],functions,tasks)!==100)return NextResponse.json({error:"Chỉ nghiệm thu dự án đã hoàn thành 100%"},{status:400});
 }
 list[idx]={...list[idx],...body,id:params.id,updatedAt:new Date().toISOString()};await writeData(params.resource,list);return NextResponse.json({data:list[idx]});
}
export async function DELETE(_req:NextRequest,{params}:{params:{resource:string;id:string}}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
 if(user.role!=="pm" && user.role!=="leader")return NextResponse.json({error:"Không đủ quyền"},{status:403});
 if(!allowed.includes(params.resource))return NextResponse.json({error:"Không hỗ trợ"},{status:404});
 const list=await readData<any[]>(params.resource);const item=list.find(x=>x.id===params.id);if(!item)return NextResponse.json({ok:true});
 if(item.projectId&&user.role==="pm"&&!(await isProjectManager(user,item.projectId)))return NextResponse.json({error:"Bạn chỉ được thao tác trên dự án mình quản lý"},{status:403});
 const next=list.filter(x=>x.id!==params.id);await writeData(params.resource,next);return NextResponse.json({ok:true});
}

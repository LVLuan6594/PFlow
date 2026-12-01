import { NextRequest,NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readData,writeData } from "@/lib/storage";
import { analyzeDocument } from "@/lib/mock-ai";
export async function POST(_req:NextRequest,{params}:{params:{id:string}}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
 const docs=await readData<any[]>("documents");const doc=docs.find(d=>d.id===params.id);if(!doc)return NextResponse.json({error:"Không tìm thấy tài liệu"},{status:404});
 const projects=await readData<any[]>("projects");const project=projects.find(p=>p.id===doc.projectId);
 if(user.role==="business"&&(!project||project.businessId!==user.id))return NextResponse.json({error:"Không thể phân tích tài liệu của dự án không do bạn tạo"},{status:403});
 const result=await analyzeDocument(doc.fileName,"Quản lý người dùng\nQuản lý danh mục\nBáo cáo thống kê");
 const analyses=await readData<any[]>("ai_analyses");analyses.push({id:`ai_${Date.now()}`,documentId:doc.id,projectId:doc.projectId,...result,createdAt:new Date().toISOString(),status:"Chờ xác nhận"});await writeData("ai_analyses",analyses);
 return NextResponse.json({data:result});
}

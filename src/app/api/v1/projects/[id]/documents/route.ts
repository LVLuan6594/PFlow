import { NextRequest,NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readData,writeData } from "@/lib/storage";
import { mkdir,writeFile } from "node:fs/promises";
import path from "node:path";
export async function POST(req:NextRequest,{params}:{params:{id:string}}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Chưa đăng nhập"},{status:401});
 const projects=await readData<any[]>("projects");
 const project=projects.find(p=>p.id===params.id);
 if(!project)return NextResponse.json({error:"Không tìm thấy dự án"},{status:404});
 if(user.role==="business"&&project.businessId!==user.id)return NextResponse.json({error:"Không thể tải phụ lục cho dự án không do bạn tạo"},{status:403});
 const form=await req.formData();const file=form.get("file");if(!(file instanceof File))return NextResponse.json({error:"Thiếu file"},{status:400});
 const ext=path.extname(file.name).toLowerCase();if(![".xlsx",".xls",".docx",".doc",".pdf"].includes(ext))return NextResponse.json({error:"Chỉ nhận Excel, Word, PDF"},{status:400});
 if(file.size>10*1024*1024)return NextResponse.json({error:"Dung lượng tối đa 10MB"},{status:400});
 const dir=path.join(process.cwd(),"storage","uploads");await mkdir(dir,{recursive:true});const safe=`${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;await writeFile(path.join(dir,safe),Buffer.from(await file.arrayBuffer()));
 const docs=await readData<any[]>("documents");const doc={id:`doc_${Date.now()}`,projectId:params.id,fileName:file.name,storedName:safe,size:file.size,type:ext,uploadedBy:user.id,uploadedAt:new Date().toISOString()};docs.push(doc);await writeData("documents",docs);
 return NextResponse.json({data:doc},{status:201});
}

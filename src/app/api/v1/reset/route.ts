import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import fs from "node:fs/promises";
import path from "node:path";
export async function POST(){
 const user=await getCurrentUser();if(!user || user.role!=="leader")return NextResponse.json({error:"Chỉ Lãnh đạo được reset demo"},{status:403});
 const backup=path.join(process.cwd(),"seed");const data=path.join(process.cwd(),"data");
 const files=await fs.readdir(backup);for(const f of files)await fs.copyFile(path.join(backup,f),path.join(data,f));
 return NextResponse.json({ok:true});
}

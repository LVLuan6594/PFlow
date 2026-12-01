import { NextRequest, NextResponse } from "next/server";
import { readData } from "@/lib/storage";
import { createHash } from "node:crypto";
export async function POST(req:NextRequest) {
  const {username,password}=await req.json();
  if (!username || !password) return NextResponse.json({error:"Vui lòng nhập tài khoản và mật khẩu."},{status:400});
  const users=await readData<any[]>("users");
  const hash="sha256:"+createHash("sha256").update(password).digest("hex");
  const user=users.find(u=>u.username===username && u.passwordHash===hash);
  if (!user) return NextResponse.json({error:"Tên đăng nhập hoặc mật khẩu không đúng."},{status:401});
  const res=NextResponse.json({user:{id:user.id,username:user.username,name:user.name,role:user.role,roleLabel:user.roleLabel}});
  const secureCookie = req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set("pflow_demo_user",user.id,{httpOnly:true,sameSite:"lax",secure:secureCookie,path:"/",maxAge:60*60*12});
  return res;
}

"use client";
import {useEffect,useState} from "react";
import {FolderKanban,Clock3,AlertTriangle,CheckCircle2,PauseCircle,Plus,ArrowUpRight} from "lucide-react";
import Link from "next/link";
import {PageTitle,Progress,Status} from "@/components/ui";
import type {Project} from "@/types";
export default function Dashboard(){
 const [projects,setProjects]=useState<any[]>([]),[user,setUser]=useState<any>(null),[summary,setSummary]=useState<any>({}),[loading,setLoading]=useState(true);
 useEffect(()=>{Promise.all([fetch("/api/v1/dashboard/overview").then(r=>r.json()),fetch("/api/v1/auth/me").then(r=>r.json())]).then(([p,u])=>{setProjects(p.data||[]);setSummary(p.summary||{});setUser(u.user)}).finally(()=>setLoading(false))},[]);
 const count=(s:string)=>projects.filter(p=>p.status===s).length;
 const nearingDeadline=projects.filter(p=>{
  if(p.status==="Hoàn thành") return false;
  const progress=typeof p.progress==="number"?p.progress:0;
  const days=(new Date(p.dueDate).getTime()-Date.now())/86400000;
  return days>=0&&days<=7&&progress<100;
 });
 const cards=user?.role==="business"
  ?[{label:"Dự án tôi đã tạo",value:projects.length,icon:FolderKanban,color:"text-blue-600",bg:"bg-blue-50"},{label:"Sắp trễ hạn",value:nearingDeadline.length,icon:AlertTriangle,color:"text-amber-600",bg:"bg-amber-50"},{label:"Đã nghiệm thu",value:count("Hoàn thành"),icon:CheckCircle2,color:"text-green-600",bg:"bg-green-50"}]
  :user?.role==="pm"
  ?[{label:"Dự án tôi quản lý",value:summary.totalProjects||0,icon:FolderKanban,color:"text-blue-600",bg:"bg-blue-50"},{label:"Đang triển khai",value:summary.activeProjects||0,icon:Clock3,color:"text-cyan-600",bg:"bg-cyan-50"},{label:"Chức năng chưa giao",value:summary.unassignedFunctions||0,icon:AlertTriangle,color:"text-amber-600",bg:"bg-amber-50"},{label:"Công việc quá hạn",value:summary.overdueTasks||0,icon:PauseCircle,color:"text-red-600",bg:"bg-red-50"},{label:"Hoàn thành",value:summary.completedProjects||0,icon:CheckCircle2,color:"text-green-600",bg:"bg-green-50"}]
  :[{label:"Tổng số dự án",value:projects.length,icon:FolderKanban,color:"text-blue-600",bg:"bg-blue-50"},{label:"Đang triển khai",value:count("Đang triển khai"),icon:Clock3,color:"text-cyan-600",bg:"bg-cyan-50"},{label:"Có nguy cơ chậm",value:count("Có nguy cơ chậm"),icon:AlertTriangle,color:"text-amber-600",bg:"bg-amber-50"},{label:"Chậm tiến độ",value:count("Chậm tiến độ"),icon:PauseCircle,color:"text-red-600",bg:"bg-red-50"},{label:"Hoàn thành",value:count("Hoàn thành"),icon:CheckCircle2,color:"text-green-600",bg:"bg-green-50"}];
 return <><PageTitle title={`Xin chào${user?`, ${user.name}`:""}!`} desc={user?.role==="business"?"Tổng quan các dự án do bạn tạo và các cảnh báo cần theo dõi.":user?.role==="pm"?"Thống kê các dự án được giao cho bạn quản lý và công việc cần theo dõi.":"Tổng quan tình hình triển khai các dự án."} action={<Link className="btn btn-primary" href="/projects"><Plus size={18}/>{user?.role==="business"?"Tạo dự án":"Xem dự án"}</Link>}/>
 <div className={`kpi-grid mb-7 grid ${user?.role==="business"?"grid-cols-3":"grid-cols-5"} gap-4`}>{cards.map(c=><div className="card p-5" key={c.label}><div className={`mb-4 inline-flex rounded-xl p-3 ${c.bg} ${c.color}`}><c.icon size={22}/></div><div className="text-3xl font-bold text-slate-900">{c.value}</div><div className="mt-1 text-sm text-slate-500">{c.label}</div></div>)}</div>
 {user?.role==="business"&&nearingDeadline.length>0&&<section className="card mb-5 border-amber-200 bg-amber-50 p-5"><h2 className="font-bold text-amber-900">Dự án sắp trễ hạn</h2><div className="mt-3 space-y-2">{nearingDeadline.map(p=><Link key={p.id} href={`/projects/${p.id}`} className="flex flex-wrap justify-between gap-2 rounded-lg bg-white px-4 py-3 text-sm"><b>{p.code} · {p.name}</b><span className="text-amber-700">Hạn: {p.dueDate}</span></Link>)}</div></section>}
 <section className="card overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="text-lg font-bold">Danh sách dự án</h2><p className="text-sm text-slate-500">Tiến độ tổng thể của các dự án trong phạm vi truy cập.</p></div><Link href="/projects" className="text-sm font-semibold text-[#1f5ca9]">Xem tất cả <ArrowUpRight className="inline" size={16}/></Link></div>
 {loading?<div className="p-8 text-slate-500">Đang tải dữ liệu...</div>:<div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="bg-slate-50 text-sm text-slate-500"><tr>{["Mã dự án","Tên dự án","Đơn vị","Hạn hoàn thành","Tiến độ","Trạng thái",""].map(x=><th className="px-5 py-4 font-semibold" key={x}>{x}</th>)}</tr></thead><tbody>{projects.map((p:any)=><tr key={p.id} className="border-t border-slate-100 hover:bg-blue-50/40"><td className="px-5 py-4 font-semibold text-[#1f5ca9]">{p.code}</td><td className="px-5 py-4"><div className="font-semibold text-slate-800">{p.name}</div></td><td className="px-5 py-4 text-slate-600">{p.customer}</td><td className="px-5 py-4 text-slate-600">{p.dueDate}</td><td className="px-5 py-4"><Progress value={p.progress}/></td><td className="px-5 py-4"><Status value={p.status}/></td><td className="px-5 py-4"><Link href={`/projects/${p.id}`} className="text-sm font-semibold text-[#1f5ca9]">Chi tiết</Link></td></tr>)}</tbody></table>{!projects.length&&<div className="p-8 text-center text-slate-500">Chưa có dự án.</div>}</div>}</section>
 </>;
}

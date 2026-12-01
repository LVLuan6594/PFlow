"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {LayoutDashboard,FolderKanban,CalendarDays,ListChecks,ChartNoAxesCombined,Handshake,Bell,FileText,Settings,LogOut,Menu,PanelLeftClose,PanelLeftOpen,ChevronRight,UserRound,Workflow} from "lucide-react";
import type {User} from "@/types";
import NotificationBell from "@/components/notification-bell";
const nav=[{label:"Tổng quan",href:"/dashboard",icon:LayoutDashboard},{label:"Dự án",href:"/projects",icon:FolderKanban},{label:"Kế hoạch & Gantt",href:"/planning",icon:CalendarDays},{label:"Công việc",href:"/tasks",icon:ListChecks},{label:"Theo dõi tiến độ",href:"/progress",icon:ChartNoAxesCombined},{label:"Phối hợp & vấn đề",href:"/issues",icon:Handshake},{label:"Nhắc việc",href:"/reminders",icon:Bell},{label:"Báo cáo & nghiệm thu",href:"/reports",icon:FileText},{label:"BPMN & quy trình",href:"/workflow",icon:Workflow},{label:"Quản trị",href:"/admin",icon:Settings}];
export default function AppShell({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<User|null>(null),[collapsed,setCollapsed]=useState(false),[mobile,setMobile]=useState(false);const path=usePathname(),router=useRouter();
 useEffect(()=>{fetch("/api/v1/auth/me").then(r=>r.json()).then(j=>{if(!j.user){router.replace("/login");return}setUser(j.user);if(j.user.role==="business"&&!["/dashboard","/projects"].some(p=>path===p||path.startsWith(p+"/")))router.replace("/dashboard")}).catch(()=>router.replace("/login"))},[router,path]);
 async function logout(){await fetch("/api/v1/auth/logout",{method:"POST"});router.push("/login");router.refresh()}
 if(!user)return <div className="flex min-h-screen items-center justify-center text-slate-500">Đang tải PFlow...</div>;
 const roleNames:Record<string,string>={business:"Nhân viên Kinh doanh",pm:"Quản lý dự án",member:"Nhân viên Lập trình",leader:"Lãnh đạo"};
 const visible=nav.filter(n=>{
  if(user.role==="business") return ["/dashboard","/projects"].includes(n.href);
  if(user.role==="leader") return n.href!=="/workflow";
  return n.href!=="/admin";
 }).map(n=>user.role==="member"&&n.href==="/tasks"?{...n,label:"Công việc của tôi"}:n);
 return <div className="app-shell flex min-h-screen">
  {mobile&&<button aria-label="Đóng menu" className="fixed inset-0 z-20 bg-slate-950/40 lg:hidden" onClick={()=>setMobile(false)}/>}
  <aside className={`sidebar fixed inset-y-0 left-0 z-30 flex-col border-r border-slate-200 bg-white transition-all ${mobile?"flex":"hidden lg:flex"} ${collapsed?"w-[84px]":"w-[260px]"}`}>
   <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-5"><div className="rounded-xl bg-[#1f5ca9] p-2 text-white"><FolderKanban size={23}/></div>{!collapsed&&<div><div className="text-xl font-bold text-[#1f5ca9]">PFlow</div><div className="text-[11px] text-slate-400">Project Flow</div></div>}</div>
   <div className="px-4 py-5">{!collapsed&&<div className="mb-3 px-2 text-xs font-bold uppercase tracking-wider text-slate-400">Không gian làm việc</div>}{visible.map(n=><Link key={n.href} href={n.href} onClick={()=>setMobile(false)} className={`sidebar-link mb-1 ${path===n.href||path.startsWith(n.href+"/")?"active":""}`} title={collapsed?n.label:undefined}><n.icon size={19}/>{!collapsed&&<span>{n.label}</span>}</Link>)}</div>
   <div className="mt-auto border-t border-slate-100 p-4"><button onClick={()=>setCollapsed(!collapsed)} className="sidebar-link w-full">{collapsed?<PanelLeftOpen size={19}/>:<PanelLeftClose size={19}/>}{!collapsed&&"Thu gọn menu"}</button></div>
  </aside>
  <div className={`main-area min-w-0 flex-1 transition-all ${collapsed?"ml-[84px]":"ml-[260px]"}`}>
   <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-7 backdrop-blur">
    <div className="flex items-center gap-3"><button className="lg:hidden" onClick={()=>setMobile(!mobile)}><Menu/></button><div><div className="font-semibold text-slate-800">{nav.find(n=>path===n.href||path.startsWith(n.href+"/"))?.label||"PFlow"}</div><div className="text-xs text-slate-400">Quản lý và điều phối tiến độ triển khai dự án</div></div></div>
    <div className="flex items-center gap-4"><NotificationBell/><div className="flex items-center gap-3 border-l border-slate-200 pl-4"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-[#1f5ca9]"><UserRound size={20}/></div><div className="hidden sm:block"><div className="text-sm font-semibold">{user.name}</div><div className="text-xs text-slate-500">{roleNames[user.role]}</div></div><button onClick={logout} title="Đăng xuất" className="ml-1 rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><LogOut size={18}/></button></div></div>
   </header>
   <main className="page-pad p-7">{children}</main>
  </div>
 </div>
}

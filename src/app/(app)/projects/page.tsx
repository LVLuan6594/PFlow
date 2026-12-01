"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {Plus,Search,FolderKanban} from "lucide-react";
import {useData} from "@/components/use-data";
import {PageTitle,Progress,Status,Modal} from "@/components/ui";
function taskProgress(task:any,all:any[]):number{
 const children=all.filter(t=>t.parentId===task.id&&t.status!=="Hủy");
 if(!children.length)return task.progress??0;
 const total=children.reduce((sum,t)=>sum+Math.max(0,t.weight),0);
 if(!total)return 0;
 return Math.round(children.reduce((sum,t)=>sum+taskProgress(t,all)*Math.max(0,t.weight),0)/total);
}
function projectProgress(projectId:string,functions:any[],tasks:any[]):number|null{
 const roots=(fn:any)=>tasks.filter(t=>t.functionId===fn.id&&!t.parentId&&t.status!=="Hủy");
 const valid=functions.filter(f=>f.projectId===projectId).map(fn=>{
  const list=roots(fn);
  if(!list.length)return null;
  const total=list.reduce((sum,t)=>sum+Math.max(0,t.weight),0);
  if(!total)return null;
  return {weight:Math.max(0,fn.weight),progress:Math.round(list.reduce((sum,t)=>sum+taskProgress(t,tasks)*Math.max(0,t.weight),0)/total)};
 }).filter(Boolean) as {weight:number;progress:number}[];
 if(!valid.length)return null;
 const total=valid.reduce((sum,x)=>sum+x.weight,0);
 if(!total)return null;
 return Math.round(valid.reduce((sum,x)=>sum+x.progress*x.weight,0)/total);
}
export default function ProjectsPage(){
 const {data,reload,loading}=useData<any>("projects");const [q,setQ]=useState(""),[status,setStatus]=useState("Tất cả"),[open,setOpen]=useState(false);
 const {data:functions}=useData<any>("project_functions");
 const {data:tasks}=useData<any>("tasks");
 const [form,setForm]=useState({code:"",name:"",customer:"",managerId:"",startDate:"2026-12-01",dueDate:"2027-02-28",description:""});
 const [files,setFiles]=useState<File[]>([]);
 const [error,setError]=useState("");
 const [user,setUser]=useState<any>(null);
 const [managers,setManagers]=useState<any[]>([]);
 useEffect(()=>{Promise.all([fetch("/api/v1/auth/me").then(r=>r.json()),fetch("/api/v1/users").then(r=>r.json())]).then(([me,roster])=>{setUser(me.user);setManagers((roster.data||[]).filter((item:any)=>item.role==="pm"))})},[]);
 const filtered=useMemo(()=>data.filter(p=>(`${p.code} ${p.name} ${p.customer}`).toLowerCase().includes(q.toLowerCase())&&(status==="Tất cả"||p.status===status)),[data,q,status]);
 async function save(e:React.FormEvent){
  e.preventDefault();setError("");
  if(!form.code.trim()||!form.name.trim()||!form.customer.trim())return setError("Vui lòng nhập mã hợp đồng, tên dự án và tên khách hàng.");
  if(!form.managerId)return setError("Vui lòng chọn Quản lý dự án tiếp nhận hồ sơ.");
  const r=await fetch("/api/v1/projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,status:"Chờ phân công",plannedProgress:0,businessId:user?.id||"u1"})});
  const j=await r.json();
  if(!r.ok)return setError(j.error||"Không thể tạo dự án.");
  for(const file of files){
   const fd=new FormData();fd.append("file",file);
   const upload=await fetch(`/api/v1/projects/${j.data.id}/documents`,{method:"POST",body:fd});
   if(!upload.ok){const result=await upload.json();return setError(result.error||"Không thể tải một số phụ lục.");}
  }
  setOpen(false);setFiles([]);setForm({code:"",name:"",customer:"",managerId:"",startDate:"2026-12-01",dueDate:"2027-02-28",description:""});reload();
 }
 return <><PageTitle title="Quản lý dự án" desc={user?.role==="business"?"Các dự án do bạn tạo và theo dõi tiến độ đến nghiệm thu.":user?.role==="pm"?"Các hồ sơ được Kinh doanh giao cho bạn để lập kế hoạch và phân công.":"Theo dõi các dự án trong phạm vi truy cập."} action={user?.role==="business"?<button onClick={()=>setOpen(true)} className="btn btn-primary"><Plus size={18}/> Tạo dự án</button>:null}/>
 <div className="card mb-5 flex flex-wrap gap-3 p-4"><div className="relative min-w-[230px] flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={18}/><input className="input pl-10" placeholder="Tìm mã hoặc tên dự án..." value={q} onChange={e=>setQ(e.target.value)}/></div><select className="input max-w-[220px]" value={status} onChange={e=>setStatus(e.target.value)}>{["Tất cả","Chờ phân công","Chờ lập kế hoạch","Đang triển khai","Có nguy cơ chậm","Chậm tiến độ","Hoàn thành","Tạm dừng"].map(s=><option key={s}>{s}</option>)}</select></div>
 <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map(p=>{const progress=projectProgress(p.id,functions,tasks);return <Link href={`/projects/${p.id}`} key={p.id} className="card p-5 transition hover:-translate-y-1 hover:shadow-lg"><div className="flex items-start justify-between"><div className="rounded-xl bg-blue-50 p-3 text-[#1f5ca9]"><FolderKanban/></div><Status value={p.status}/></div><div className="mt-4 text-sm font-semibold text-[#1f5ca9]">{p.code}</div><h3 className="mt-1 text-lg font-bold text-slate-900">{p.name}</h3><p className="mt-1 text-sm text-slate-500">{p.customer}</p><div className="mt-5"><div className="mb-2 flex justify-between text-sm text-slate-500"><span>Tiến độ tổng thể</span><b className="text-slate-800">{progress===null?"—":`${progress}%`}</b></div><Progress value={progress}/></div><div className="mt-5 flex justify-between border-t pt-4 text-sm text-slate-500"><span>Hạn hoàn thành</span><b>{p.dueDate}</b></div></Link>})}</div>
 {loading&&<p className="mt-6 text-slate-500">Đang tải...</p>}
 {open&&<Modal title="Tạo dự án mới" onClose={()=>setOpen(false)}><form onSubmit={save} className="grid gap-4">
  <label className="text-sm font-semibold">Mã hợp đồng của dự án<input required className="input mt-1" value={form.code} onChange={e=>setForm({...form,code:e.target.value})}/></label>
  <label className="text-sm font-semibold">Tên dự án<input required className="input mt-1" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
  <label className="text-sm font-semibold">Tên khách hàng<input required className="input mt-1" value={form.customer} onChange={e=>setForm({...form,customer:e.target.value})}/></label>
  <label className="text-sm font-semibold">Quản lý dự án tiếp nhận<select required className="input mt-1" value={form.managerId} onChange={e=>setForm({...form,managerId:e.target.value})}><option value="">Chọn Quản lý dự án</option>{managers.map(manager=><option key={manager.id} value={manager.id}>{manager.name}</option>)}</select>{!managers.length&&<span className="mt-1 block font-normal text-amber-700">Chưa có tài khoản Quản lý dự án để nhận hồ sơ.</span>}</label>
  <div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold">Ngày bắt đầu hợp đồng<input type="date" className="input mt-1" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></label><label className="text-sm font-semibold">Ngày kết thúc hợp đồng<input type="date" className="input mt-1" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label></div>
  <label className="text-sm font-semibold">File phụ lục chức năng<input type="file" multiple accept=".xlsx,.xls,.doc,.docx,.pdf" className="input mt-1" onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>
  <label className="text-sm font-semibold">Mô tả<textarea className="input mt-1" rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
  {error&&<div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
  <button className="btn btn-primary">Lưu dự án và gửi cho Quản lý dự án</button>
 </form></Modal>}
 </>;
}

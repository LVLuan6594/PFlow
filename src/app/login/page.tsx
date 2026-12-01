"use client";
import {useState} from "react";
import {ArrowRight,Eye,EyeOff,Layers3,Workflow,ChartNoAxesCombined,ShieldCheck} from "lucide-react";
import {useRouter} from "next/navigation";
const accounts=[{role:"business",label:"Nhân viên Kinh doanh",username:"kd.demo"},{role:"pm",label:"Quản lý dự án",username:"qlda.demo"},{role:"member",label:"Nhân viên Lập trình",username:"tvda.demo"},{role:"leader",label:"Lãnh đạo",username:"lanhdao.demo"}];
export default function LoginPage(){
 const [username,setUsername]=useState("kd.demo"),[password,setPassword]=useState("1234@1234"),[show,setShow]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(false);const router=useRouter();
 async function submit(e:React.FormEvent){e.preventDefault();setLoading(true);setError("");try{const r=await fetch("/api/v1/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});const j=await r.json();if(!r.ok)throw new Error(j.error);router.push("/dashboard");router.refresh()}catch(e:any){setError(e.message||"Không thể đăng nhập")}finally{setLoading(false)}}
 return <main className="min-h-screen grid lg:grid-cols-[1.08fr_.92fr] bg-white">
  <section className="relative hidden lg:flex flex-col justify-between overflow-hidden p-14 text-white" style={{background:"radial-gradient(circle at 78% 22%,#27b7e8 0,transparent 26%),linear-gradient(135deg,#123e78 0%,#1f5ca9 55%,#082e60 100%)"}}>
   <div className="absolute inset-0 opacity-20" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.2) 1px,transparent 1px)",backgroundSize:"48px 48px"}}/>
   <div className="relative z-10 flex items-center gap-3"><div className="rounded-xl bg-white/15 p-3"><Layers3 size={30}/></div><span className="text-2xl font-bold tracking-wide">PFlow</span></div>
   <div className="relative z-10 max-w-2xl"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm"><Workflow size={17}/> Project coordination platform</div><h1 className="text-5xl font-bold leading-tight">Quản lý dự án.<br/><span className="text-cyan-200">Kết nối tiến độ.</span></h1><p className="mt-6 max-w-xl text-lg leading-8 text-blue-100">Kết nối Kinh doanh – Dự án – Lãnh đạo trên một nền tảng thống nhất.</p>
    <div className="mt-12 grid grid-cols-3 gap-4">{[{icon:ChartNoAxesCombined,title:"Theo dõi",sub:"Tiến độ tập trung"},{icon:Workflow,title:"Điều phối",sub:"Phối hợp rõ ràng"},{icon:ShieldCheck,title:"Kiểm soát",sub:"Dữ liệu minh bạch"}].map(x=><div key={x.title} className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur"><x.icon size={24}/><div className="mt-3 font-semibold">{x.title}</div><div className="mt-1 text-sm text-blue-100">{x.sub}</div></div>)}</div>
   </div><div className="relative z-10 text-sm text-blue-100">PFlow · Bản demo quản lý và điều phối tiến độ triển khai dự án</div>
  </section>
  <section className="flex items-center justify-center px-6 py-12"><div className="w-full max-w-md">
   <div className="mb-10 lg:hidden"><div className="text-3xl font-bold text-[#1f5ca9]">PFlow</div><p className="mt-1 text-slate-500">Quản lý và điều phối tiến độ triển khai dự án</p></div>
   <div className="mb-8"><div className="text-sm font-semibold uppercase tracking-wider text-[#00a3df]">Chào mừng bạn</div><h2 className="mt-2 text-3xl font-bold text-slate-900">Đăng nhập hệ thống</h2><p className="mt-2 text-slate-500">Chọn vai trò demo hoặc nhập tài khoản của bạn.</p></div>
   <form onSubmit={submit} className="space-y-5">
    <div><label className="mb-2 block font-semibold">Vai trò truy cập demo</label><select className="input" value={accounts.find(a=>a.username===username)?.role||"business"} onChange={e=>{const a=accounts.find(x=>x.role===e.target.value)!;setUsername(a.username);setPassword("1234@1234")}}>{accounts.map(a=><option key={a.role} value={a.role}>{a.label}</option>)}</select></div>
    <div><label className="mb-2 block font-semibold">Tên đăng nhập</label><input className="input" value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required/></div>
    <div><label className="mb-2 block font-semibold">Mật khẩu</label><div className="relative"><input className="input pr-12" type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/><button type="button" onClick={()=>setShow(!show)} className="absolute right-3 top-3 text-slate-500">{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></div>
    {error&&<div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <button disabled={loading} className="btn btn-primary w-full py-3 text-base">{loading?"Đang đăng nhập...":"Đăng nhập"} <ArrowRight size={18}/></button>
   </form>
   <div className="mt-7 rounded-xl bg-blue-50 p-4 text-sm text-slate-600"><div className="font-semibold text-[#1f5ca9]">Tài khoản demo</div><p className="mt-1">Mật khẩu dùng chung: <b>1234@1234</b></p><p className="mt-1 text-xs">Dữ liệu minh họa phục vụ trải nghiệm hệ thống.</p></div>
   <p className="mt-8 text-center text-xs text-slate-400">© 2026 PFlow · Project Flow</p>
  </div></section>
 </main>
}

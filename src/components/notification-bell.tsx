"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";

export default function NotificationBell() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/notifications", { cache: "no-store" });
      if (response.ok) {
        const result = await response.json();
        setItems(result.data || []);
      }
    } catch { /* The bell can retry on its next poll. */ }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 15000);
    return () => window.clearInterval(timer);
  }, [load]);

  const unread = items.filter(item => !(item.readAt || item.read)).length;
  const hrefFor = (item: any) => item.projectId
    ? `/projects/${item.projectId}${item.taskId ? `?taskId=${encodeURIComponent(item.taskId)}` : "?tab=functions"}`
    : "/dashboard";

  async function markRead(item: any) {
    if (item.readAt || item.read) return;
    await fetch(`/api/v1/notifications/${item.id}/read`, { method: "POST" });
    setItems(current => current.map(value => value.id === item.id ? { ...value, read: true, readAt: new Date().toISOString() } : value));
  }

  return <div className="relative">
    <button aria-label={`Thông báo${unread ? `, ${unread} chưa đọc` : ""}`} onClick={() => setOpen(value => !value)} className="relative rounded-xl p-2 text-slate-500 hover:bg-blue-50">
      <Bell size={20}/>{unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white">{unread > 99 ? "99+" : unread}</span>}
    </button>
    {open && <div className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b px-4 py-3"><b>Thông báo</b><button onClick={load} className="text-sm font-semibold text-[#1f5ca9]">Làm mới</button></div>
      <div className="max-h-[min(70vh,520px)] overflow-y-auto">
        {!items.length && <p className="p-6 text-center text-sm text-slate-500">Chưa có thông báo.</p>}
        {items.map(item => <Link key={item.id} href={hrefFor(item)} onClick={async event => { event.preventDefault(); await markRead(item); setOpen(false); router.push(hrefFor(item)); }} className={`block border-b px-4 py-3 hover:bg-blue-50 ${item.readAt || item.read ? "bg-white" : "bg-blue-50/70"}`}>
          <div className="flex items-start gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.readAt || item.read ? "bg-transparent" : "bg-blue-600"}`}/><div className="min-w-0"><div className="font-semibold text-slate-800">{item.title}</div><p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{item.content}</p><div className="mt-1 text-xs text-slate-400">{item.projectName} · {new Date(item.createdAt).toLocaleString("vi-VN")}</div></div></div>
        </Link>)}
      </div>
    </div>}
  </div>;
}

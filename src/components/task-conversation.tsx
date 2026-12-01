"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, Send, ShieldAlert } from "lucide-react";
import { Modal } from "@/components/ui";

export default function TaskConversation({ task, userId, onClose, onChanged }: { task: any; userId: string; onClose: () => void; onChanged?: () => void }) {
  const [comments, setComments] = useState<any[]>([]);
  const [updates, setUpdates] = useState<any[]>([]);
  const [issueOpen, setIssueOpen] = useState(Boolean(task.hasIssue));
  const [content, setContent] = useState("");
  const [isIssueReport, setIsIssueReport] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [commentResponse, updateResponse] = await Promise.all([
        fetch(`/api/v1/tasks/${task.id}/comments`, { cache: "no-store" }),
        fetch(`/api/v1/tasks/${task.id}/updates`, { cache: "no-store" }),
      ]);
      const [commentResult, updateResult] = await Promise.all([commentResponse.json(), updateResponse.json()]);
      if (commentResponse.ok) setComments(commentResult.data || []);
      if (updateResponse.ok) setUpdates(updateResult.data || []);
      if (!commentResponse.ok) setError(commentResult.error || "Không thể tải trao đổi.");
    } catch { setError("Không thể kết nối để tải trao đổi."); }
  }, [task.id]);

  useEffect(() => setIssueOpen(Boolean(task.hasIssue)), [task.hasIssue]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 8000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, isIssueReport }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Không gửi được tin nhắn.");
      if (isIssueReport) setIssueOpen(true);
      setContent("");
      setIsIssueReport(false);
      await refresh();
      onChanged?.();
    } catch (cause: any) { setError(cause.message); }
    finally { setSending(false); }
  }

  async function resolveIssue() {
    const response = await fetch(`/api/v1/tasks/${task.id}/issue`, { method: "PATCH" });
    const result = await response.json();
    if (!response.ok) { setError(result.error || "Không cập nhật được khó khăn."); return; }
    setIssueOpen(false);
    setError("");
    onChanged?.();
    await refresh();
  }

  return <Modal title={`Trao đổi chức năng · ${task.name}`} onClose={onClose}>
    <div className="space-y-4">
      {issueOpen && <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><span className="flex items-center gap-2 font-semibold"><ShieldAlert size={17}/> Đang có khó khăn cần xử lý</span><button onClick={resolveIssue} className="btn btn-outline !py-2"><CheckCircle2 size={15}/> Đánh dấu đã giải quyết</button></div>}
      <div className="max-h-[38vh] space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3">
        {!comments.length && <p className="py-5 text-center text-sm text-slate-500">Chưa có trao đổi. Bạn có thể gửi tin nhắn hoặc báo cáo khó khăn.</p>}
        {comments.map(comment => <div key={comment.id} className={`flex ${comment.senderId === userId ? "justify-end" : "justify-start"}`}>
          <div className={`max-w-[88%] rounded-2xl p-3 ${comment.isIssueReport ? "border border-red-200 bg-red-50" : comment.senderId === userId ? "bg-blue-100" : "bg-white"}`}>
            {comment.isIssueReport && <div className="mb-1 flex items-center gap-1 text-xs font-bold text-red-700"><ShieldAlert size={13}/> Báo cáo khó khăn</div>}
            <div className="whitespace-pre-wrap text-sm text-slate-800">{comment.content}</div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500"><b>{comment.senderName}</b><span>{comment.senderRole}</span><span>{new Date(comment.createdAt).toLocaleString("vi-VN")}</span>{comment.senderId === userId && <span>{comment.isRead ? "Đã đọc" : "Đã gửi"}</span>}</div>
          </div>
        </div>)}
      </div>
      <details className="rounded-xl border bg-white" open>
        <summary className="flex cursor-pointer list-none items-center gap-2 p-3 font-semibold"><MessageCircle size={17}/> Lịch sử tiến độ ({updates.length})</summary>
        <div className="max-h-36 space-y-2 overflow-y-auto border-t p-3">{!updates.length?<p className="text-sm text-slate-500">Chưa có cập nhật tiến độ.</p>:updates.slice().reverse().map(update=><div key={update.id} className="text-sm"><b>{update.updaterName}</b><span className="mx-2 text-slate-500">{update.progress}% · {update.status}</span><span className="text-xs text-slate-400">{new Date(update.createdAt).toLocaleString("vi-VN")}</span>{update.note&&<p className="mt-0.5 text-slate-600">{update.note}</p>}</div>)}</div>
      </details>
      <form onSubmit={send} className="space-y-2">
        <textarea className="input" rows={3} maxLength={4000} placeholder="Viết trao đổi với Quản lý dự án..." value={content} onChange={e=>setContent(e.target.value)}/>
        <div className="flex flex-wrap items-center justify-between gap-2"><label className="flex items-center gap-2 text-sm font-semibold text-red-700"><input type="checkbox" checked={isIssueReport} onChange={e=>setIsIssueReport(e.target.checked)}/> Báo cáo khó khăn / cần hỗ trợ</label><button className="btn btn-primary" disabled={sending||!content.trim()}><Send size={16}/>{sending?"Đang gửi...":"Gửi"}</button></div>
      </form>
      {error&&<p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  </Modal>;
}

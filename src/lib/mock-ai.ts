export type ExtractedFunction = { code:string; name:string; description:string; source:string };
export async function analyzeDocument(fileName:string, text:string): Promise<{provider:"mock"; summary:string; functions:ExtractedFunction[]}> {
  const lines = text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const candidates = lines.filter(x=>/quản lý|danh mục|báo cáo|tra cứu|cập nhật|phân quyền|thống kê/i.test(x)).slice(0,8);
  const functions = (candidates.length ? candidates : ["Quản lý người dùng","Quản lý danh mục","Báo cáo thống kê"]).map((name,i)=>({
    code:`AI-${String(i+1).padStart(2,"0")}`, name:name.replace(/^[-•\d. ]+/,"").slice(0,80),
    description:"Nội dung được trích xuất mô phỏng; vui lòng kiểm tra và xác nhận.", source:fileName
  }));
  return {provider:"mock",summary:"Đây là kết quả mô phỏng từ Mock AI Service. Người dùng cần kiểm tra trước khi xác nhận.",functions};
}

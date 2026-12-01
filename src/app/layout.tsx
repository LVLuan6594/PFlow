import "./globals.css";
import type { Metadata } from "next";
export const metadata:Metadata={title:"PFlow – Project Flow",description:"Quản lý và điều phối tiến độ triển khai dự án"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="vi"><body>{children}</body></html>}

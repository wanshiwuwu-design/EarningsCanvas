import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "EarningsCanvas｜财报视觉工作台",
  description: "查阅十二家公司的财务趋势、利润流向和原始报表，编辑并导出高清图片。",
};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="zh-CN"><body>{children}</body></html>;
}

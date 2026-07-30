import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FinCanvas｜财报视觉工作台",
  description:
    "选择公司与财季，自动生成分部营收趋势和利润流向图，并导出高清 PNG。",
  openGraph: {
    title: "FinCanvas｜把财报变成一张好图",
    description:
      "选择公司与财季，自动生成分部营收趋势和利润流向图。",
    type: "website",
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "FinCanvas｜把财报变成一张好图",
    description:
      "选择公司与财季，自动生成分部营收趋势和利润流向图。",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

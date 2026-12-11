import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Footer, Header } from "@/components/header";
import "./globals.css";

const font = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam",
});

export const metadata: Metadata = {
  title: { default: "Vivu – Đặt khách sạn, vé máy bay, xe khách, tàu hoả", template: "%s · Vivu" },
  description: "Đi muôn nơi, vui muôn kiểu. Đặt phòng khách sạn, resort, homestay trên khắp Việt Nam với giá tốt.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${font.variable} h-full antialiased`} style={{ fontFamily: "var(--font-be-vietnam)" }}>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}


import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteShell } from "@/components/site-shell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "GreenBasket | Fresh Groceries, Delivered",
    template: "%s | GreenBasket",
  },
  description:
    "Shop fresh groceries and everyday essentials with GreenBasket. Discover quality products from trusted stores.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#fafaf7] font-sans text-[#202c20]">
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}

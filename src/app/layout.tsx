import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { APP_NAME } from "@/lib/config";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Understand your credit report and fix what is holding your score back.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={figtree.variable}>
      <body>{children}</body>
    </html>
  );
}

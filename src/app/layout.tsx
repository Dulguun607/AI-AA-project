import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ул мөр",
  description: "Gmail-ээс захиалга, бүртгэлээ илрүүлж мөнгө ба эрсдэлээ хар.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <body className="min-h-screen bg-bg text-text">{children}</body>
    </html>
  );
}

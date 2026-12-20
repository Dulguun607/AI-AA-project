import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Сошиал мөр",
  description: "Gmail-ээс захиалга, бүртгэлээ илрүүлж мөнгө ба эрсдэлээ хар.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" suppressHydrationWarning>
      <head>
        {/* Харанхуй горимыг будахаас өмнө хэрэглэнэ (анивчихгүй) */}
        <script dangerouslySetInnerHTML={{ __html: `try{var q=new URLSearchParams(location.search).get("theme");if(q==="dark"||q==="light")localStorage.setItem("ulmur.theme",q);if(localStorage.getItem("ulmur.theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body className="min-h-screen bg-bg text-text">{children}</body>
    </html>
  );
}

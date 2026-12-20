"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Status } from "./useStatus";
import { Logo } from "./icons";

export function TopBar({ status }: { status: Status | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between px-4 sm:px-6">
        <Link href={status?.loggedIn ? "/home" : "/"} aria-label="Сошиал мөр"><Logo /></Link>
        {status?.loggedIn && (
          <div ref={ref} className="relative">
            <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 rounded-btn px-2 py-1 text-small text-text-2 hover:bg-bg" aria-haspopup="menu" aria-expanded={open}>
              <span className="max-w-[180px] truncate">{status.email}</span>
              <span aria-hidden>▾</span>
            </button>
            {open && (
              <div role="menu" className="absolute right-0 top-10 z-40 w-44 rounded-card border border-border bg-surface py-1 shadow-card">
                <Link role="menuitem" href="/settings" className="block px-4 py-2 hover:bg-bg" onClick={() => setOpen(false)}>Тохиргоо</Link>
                <a role="menuitem" href="/api/auth/logout" className="block px-4 py-2 hover:bg-bg">Гарах</a>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

/** FR-03 — token хүчингүй үед шар судал. Дата нуугдахгүй. */
export function TokenBanner() {
  return (
    <div className="border-b border-risk-yellow/30 bg-risk-yellow-bg">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-8">
        <span className="text-small text-text">Холболт хүчингүй болсон. Дата хэвээр байна.</span>
        <a href="/api/auth/login" className="text-small font-semibold text-brand">Дахин холбох</a>
      </div>
    </div>
  );
}

/** Mock горимыг нуухгүй (DEV_SPEC §14) */
export function MockBanner() {
  return (
    <div className="border-b border-risk-yellow/20 bg-risk-yellow-bg/70">
      <div className="mx-auto max-w-shell px-4 py-2 text-small text-text sm:px-6">
        Туршилтын горим: Gmail холбогдоогүй, жишээ өгөгдөл харуулж байна.
      </div>
    </div>
  );
}

/** Нийтийн хуудасны доод мөр */
export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-2 px-4 py-6 text-small text-text-2 sm:px-6">
        <span>© 2026 Сошиал мөр</span>
        <span>Зөвхөн унших эрх · Захидлын агуулгыг хадгалахгүй</span>
      </div>
    </footer>
  );
}

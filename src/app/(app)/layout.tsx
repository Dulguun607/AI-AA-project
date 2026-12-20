"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TokenBanner } from "@/components/TopBar";
import { useStatus } from "@/components/useStatus";
import { StatusCtx } from "@/components/shellStatus";
import { Icon, Logo, type IconName } from "@/components/icons";
import { ThemeButton, ThemeMenuItem } from "@/components/ThemeToggle";

// §A.1 — табын дараалал нь цаг хугацааны дараалал: Өчигдөр → Өнөөдөр → Маргааш
const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/home", label: "Тойм", icon: "home" },
  { href: "/timeline", label: "Цахим түүх", icon: "timeline" },
  { href: "/money", label: "Төлбөр", icon: "money" },
  { href: "/footprint", label: "Сошиал бүртгэл", icon: "shield" },
  { href: "/security", label: "Аюулгүй байдал", icon: "lock" },
  { href: "/legacy", label: "Сошиал залгамж", icon: "legacy" },
  { href: "/family", label: "Гэр бүл багц", icon: "users" },
];
const SETTINGS = { href: "/settings", label: "Тохиргоо", icon: "settings" as IconName };

// Shell — зүүн талын самбар + талх үйрмэг (breadcrumb) бүхий дээд мөр
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { status, reload } = useStatus();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status && !status.loggedIn) router.replace("/");
  }, [status, router]);

  const current = [...TABS, SETTINGS].find((t) => pathname.startsWith(t.href));

  return (
    <StatusCtx.Provider value={{ status, reload }}>
      <div className="min-h-screen lg:flex">
        {/* Зүүн самбар (том дэлгэц) */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-border bg-surface px-4 py-5 lg:flex">
          <Link href="/home" className="px-2"><Logo /></Link>
          <div className="mt-8 px-2 text-[11px] font-bold uppercase tracking-[0.14em] text-text-2">Ажлын талбар</div>
          <nav className="mt-2 flex flex-col gap-1" aria-label="Үндсэн цэс">
            {TABS.map((t) => <NavItem key={t.href} {...t} active={pathname.startsWith(t.href)} />)}
          </nav>
          <div className="mt-6 px-2 text-[11px] font-bold uppercase tracking-[0.14em] text-text-2">Акаунт</div>
          <nav className="mt-2 flex flex-col gap-1" aria-label="Акаунт">
            <NavItem {...SETTINGS} active={pathname.startsWith(SETTINGS.href)} />
          </nav>
          <div className="mt-auto space-y-3">
            <ConnectionCard mock={!!status?.mock} email={status?.email} tokenValid={status?.tokenValid !== false} />
            <UserMenu email={status?.email} name={status?.name ?? null} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Дээд мөр */}
          <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
            <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-8">
              <div className="flex items-center gap-3 lg:hidden"><Link href="/home"><Logo size="sm" /></Link></div>
              <nav aria-label="Байршил" className="hidden items-center gap-2 text-small lg:flex">
                <span className="text-text-2">Ажлын талбар</span>
                <span className="text-text-2/60">/</span>
                <span className="font-semibold text-navy">{current?.label ?? ""}</span>
              </nav>
              <div className="flex items-center gap-2">
                <ThemeButton />
                {status?.mock ? (
                  <span className="inline-flex items-center gap-1.5 rounded-badge border border-risk-yellow/30 bg-risk-yellow-bg px-3 py-1 text-small font-semibold text-risk-yellow">Туршилтын горим</span>
                ) : status?.loggedIn && status.tokenValid !== false ? (
                  <span className="inline-flex items-center gap-1.5 rounded-badge border border-brand/25 bg-brand/[0.07] px-3 py-1 text-small font-semibold text-brand"><Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} />Gmail холбогдсон</span>
                ) : null}
                <div className="lg:hidden"><UserMenu email={status?.email} name={status?.name ?? null} compact /></div>
              </div>
            </div>
            {/* Жижиг дэлгэцийн таб */}
            <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden" aria-label="Үндсэн таб">
              {TABS.map((t) => {
                const active = pathname.startsWith(t.href);
                return (
                  <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-btn px-3 py-1.5 text-small font-semibold ${active ? "bg-brand/10 text-brand" : "text-text-2"}`}>
                    <Icon name={t.icon} className="h-4 w-4" />{t.label}
                  </Link>
                );
              })}
            </nav>
          </header>
          {status?.loggedIn && status.tokenValid === false && <TokenBanner />}
          <main key={pathname} className="fade-up mx-auto max-w-page px-4 py-8 sm:px-8 sm:py-10">{children}</main>
        </div>
      </div>
    </StatusCtx.Provider>
  );
}

function NavItem({ href, label, icon, active }: { href: string; label: string; icon: IconName; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-btn px-3 py-2.5 text-[15px] font-semibold transition-colors ${active ? "bg-brand/10 text-brand" : "text-text-2 hover:bg-bg hover:text-navy"}`}>
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  );
}

function ConnectionCard({ mock, email, tokenValid }: { mock: boolean; email?: string; tokenValid: boolean }) {
  if (mock) {
    return (
      <div className="rounded-btn border border-risk-yellow/25 bg-risk-yellow-bg px-3 py-2.5">
        <div className="text-small font-semibold text-risk-yellow">Туршилтын горим</div>
        <div className="truncate text-[12px] text-text-2">Жишээ өгөгдөл</div>
      </div>
    );
  }
  return (
    <div className={`rounded-btn px-3 py-2.5 ${tokenValid ? "bg-brand/[0.08]" : "bg-risk-yellow-bg"}`}>
      <div className={`flex items-center gap-1.5 text-small font-semibold ${tokenValid ? "text-brand" : "text-risk-yellow"}`}>
        {tokenValid && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} />}
        {tokenValid ? "Gmail холбогдсон" : "Холболт хүчингүй"}
      </div>
      <div className="truncate text-[12px] text-text-2">{email}</div>
    </div>
  );
}

function UserMenu({ email, name, compact }: { email?: string; name: string | null; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const label = name || email?.split("@")[0] || "";
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}
        className={`flex w-full items-center gap-2.5 rounded-btn px-2 py-2 text-left hover:bg-bg ${compact ? "" : "border border-border"}`}>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-[13px] font-bold uppercase text-lime">{label.charAt(0)}</span>
        {!compact && <span className="min-w-0 flex-1 truncate text-small font-semibold text-navy">{label}</span>}
        <Icon name="chevron" className="h-4 w-4 text-text-2" />
      </button>
      {open && (
        <div role="menu" className={`absolute z-40 w-52 rounded-card border border-border bg-surface py-1 shadow-card ${compact ? "right-0 top-11" : "bottom-12 left-0"}`}>
          <div className="truncate border-b border-border px-4 py-2 text-[12px] text-text-2">{email}</div>
          <Link role="menuitem" href="/settings" className="flex items-center gap-2 px-4 py-2 text-small hover:bg-bg" onClick={() => setOpen(false)}><Icon name="settings" className="h-4 w-4" />Тохиргоо</Link>
          <ThemeMenuItem />
          <a role="menuitem" href="/api/auth/logout" className="flex items-center gap-2 px-4 py-2 text-small hover:bg-bg"><Icon name="logout" className="h-4 w-4" />Гарах</a>
        </div>
      )}
    </div>
  );
}

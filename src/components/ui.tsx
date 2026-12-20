"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";

type Variant = "primary" | "secondary" | "ghost";
const VARIANT: Record<Variant, string> = {
  // Үндсэн: маргад ногоон, цагаан тод бичиг
  primary:
    "bg-brand text-white font-semibold shadow-[0_1px_2px_rgba(0,135,90,.25),0_4px_10px_rgba(0,135,90,.18)] hover:bg-brand-hover active:bg-brand-active disabled:bg-brand/55 disabled:shadow-none",
  // Хоёрдогч: цагаан дэвсгэр, тод хүрээ, хар хөх бичиг
  secondary:
    "bg-surface text-navy font-semibold border-[1.5px] border-[#C3CDE3] shadow-[0_1px_2px_rgba(11,31,94,.06)] hover:border-navy/60 hover:bg-navy/[0.03] active:bg-navy/[0.07] disabled:border-border disabled:text-text-2",
  // Гуравдагч: зөөлөн хөхөвтөр дэвсгэр
  ghost: "bg-navy/[0.06] text-navy font-semibold hover:bg-navy/[0.10] active:bg-navy/[0.15] disabled:text-text-2 disabled:bg-transparent",
};
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-btn px-5 h-11 text-body transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed";

export function Button({ variant = "primary", loading, className = "", children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button className={`${BASE} ${VARIANT[variant]} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "primary", external, className = "", children }: { href: string; variant?: Variant; external?: boolean; className?: string; children: ReactNode }) {
  const cls = `${BASE} ${VARIANT[variant]} ${className}`;
  if (external) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>;
  return <Link href={href} className={cls}>{children}</Link>;
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`spin inline-block h-4 w-4 rounded-full border-2 border-current border-r-transparent ${className}`} />;
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-card border border-border bg-surface shadow-card ${className}`}>{children}</div>;
}

type Tone = "neutral" | "good" | "red" | "yellow" | "brand" | "navy" | "lime";
const TONE: Record<Tone, string> = {
  neutral: "bg-bg text-text-2 border-border",
  good: "bg-good/10 text-good border-good/20",
  red: "bg-risk-red-bg text-risk-red border-risk-red/20",
  yellow: "bg-risk-yellow-bg text-risk-yellow border-risk-yellow/20",
  brand: "bg-brand/10 text-brand border-brand/20",
  navy: "bg-navy/[0.07] text-navy border-navy/15",
  lime: "bg-lime/25 text-[#2F6410] border-lime/40",
};
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-badge border px-2.5 py-0.5 text-small font-medium ${TONE[tone]}`}>{children}</span>;
}

export function StatTile({ value, label, sub, icon, dark }: { value: ReactNode; label: ReactNode; sub?: ReactNode; icon?: IconName; dark?: boolean }) {
  return (
    <div className={`rounded-card p-5 sm:p-6 ${dark ? "bg-navy text-white shadow-[0_8px_24px_rgba(11,31,94,.25)]" : "border border-border bg-surface shadow-card"}`}>
      <div className="flex items-center justify-between gap-2">
        <div className={`text-small font-medium ${dark ? "text-lime" : "text-text-2"}`}>{label}</div>
        {icon && <Icon name={icon} className={`h-[18px] w-[18px] ${dark ? "text-white/60" : "text-text-2"}`} />}
      </div>
      <div className={`num mt-2 text-[30px] font-bold leading-[38px] tracking-tight ${dark ? "text-white" : "text-navy"}`}>{value}</div>
      {sub && <div className={`num mt-1 text-small ${dark ? "text-white/70" : "text-text-2"}`}>{sub}</div>}
    </div>
  );
}

/** Хуудасны толгой: жижиг шошго (eyebrow) → том гарчиг → тайлбар, баруун талд үйлдэл */
export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-2 text-[32px] font-bold leading-[40px] tracking-tight text-navy sm:text-[38px] sm:leading-[46px]">{title}</h1>
        {description && <p className="mt-2 max-w-[62ch] text-text-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Eyebrow({ children, onDark }: { children: ReactNode; onDark?: boolean }) {
  return <div className={`text-[12px] font-bold uppercase tracking-[0.12em] ${onDark ? "text-lime" : "text-brand"}`}>{children}</div>;
}

/** Хар хөх тодотгол самбар (зураг 1–2-ын хэв маяг) */
export function DarkPanel({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-card bg-navy p-6 text-white shadow-[0_10px_30px_rgba(11,31,94,.25)] sm:p-7 ${className}`}>
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/[0.07]" />
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/[0.07]" />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

/** Гарчигтай хүснэгт маягийн карт */
export function SectionCard({ title, count, right, children, footer, className = "" }: { title: ReactNode; count?: number; right?: ReactNode; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <Card className={`overflow-hidden ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 className="text-[16px] font-bold text-navy">{title}</h2>
          {count != null && <span className="num inline-flex h-6 min-w-6 items-center justify-center rounded-badge bg-brand/10 px-2 text-small font-semibold text-brand">{count}</span>}
        </div>
        {right}
      </div>
      {children}
      {footer && <div className="border-t border-border bg-bg/60 px-5 py-4">{footer}</div>}
    </Card>
  );
}

/** Хүснэгтийн баганын толгой */
export function TableHead({ children }: { children: ReactNode }) {
  return <div className="hidden border-b border-border bg-bg/70 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-text-2 sm:flex sm:items-center sm:gap-4">{children}</div>;
}

/** Үйлчилгээний нэрийн эхний үсэгтэй дүрс */
export function ServiceAvatar({ name }: { name: string }) {
  const hues = ["bg-brand/10 text-brand", "bg-navy/[0.08] text-navy", "bg-lime/25 text-[#3F7A12]", "bg-risk-yellow-bg text-risk-yellow"];
  const h = hues[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length];
  return <span aria-hidden className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[15px] font-bold ${h}`}>{name.trim().charAt(0).toUpperCase()}</span>;
}

/** Ногоон мэдэгдлийн судал (амжилт, мэдээлэл) */
export function InfoStrip({ icon = "check", title, children }: { icon?: IconName; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-card border border-brand/20 bg-brand/[0.07] px-4 py-3">
      <Icon name={icon} className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand" />
      <div>
        <div className="font-semibold text-[#00603F]">{title}</div>
        {children && <div className="text-small text-text-2">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon = "○", title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] bg-brand/10 text-[22px] text-brand" aria-hidden>{icon}</div>
      <h3 className="text-[20px] font-bold text-navy">{title}</h3>
      <p className="mt-1 max-w-md text-text-2">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </Card>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

/** Алдааны мэдэгдэл — УЛААН биш: хүрээ + --text (§0.1 хатуу дүрэм) */
export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 text-text sm:flex-row sm:items-center sm:justify-between">
      <div>{children}</div>
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={title} className="w-full max-w-md rounded-card bg-surface p-6 shadow-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-[20px] font-bold text-navy">{title}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export const inputCls = "h-11 w-full rounded-btn border-[1.5px] border-border bg-surface px-3.5 text-body text-text outline-none placeholder:text-text-2/70 focus:border-brand focus:ring-4 focus:ring-brand/10";

/** Тоог 0-ээс өсгөж харуулна. «Хөдөлгөөн багасгах» тохиргоотой бол шууд эцсийн утгыг харуулна. */
export function CountUp({ value, format = (n) => String(Math.round(n)), duration = 900 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    // Хөтөч хөдөлгөөнийг зогсоосон ч (далд таб, хэвлэх г.м.) эцсийн утга заавал харагдана
    const done = setTimeout(() => { cancelAnimationFrame(raf); setShown(value); from.current = value; }, duration + 150);
    return () => { cancelAnimationFrame(raf); clearTimeout(done); };
  }, [value, duration]);
  return <span className="num">{format(shown)}</span>;
}

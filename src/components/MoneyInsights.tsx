"use client";
import { useMemo, useState } from "react";
import { Card, CountUp, DarkPanel, Eyebrow } from "./ui";
import { Icon } from "./icons";
import { fmtMnt } from "@/lib/format";
import { categoryBreakdown, monthName, paymentCalendar, spendHistory, type Saving } from "@/lib/insights";
import type { SubscriptionItem } from "@/lib/types";

/** Сүүлийн 12 сарын сарын зардал (одоогийн үнээр) */
export function SpendChart({ items }: { items: SubscriptionItem[] }) {
  const data = useMemo(() => spendHistory(items, 12), [items]);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.total), 1);
  const first = data[0]?.total ?? 0;
  const last = data[data.length - 1]?.total ?? 0;
  const change = first ? Math.round(((last - first) / first) * 100) : null;
  const sel = hover != null ? data[hover] : data[data.length - 1];
  return (
    <Card className="flex flex-col p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-navy">Сарын зардлын өөрчлөлт</h2>
          <p className="text-small text-text-2">Сүүлийн 12 сар · одоогийн үнээр, ойролцоо</p>
        </div>
        <div className="text-right">
          <div className="num text-[22px] font-bold text-navy">{fmtMnt(sel?.total ?? 0)}</div>
          <div className="num text-[12px] text-text-2">
            {hover != null ? `${sel?.label}-р сар` : change != null && change !== 0 ? <span className={change > 0 ? "text-risk-yellow" : "text-brand"}>{change > 0 ? "▲" : "▼"} {Math.abs(change)}% жилийн өмнөхөөс</span> : "Энэ сар"}
          </div>
        </div>
      </div>
      <div className="mt-5 flex min-h-[160px] flex-1 items-end gap-1.5 sm:gap-2" onMouseLeave={() => setHover(null)} role="img"
        aria-label={`Сарын зардал: ${data.map((d) => `${d.label}-р сар ${fmtMnt(d.total)}`).join(", ")}`}>
        {data.map((d, i) => {
          const h = Math.max((d.total / max) * 100, 2);
          const isLast = i === data.length - 1;
          const on = hover === i || (hover == null && isLast);
          return (
            <div key={d.key} className="flex h-full flex-1 cursor-default flex-col justify-end" onMouseEnter={() => setHover(i)}>
              <div className={`w-full rounded-t-[6px] transition-all duration-500 ${on ? "bg-brand" : "bg-navy/15 hover:bg-navy/25"}`} style={{ height: `${h}%` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2">
        {data.map((d, i) => (
          <div key={d.key} className={`num flex-1 text-center text-[11px] ${i === data.length - 1 ? "font-bold text-navy" : "text-text-2"}`}>{d.label}</div>
        ))}
      </div>
    </Card>
  );
}

/** Ангиллын задаргаа: хуваасан зурвас + жагсаалт */
export function CategoryBreakdown({ items }: { items: SubscriptionItem[] }) {
  const rows = useMemo(() => categoryBreakdown(items), [items]);
  if (!rows.length) return null;
  return (
    <Card className="p-6">
      <h2 className="text-[18px] font-bold text-navy">Ангиллаар</h2>
      <p className="text-small text-text-2">Сарын зардал юунд зарцуулагдаж байна</p>
      <div className="mt-4 flex h-3 overflow-hidden rounded-badge bg-border" aria-hidden>
        {rows.map((r) => <div key={r.key} style={{ width: `${r.share * 100}%`, background: r.color }} title={r.label} />)}
      </div>
      <ul className="mt-4 space-y-2.5">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
            <div className="min-w-0 flex-1">
              <div className="text-small font-semibold text-navy">{r.label}</div>
              <div className="truncate text-[12px] text-text-2">{r.names.join(", ")}</div>
            </div>
            <div className="text-right">
              <div className="num text-small font-bold text-navy">{fmtMnt(r.monthly)}</div>
              <div className="num text-[11px] text-text-2">{Math.round(r.share * 100)}%</div>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Хэмнэх боломж */
export function SavingsCard({ items }: { items: Saving[] }) {
  const total = items.reduce((t, s) => t + s.yearlyMnt, 0);
  return (
    <DarkPanel className="h-full">
      <Eyebrow onDark>Хэмнэх боломж</Eyebrow>
      {items.length === 0 ? (
        <>
          <div className="mt-3 text-[22px] font-bold">Илүү зардал олдсонгүй</div>
          <p className="mt-2 text-small text-white/70">Ашиглаагүй эсвэл давхардсан захиалга илэрвэл энд гарна.</p>
        </>
      ) : (
        <>
          <div className="mt-3 text-small text-white/70">Жилд ойролцоогоор</div>
          <div className="text-[34px] font-bold leading-[42px] tracking-tight text-lime"><CountUp value={total} format={fmtMnt} /></div>
          <ul className="mt-4 space-y-2">
            {items.slice(0, 4).map((s) => (
              <li key={s.key}>
                <a href={s.href} {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex items-center gap-3 rounded-[10px] bg-white/[0.06] px-3 py-2.5 hover:bg-white/[0.1]">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-small font-semibold">{s.title}</div>
                    <div className="truncate text-[12px] text-white/60">{s.detail}</div>
                  </div>
                  <span className="num shrink-0 text-small font-bold text-lime">{fmtMnt(s.yearlyMnt)}</span>
                  <Icon name="arrow" className="h-4 w-4 shrink-0 text-white/50" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-white/50">Одоогийн үнээр тооцсон таамаг.</p>
        </>
      )}
    </DarkPanel>
  );
}

const WEEK = ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"];

/** Төлбөрийн хуанли */
export function PaymentCalendar({ items }: { items: SubscriptionItem[] }) {
  const now = new Date();
  const [offset, setOffset] = useState(0);
  const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const y = base.getFullYear(), m = base.getMonth();
  const cal = useMemo(() => paymentCalendar(items, y, m), [items, y, m]);
  const [sel, setSel] = useState<number | null>(null);
  const isThisMonth = offset === 0;
  const today = now.getDate();
  const selList = sel != null ? cal.byDay.get(sel) ?? [] : null;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-navy">Төлбөрийн хуанли</h2>
          <p className="num text-small text-text-2">{y} · {monthName(m)} · нийт {fmtMnt(cal.total)}</p>
        </div>
        <div className="inline-flex rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface p-0.5">
          {[0, 1].map((o) => (
            <button key={o} type="button" onClick={() => { setOffset(o); setSel(null); }}
              className={`h-8 rounded-[8px] px-3 text-small font-semibold ${offset === o ? "bg-navy text-white" : "text-text-2 hover:text-navy"}`}>
              {o === 0 ? "Энэ сар" : "Дараа сар"}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-text-2">
        {WEEK.map((w) => <div key={w}>{w}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: cal.firstWeekday }).map((_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: cal.days }).map((_, i) => {
          const d = i + 1;
          const pays = cal.byDay.get(d);
          const past = isThisMonth && d < today;
          const isToday = isThisMonth && d === today;
          return (
            <button key={d} type="button" disabled={!pays} onClick={() => setSel(sel === d ? null : d)}
              className={`num relative flex aspect-square flex-col items-center justify-center rounded-[8px] text-small transition-colors
                ${pays ? (sel === d ? "bg-navy font-bold text-lime" : past ? "bg-navy/[0.06] font-semibold text-text-2" : "bg-brand/10 font-bold text-brand hover:bg-brand/20") : "text-text-2/70"}
                ${isToday ? "ring-2 ring-navy" : ""}`}
              aria-label={pays ? `${d}: ${pays.map((p) => p.name).join(", ")}` : String(d)}>
              {d}
              {pays && <span className={`mt-0.5 h-1 w-1 rounded-full ${sel === d ? "bg-lime" : past ? "bg-text-2" : "bg-brand"}`} />}
              {pays && pays.length > 1 && <span className="absolute right-1 top-0.5 text-[9px] font-bold">{pays.length}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 min-h-[44px] rounded-btn bg-bg px-3 py-2 text-small">
        {selList ? (
          <ul className="space-y-0.5">
            {selList.map((p) => (
              <li key={p.name} className="flex justify-between gap-2"><span className="font-semibold text-navy">{p.name}</span><span className="num text-text-2">{fmtMnt(p.amountMnt)}</span></li>
            ))}
          </ul>
        ) : (
          <span className="text-text-2">Төлбөртэй өдөр дээр дарж дэлгэрэнгүйг харна уу.</span>
        )}
      </div>
    </Card>
  );
}

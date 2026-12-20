"use client";
import { useCallback, useEffect, useState } from "react";
import { WrappedCard } from "@/components/WrappedCard";
import { Badge, Card, DarkPanel, EmptyState, Eyebrow, LinkButton, PageHeader, Skeleton } from "@/components/ui";
import { Icon } from "@/components/icons";
import { fmtMnt, fmtYearMonth } from "@/lib/format";
import type { TimelineResponse, TimelineYear } from "@/lib/types";

// §9 — Намтар «Өчигдөр». FR-26, FR-27. Улаан өнгө ашиглахгүй — энд эрсдэл байхгүй.
export default function TimelinePage() {
  const [data, setData] = useState<TimelineResponse | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const r = await fetch("/api/timeline", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setData(await r.json());
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="rounded-card border border-border bg-surface p-4">Мэдээлэл ачаалж чадсангүй. <button className="text-brand" onClick={load}>Дахин оролдох</button></div>;
  if (!data) return <TimelineSkeleton />;

  if (data.totalAccounts === 0) {
    return (
      <>
        <PageHeader eyebrow="Өчигдөр" title="Цахим түүх" />
        <EmptyState icon={<Icon name="timeline" className="h-6 w-6" />} title="Бүртгэл олдсонгүй" description="Эхлээд Gmail-ээ холбоно уу." action={<LinkButton href="/scan">Скан хийх</LinkButton>} />
      </>
    );
  }

  const hasTotal = data.estTotalMnt != null;
  return (
    <div>
      <PageHeader eyebrow="Өчигдөр" title="Цахим түүх"
        description={<span className="num">{data.firstYear} оноос хойш · {data.totalAccounts} бүртгэл{hasTotal && <> · ойролцоогоор {fmtMnt(data.estTotalMnt!)}</>}</span>}
        actions={<LinkButton href="/money" variant="secondary">Төлбөр харах <Icon name="arrow" className="h-4 w-4" /></LinkButton>} />
      <WrappedCard data={data} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <div>

      {data.years.length < 2 ? (
        <Card className="p-6">
          <p className="num">Таны хамгийн эртний бүртгэл: <span className="font-semibold">{data.earliest?.name}</span>, {fmtYearMonth(data.earliest?.date ?? null)}.</p>
        </Card>
      ) : (
        <Card className="px-4 py-2 sm:px-6">
          <ol>
            {data.years.map((y) => <YearRow key={y.year} y={y} />)}
          </ol>
        </Card>
      )}

      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        {/* FR-27 — started_at огт байхгүй бол блокыг бүхэлд нь нууна. "Ойролцоогоор" үгийг хэзээ ч авахгүй (BR-27). */}
        {hasTotal && (
          <DarkPanel>
            <Eyebrow onDark>Нийт төлсөн дүн</Eyebrow>
            <div className="mt-3 text-small text-white/70">Ойролцоогоор</div>
            <div className="num text-[34px] font-bold leading-[42px] tracking-tight text-lime">{fmtMnt(data.estTotalMnt!)}</div>
            <p className="mt-3 text-small text-white/75">
              {data.firstYear} оноос хойш захиалгад төлсөн дүн. Одоогийн үнээр тооцсон таамаг. Бодит дүн үүнээс бага байж болзошгүй.
            </p>
            {data.excludedCount > 0 && (
              <p className="num mt-2 text-[12px] text-white/60">{data.excludedCount} захиалгын эхлэх огноо тодорхойгүй тул тооцоонд ороогүй.</p>
            )}
            {data.pendingCount > 0 && (
              <p className="num mt-1 text-[12px] text-white/60">{data.pendingCount} захиалга баталгаажуулаагүй тул тооцоонд ороогүй.</p>
            )}
          </DarkPanel>
        )}
        <Card className="p-5">
          <div className="text-small font-medium text-text-2">Хамгийн эртний бүртгэл</div>
          <div className="mt-1 font-bold text-navy">{data.earliest?.name ?? "—"}</div>
          <div className="num text-small text-text-2">{fmtYearMonth(data.earliest?.date ?? null)}</div>
        </Card>
      </aside>
      </div>
    </div>
  );
}

const MAX_DOTS = 12;

function YearRow({ y }: { y: TimelineYear }) {
  const [open, setOpen] = useState(false);
  const shown = open ? y.names : y.names.slice(0, 3);
  return (
    <li className="relative flex gap-4 border-b border-border py-4 last:border-b-0">
      <div className="num w-16 shrink-0 text-[18px] font-bold text-navy">{y.year}</div>
      {/* Timeline-ийн тэнхлэг */}
      <div className="relative w-px shrink-0 self-stretch bg-border" aria-hidden>
        <span className={`absolute -left-[5px] top-2 h-[11px] w-[11px] rounded-full border-2 border-surface ${y.isPeak ? "bg-brand" : "bg-navy/30"}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1" aria-hidden>
            {Array.from({ length: Math.min(y.count, MAX_DOTS) }).map((_, i) => (
              <span key={i} className="h-2 w-2 rounded-full bg-brand" />
            ))}
            {y.count > MAX_DOTS && <span className="num ml-1 text-small text-text-2">+{y.count - MAX_DOTS}</span>}
          </div>
          <div className="flex items-center gap-2">
            {y.isPeak && <Badge tone="lime">← оргил</Badge>}
            <span className="num font-semibold text-navy">{y.count} бүртгэл</span>
          </div>
        </div>
        {open ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {y.names.map((n) => <li key={n} className="rounded-badge border border-border bg-bg px-2.5 py-0.5 text-[12px] font-medium text-navy">{n}</li>)}
          </ul>
        ) : (
          <p className="mt-1 text-small text-text-2">{shown.join(" · ")}</p>
        )}
        {y.names.length > 3 && (
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="num mt-1 inline-flex items-center gap-1 text-small font-semibold text-brand">
            {open ? "Хураах" : `Бүгдийг харах (+${y.names.length - 3})`}<Icon name="chevron" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
        {y.firstSubscription && (
          <p className="num mt-1 text-small">Эхний захиалга: {y.firstSubscription.name}, одоогийн үнээр сард {fmtMnt(y.firstSubscription.monthlyMnt)}</p>
        )}
        {y.monthlySpendMnt > 0 && (
          <p className="num mt-1 text-small text-text-2">Оны эцсийн сарын зардал: ~{fmtMnt(y.monthlySpendMnt)}</p>
        )}
        {y.abandoned > 0 && (
          <p className="num mt-1 text-small text-text-2">{y.abandoned} бүртгэл эндээс хойш хэрэглэгдээгүй бололтой</p>
        )}
      </div>
    </li>
  );
}

function TimelineSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-10 w-72" />
      <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      <div className="mt-6 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
    </div>
  );
}

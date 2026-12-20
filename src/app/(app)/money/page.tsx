"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, CountUp, EmptyState, InfoStrip, LinkButton, PageHeader, SectionCard, ServiceAvatar, Skeleton, StatTile, TableHead } from "@/components/ui";
import { CategoryBreakdown, PaymentCalendar, SavingsCard, SpendChart } from "@/components/MoneyInsights";
import { savings } from "@/lib/insights";
import { Icon } from "@/components/icons";
import { ManualAddModal } from "@/components/ManualAddModal";
import { FamilyBlock, ZombieCards } from "@/components/MoneyExtras";
import { cycleLabel, fmtMnt, fmtMoney, fmtMonthDay, fmtUsd } from "@/lib/format";
import type { Confidence, FamilyResponse, SubscriptionItem, SubscriptionsResponse } from "@/lib/types";

const CONF: Record<Confidence, { label: string; tone: "good" | "brand" | "neutral" }> = {
  high: { label: "Өндөр", tone: "good" },
  medium: { label: "Дунд", tone: "brand" },
  low: { label: "Бага", tone: "neutral" },
};

function Money() {
  const params = useSearchParams();
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<SubscriptionsResponse | null>(null);
  const [error, setError] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [family, setFamily] = useState<FamilyResponse | null>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      const r = await fetch("/api/subscriptions", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setData(await r.json());
      setReloadKey((k) => k + 1);
      fetch("/api/family", { cache: "no-store" }).then((f) => (f.ok ? f.json() : null)).then(setFamily).catch(() => setFamily(null));
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function patch(id: string, status: "active" | "cancelled" | "dismissed") {
    await fetch(`/api/subscriptions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
  }

  const saves = useMemo(() => (data ? savings(data, family) : []), [data, family]);

  if (error) {
    return (
      <div className="rounded-card border border-border bg-surface p-4">
        Мэдээлэл ачаалж чадсангүй. <button className="text-brand" onClick={load}>Дахин оролдох</button>
      </div>
    );
  }
  if (!data) return <MoneySkeleton />;

  const pending = data.items.filter((i) => i.status === "pending");
  const confirmed = data.items.filter((i) => i.status === "active" || i.status === "cancelled");
  const modal = <ManualAddModal open={manualOpen} onClose={() => setManualOpen(false)} onAdded={load} />;

  if (pending.length) {
    return (
      <>
        <ConfirmList
          items={pending}
          summary={params.get("scanned") ? { subs: Number(params.get("subs") ?? pending.length), accounts: Number(params.get("accounts") ?? 0) } : null}
          onConfirm={async (selected) => {
            await Promise.all(pending.map((i) => patch(i.id, selected.has(i.id) ? "active" : "dismissed")));
            // §9.1 — скан + баталгаажуулалтын дараа хамгийн түрүүнд намтраа харна
            if (params.get("scanned")) router.push("/timeline");
            else await load();
          }}
          onManual={() => setManualOpen(true)}
        />
        {modal}
      </>
    );
  }

  const next = confirmed
    .filter((i) => i.status === "active" && i.nextPaymentDate)
    .sort((x, y) => (x.nextPaymentDate! < y.nextPaymentDate! ? -1 : 1))[0];

  return (
    <>
      <PageHeader eyebrow="Захиалгын хяналт" title="Төлбөр" description="Төлбөр болон дараагийн сунгалтаа нэг дор хараарай."
        actions={<Button onClick={() => setManualOpen(true)}><Icon name="plus" className="h-4 w-4" strokeWidth={2.4} />Гараар нэмэх</Button>} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile icon="money" label="Сарын зардал" value={<CountUp value={data.monthlyTotal} format={fmtMnt} />} sub={`${data.activeCount} идэвхтэй захиалга`} />
        <StatTile icon="calendar" label="Жилд" value={<CountUp value={data.yearlyTotal} format={fmtMnt} />} sub={data.usdMonthly > 0 ? `Үүнээс ${fmtUsd(data.usdMonthly)} ханшаар` : "Бүгд төгрөгөөр"} />
        <StatTile dark icon="bell" label="Дараагийн төлбөр"
          value={next ? (next.amountMnt != null ? fmtMnt(next.amountMnt) : "—") : "—"}
          sub={next ? `${next.name} · ${fmtMonthDay(next.nextPaymentDate)}-нд` : "Товлогдсон төлбөр алга"} />
      </div>
      <p className="num mt-2 text-small text-text-2">Ханш: 1 USD = {fmtMnt(data.rate.usdMnt)} ({fmtMonthDay(data.rate.asOf)})</p>

      <ZombieCards items={data.zombies} onChanged={load} />

      {confirmed.some((i) => i.status === "active") && (
        <>
          <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-[1.5fr_1fr]">
            <SpendChart items={data.items} />
            <SavingsCard items={saves} />
          </div>
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <PaymentCalendar items={data.items} />
            <CategoryBreakdown items={data.items} />
          </div>
        </>
      )}

      <div id="subs" className="mt-8 scroll-mt-24">
        {confirmed.length === 0 ? (
          <EmptyState icon={<Icon name="mail" className="h-6 w-6" />} title="Баримтын имэйл олдсонгүй" description="Таны шуудангаас дэмжсэн үйлчилгээний баримт олдсонгүй. Захиалгаа гараар нэмж болно."
            action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => setManualOpen(true)}><Icon name="plus" className="h-4 w-4" strokeWidth={2.4} />Гараар нэмэх</Button><LinkButton href="/scan" variant="secondary">Дахин скан хийх</LinkButton></div>} />
        ) : (
          <SectionCard title="Захиалгууд" count={confirmed.length}
            footer={<span className="flex items-center gap-2 text-small text-text-2"><Icon name="check" className="h-4 w-4 text-brand" />Баталгаажсан {confirmed.length} захиалга</span>}>
            <TableHead>
              <span className="flex-1">Үйлчилгээ</span>
              <span className="w-36 text-right">Дүн</span>
              <span className="w-24">Дараагийн</span>
              <span className="w-[160px]" />
            </TableHead>
            <div className="divide-y divide-border">
              {confirmed.map((i) => (
                <SubRow key={i.id} item={i} onStatus={async (s) => { await patch(i.id, s); await load(); }} />
              ))}
            </div>
          </SectionCard>
        )}
      </div>
      <FamilyBlock reloadKey={reloadKey} />
      {modal}
    </>
  );
}

function SubRow({ item, onStatus }: { item: SubscriptionItem; onStatus: (s: "cancelled" | "dismissed" | "active") => Promise<void> }) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const cancelled = item.status === "cancelled";

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-bg/60 ${cancelled ? "opacity-60" : ""}`}>
      <div className="flex min-w-[160px] flex-1 items-center gap-3">
        <ServiceAvatar name={item.name} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-navy">{item.name}</span>
            {cancelled && <Badge>Цуцалсан</Badge>}
            {item.isTrial && !cancelled && <Badge tone="yellow">Туршилт</Badge>}
          </div>
          <div className="text-small text-text-2">{cycleLabel(item.billingCycle) === "жил" ? "Жил бүр" : "Сар бүр"}</div>
        </div>
      </div>
      <div className="num w-36 text-right">
        {item.currency === "USD" && item.amount != null && <div className="text-small text-text-2">{fmtUsd(item.amount)}</div>}
        <div className="font-semibold text-navy">{item.amountMnt != null ? `${fmtMnt(item.amountMnt)}/${cycleLabel(item.billingCycle)}` : "Дүн тодорхойгүй"}</div>
      </div>
      <div className="num w-24 text-text-2">{item.nextPaymentDate ? `${fmtMonthDay(item.nextPaymentDate)}-нд` : "—"}</div>
      <div ref={ref} className="relative flex w-[160px] items-center justify-end gap-2">
        {!cancelled && item.cancelUrl && <LinkButton href={item.cancelUrl} external variant="secondary">Цуцлах</LinkButton>}
        <button aria-label="Бусад үйлдэл" className="h-11 w-11 rounded-btn border-[1.5px] border-[#C3CDE3] text-[18px] font-bold leading-none text-navy hover:border-navy/60 hover:bg-navy/[0.03]" onClick={() => setMenu((v) => !v)}>⋯</button>
        {menu && (
          <div role="menu" className="absolute right-0 top-11 z-30 w-56 rounded-card border border-border bg-surface py-1 shadow-card">
            {cancelled ? (
              <button role="menuitem" className="block w-full px-4 py-2 text-left hover:bg-bg" onClick={() => { setMenu(false); onStatus("active"); }}>Идэвхтэй гэж буцаах</button>
            ) : (
              <button role="menuitem" className="block w-full px-4 py-2 text-left hover:bg-bg" onClick={() => { setMenu(false); onStatus("cancelled"); }}>Цуцалсан гэж тэмдэглэх</button>
            )}
            <button role="menuitem" className="block w-full px-4 py-2 text-left hover:bg-bg" onClick={() => { setMenu(false); onStatus("dismissed"); }}>Жагсаалтаас хасах</button>
          </div>
        )}
      </div>
    </div>
  );
}

// §3.4 — FR-07. Бага итгэлтэй мөр анхдагчаар СОНГОГДОХГҮЙ (BR-05, TC-07)
function ConfirmList({ items, summary, onConfirm, onManual }: {
  items: SubscriptionItem[]; summary: { subs: number; accounts: number } | null;
  onConfirm: (selected: Set<string>) => Promise<void>; onManual: () => void;
}) {
  const [selected, setSelected] = useState(() => new Set(items.filter((i) => i.confidence !== "low").map((i) => i.id)));
  const [busy, setBusy] = useState(false);
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div>
      <PageHeader eyebrow="Баталгаажуулах" title="Захиалгаа шалгана уу"
        description={summary ? `Таны Gmail-ээс ${summary.subs} боломжит захиалга, ${summary.accounts} бүртгэл илэрлээ. Хянах захиалгаа сонгоно уу.` : `${items.length} захиалга баталгаажуулаагүй байна. Хянах захиалгаа сонгоно уу.`} />
      {summary && (
        <div className="mb-5">
          <InfoStrip icon="shield" title="Gmail шалгаж дууслаа">Шинэ баримтууд энд автоматаар харагдана. Баталгаажуулсны дараа идэвхтэй жагсаалтад нэмэгдэнэ.</InfoStrip>
        </div>
      )}
      <SectionCard title="Илэрсэн захиалгууд" count={items.length}
        right={<div className="flex items-center gap-3"><span className="num text-small text-text-2">{selected.size} сонгосон</span><Button variant="secondary" className="h-10" onClick={onManual}><Icon name="plus" className="h-4 w-4" strokeWidth={2.4} />Гараар нэмэх</Button></div>}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="num font-semibold text-navy">{selected.size} захиалга сонгосон</div>
              <div className="text-small text-text-2">Итгэл бага мөрийг анхдагчаар сонгоогүй. Сонгоогүй мөр жагсаалтаас хасагдана.</div>
            </div>
            <Button loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(selected); } finally { setBusy(false); } }}>
              {selected.size} захиалгыг баталгаажуулах <Icon name="arrow" className="h-4 w-4" />
            </Button>
          </div>
        }>
        <TableHead>
          <span className="w-4" />
          <span className="flex-1">Үйлчилгээ</span>
          <span className="w-36 text-right">Дүн</span>
          <span className="w-32">Дараагийн</span>
          <span className="w-16">Итгэл</span>
        </TableHead>
        <div className="divide-y divide-border">
          {items.map((i) => (
            <label key={i.id} className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-bg/60">
              <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={selected.has(i.id)} onChange={() => toggle(i.id)} />
              <span className="flex min-w-[140px] flex-1 items-center gap-3"><ServiceAvatar name={i.name} /><span className="font-semibold text-navy">{i.name}</span></span>
              <span className="num w-36 text-right font-semibold text-navy">{i.amount != null ? `${fmtMoney(i.amount, i.currency)} / ${cycleLabel(i.billingCycle)}` : "Дүн тодорхойгүй"}</span>
              <span className="num w-32 text-text-2">{fmtMonthDay(i.nextPaymentDate)}</span>
              <span className="w-16">{i.confidence && <Badge tone={CONF[i.confidence].tone}>{CONF[i.confidence].label}</Badge>}</span>
            </label>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function MoneySkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-32" /><Skeleton className="mt-3 h-10 w-56" /><Skeleton className="mt-3 mb-8 h-5 w-80 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-[120px]" /><Skeleton className="h-[120px]" /><Skeleton className="h-[120px]" /></div>
      <Skeleton className="mt-8 h-6 w-40" />
      <div className="mt-3 space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<MoneySkeleton />}><Money /></Suspense>;
}

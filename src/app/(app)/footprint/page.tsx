"use client";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, ServiceAvatar, Skeleton, StatTile } from "@/components/ui";
import { Icon } from "@/components/icons";
import { fmtMnt, fmtUsd, fmtYearMonth, monthsSince } from "@/lib/format";
import type { FootprintResponse, RiskItem } from "@/lib/types";

// §5 — Ул мөр ба эрсдэл. FR-18…FR-22
export default function FootprintPage() {
  const [data, setData] = useState<FootprintResponse | null>(null);
  const [error, setError] = useState(false);
  const [showWhite, setShowWhite] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const r = await fetch("/api/footprint", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setData(await r.json());
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) {
    return <div className="rounded-card border border-border bg-surface p-4">Мэдээлэл ачаалж чадсангүй. <button className="text-brand" onClick={load}>Дахин оролдох</button></div>;
  }
  if (!data) return <FootprintSkeleton />;

  if (data.total === 0) {
    return <><PageHeader eyebrow="Эрсдэлийн хяналт" title="Ул мөр" /><EmptyState icon={<Icon name="shield" className="h-6 w-6" />} title="Бүртгэл олдсонгүй" description="Таны шуудангаас бүртгэлийн баталгаажуулалтын имэйл олдсонгүй. Дахин скан хийж болно."
      action={<LinkButton href="/scan">Дахин скан хийх</LinkButton>} /></>;
  }

  const red = data.risks.filter((r) => r.riskLevel === "red");
  const yellow = data.risks.filter((r) => r.riskLevel === "yellow");
  const white = data.risks.filter((r) => r.riskLevel === "white");
  const flagged = [...red, ...yellow];

  return (
    <div>
      <PageHeader eyebrow="Эрсдэлийн хяналт" title="Ул мөр" description="Таны имэйлээр бүртгүүлсэн сайтууд, тэдгээрийн алдагдлын эрсдэл."
        actions={<LinkButton href="/scan" variant="secondary">Дахин скан хийх</LinkButton>} />
      <div className="grid gap-3 sm:grid-cols-4 sm:gap-4">
        <StatTile icon="users" value={data.total} label="Нийт бүртгэл" sub="илэрсэн сайт" />
        <StatTile icon="check" value={data.active} label="Идэвхтэй" sub="сүүлийн 12 сард" />
        <StatTile icon="timeline" value={data.inactive} label="Идэвхгүй" sub="12+ сар" />
        <StatTile dark icon="shield" value={data.breachCatalog === "ok" ? red.length : "—"} label="Яаралтай" sub={data.breachCatalog === "ok" ? `${yellow.length} анхаарах` : "Мэдээлэл алга"} />
      </div>

      <div className="mt-10 flex items-baseline justify-between">
        <h2 className="text-[20px] font-bold text-navy">Эрсдэл</h2>
        {data.breachCatalog === "ok" && <span className="num text-small text-text-2">{red.length} яаралтай · {yellow.length} анхаарах</span>}
      </div>

      {data.breachCatalog === "unavailable" ? (
        <div className="mt-3 rounded-card border border-border bg-surface p-4">
          Алдагдлын мэдээллийн санг одоогоор татаж чадсангүй. Дараа дахин оролдоно уу.
          <button className="ml-2 text-brand" onClick={load}>Дахин оролдох</button>
        </div>
      ) : flagged.length === 0 ? (
        <Card className="mt-3 p-6">
          <h3 className="text-[18px] font-bold text-navy">Алдагдал олдсонгүй</h3>
          <p className="mt-1 text-text-2">Таны {data.total} бүртгэлийн аль нь ч мэдэгдэж буй алдагдалд ороогүй байна. Мониторинг үргэлжилнэ.</p>
        </Card>
      ) : (
        <div className="mt-3 space-y-2">
          {flagged.map((r) => <RiskRow key={r.id} r={r} />)}
        </div>
      )}

      {/* FR-21 — цагаан мөр анхдагчаар нуугдана */}
      {white.length > 0 && data.breachCatalog === "ok" && (
        <div className="mt-3">
          <div className="text-center">
            <Button variant="ghost" onClick={() => setShowWhite((v) => !v)}>
              <span className="num text-text-2">{white.length} хамааралгүй мөр {showWhite ? "харагдаж байна" : "нуугдсан"} ·</span> {showWhite ? "Нуух" : "Харах"}
            </Button>
          </div>
          {showWhite && (
            <Card className="mt-2 divide-y divide-border">
              {white.map((r) => (
                <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="h-2 w-2 rounded-full bg-risk-none" aria-hidden />
                  <span className="flex-1">{r.serviceName} <span className="text-small text-text-2">· {r.domain}</span></span>
                  <span className="num text-small text-text-2">сүүлд {fmtYearMonth(r.lastEmailAt)}</span>
                  {r.actionUrl && <a href={r.actionUrl} target="_blank" rel="noopener noreferrer" className="text-small text-brand">Нээх</a>}
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* FR-22 — мартагдсан бүртгэл */}
      {data.forgotten.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-bold text-navy">Мартагдсан бүртгэл</h2>
            <Badge>24+ сар</Badge>
          </div>
          <p className="mt-1 text-small text-text-2">Хэрэглэхгүй бүртгэлээ устгах нь ирээдүйн алдагдлын эрсдэлийг бууруулна.</p>
          <Card className="mt-3 divide-y divide-border">
            {data.forgotten.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <ServiceAvatar name={f.serviceName} />
                <span className="flex-1"><span className="font-semibold text-navy">{f.serviceName}</span> <span className="num text-text-2">· сүүлд {fmtYearMonth(f.lastEmailAt)}-д имэйл ирсэн</span></span>
                <LinkButton href={f.deleteUrl} external variant="secondary">Устгах хуудас</LinkButton>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}

function subText(r: RiskItem): string {
  if (r.hasActiveSub && r.subAmount != null) {
    const amt = r.subCurrency === "USD" ? fmtUsd(r.subAmount) : fmtMnt(r.subAmount);
    return `Та одоо ч ${r.subCycle === "yearly" ? "жилд" : "сард"} ${amt} төлж байна`;
  }
  if (!r.isActive) {
    const m = monthsSince(r.lastEmailAt);
    // BR-24 — таамгийг таамаг гэж хэлнэ: "бололтой"
    return m >= 24 ? `${Math.floor(m / 12)} жил нэвтрээгүй бололтой` : `${m} сар нэвтрээгүй бололтой`;
  }
  return "Бүртгэл идэвхтэй бололтой";
}

function RiskRow({ r }: { r: RiskItem }) {
  const red = r.riskLevel === "red";
  const year = r.breachDate?.slice(0, 4);
  // BR-25 — мөр бүрт үйлдэл. actionUrl байхгүй мөр энд ирэхгүй (сервер цагаан болгоно), гэхдээ хамгаалалт.
  if (!r.actionUrl) return null;
  return (
    <div className={`flex gap-4 rounded-card border bg-surface p-4 shadow-card ${red ? "border-risk-red/25" : "border-risk-yellow/25"}`}>
      <span className={`w-1 shrink-0 rounded-badge ${red ? "bg-risk-red" : "bg-risk-yellow"}`} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-semibold text-navy">
            {r.serviceName}
            <Badge tone={red ? "red" : "yellow"}>{red ? "Яаралтай" : "Анхаарах"}</Badge>
          </div>
          <div className="num mt-1 text-small text-text-2">{year} оны алдагдалд өртсөн · {subText(r)}</div>
          {red && r.dataClasses.length > 0 && <div className="mt-0.5 text-small text-text">Задарсан: {r.dataClasses.join(", ")}</div>}
        </div>
        <LinkButton href={r.actionUrl} external variant={red ? "primary" : "secondary"}>{red ? "Нууц үг солих" : "Бүртгэл шалгах"}</LinkButton>
      </div>
    </div>
  );
}

function FootprintSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-32" /><Skeleton className="mt-3 mb-8 h-10 w-56" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[120px]" />)}</div>
      <Skeleton className="mt-8 h-6 w-32" />
      <div className="mt-3 space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
    </div>
  );
}


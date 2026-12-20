"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useShellStatus } from "@/components/shellStatus";
import { Card, CountUp, DarkPanel, Eyebrow, LinkButton, PageHeader, ServiceAvatar, Skeleton, StatTile } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { fmtMnt, fmtMonthDay } from "@/lib/format";
import { monthlyOf, savings } from "@/lib/insights";
import { buildActions, computeScore, loadState, storageKey, type SecurityState } from "@/lib/security";
import type { FamilyResponse, FootprintResponse, SubscriptionsResponse, TimelineResponse } from "@/lib/types";

// Тойм — бүх модулийн гол тоо нэг дор. Нэвтэрсний дараа хамгийн түрүүнд харагдана.
export default function HomePage() {
  const { status } = useShellStatus();
  const [money, setMoney] = useState<SubscriptionsResponse | null>(null);
  const [fp, setFp] = useState<FootprintResponse | null>(null);
  const [tl, setTl] = useState<TimelineResponse | null>(null);
  const [family, setFamily] = useState<FamilyResponse | null>(null);
  const [sec, setSec] = useState<SecurityState | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const get = <T,>(url: string, set: (v: T) => void, required = true) =>
      fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject())).then(set).catch(() => { if (required) setFailed(true); });
    get("/api/subscriptions", setMoney);
    get("/api/footprint", setFp);
    get("/api/timeline", setTl);
    get<FamilyResponse | null>("/api/family", setFamily, false);
  }, []);

  useEffect(() => {
    if (!status?.loggedIn) return;
    try { setSec(loadState(localStorage.getItem(storageKey(status.email)))); } catch { setSec(loadState(null)); }
  }, [status?.loggedIn, status?.email]);

  const score = useMemo(() => (sec && fp ? computeScore(fp, sec) : null), [fp, sec]);
  const nextSecurity = useMemo(() => (sec && fp ? buildActions(fp, sec).filter((a) => !sec.done[a.id])[0] : null), [fp, sec]);
  const saves = useMemo(() => (money ? savings(money, family) : []), [money, family]);

  if (failed && !(money && fp && tl)) {
    return <div className="rounded-card border border-border bg-surface p-4">Мэдээлэл ачаалж чадсангүй. <button className="text-brand" onClick={() => location.reload()}>Дахин оролдох</button></div>;
  }
  if (!money || !fp || !tl || !score) return <HomeSkeleton />;

  const pending = money.items.filter((i) => i.status === "pending").length;
  const empty = money.items.length === 0 && fp.total === 0;
  const firstName = (status?.name || status?.email?.split("@")[0] || "").split(" ")[0];
  const red = fp.risks.filter((r) => r.riskLevel === "red").length;
  const yellow = fp.risks.filter((r) => r.riskLevel === "yellow").length;
  const saveYearly = saves.reduce((t, s) => t + s.yearlyMnt, 0);
  const in30 = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const upcoming = money.items
    .filter((i) => i.status === "active" && i.nextPaymentDate && i.nextPaymentDate <= in30)
    .sort((a, b) => a.nextPaymentDate!.localeCompare(b.nextPaymentDate!));
  const upcomingTotal = upcoming.reduce((t, i) => t + (i.amountMnt ?? 0), 0);

  if (empty) {
    return (
      <div>
        <PageHeader eyebrow="Тойм" title={`Сайн байна уу${firstName ? `, ${firstName}` : ""}`} description="Gmail-ээ шалгаж эхлээрэй — захиалга, бүртгэл, эрсдэл тань энд нэг дор харагдана." />
        <DarkPanel>
          <Eyebrow onDark>Эхлэх</Eyebrow>
          <h2 className="mt-2 text-[24px] font-bold">Таны шуудангаас юу ч олдоогүй байна</h2>
          <p className="mt-2 max-w-[60ch] text-small text-white/75">Шалгалт хэдхэн минут үргэлжилнэ. Бид зөвхөн төлбөрийн баримт, бүртгэлийн имэйлийн гарчгийг уншина.</p>
          <div className="mt-5"><LinkButton href="/scan">Шуудангаа шалгах <Icon name="arrow" className="h-4 w-4" /></LinkButton></div>
        </DarkPanel>
      </div>
    );
  }

  // Анхаарах зүйлс — ач холбогдлоор
  const alerts: { tone: "red" | "yellow" | "brand" | "navy"; icon: IconName; title: string; sub: string; href: string }[] = [];
  if (pending) alerts.push({ tone: "brand", icon: "check", title: `${pending} захиалга баталгаажуулаагүй`, sub: "Шалгаж баталгаажуулбал тооцоонд орно", href: "/money" });
  if (red) alerts.push({ tone: "red", icon: "alert", title: `${red} бүртгэл яаралтай`, sub: "Алдагдалд өртсөн, одоо ч ашиглаж байгаа", href: "/footprint" });
  if (money.zombies.length) alerts.push({ tone: "yellow", icon: "money", title: `${money.zombies.length} захиалга ашиглаагүй бололтой`, sub: money.zombies.map((z) => z.name).join(", "), href: "/money" });
  if (nextSecurity) alerts.push({ tone: "navy", icon: "lock", title: nextSecurity.title, sub: `Аюулгүй байдлын дараагийн алхам · +${nextSecurity.gain} оноо`, href: "/security" });
  if (fp.forgotten.length) alerts.push({ tone: "navy", icon: "timeline", title: `${fp.forgotten.length} мартагдсан бүртгэл`, sub: "2+ жил ашиглаагүй — устгавал эрсдэл буурна", href: "/footprint#forgotten" });
  const TONE = { red: "bg-risk-red-bg text-risk-red", yellow: "bg-risk-yellow-bg text-risk-yellow", brand: "bg-brand/10 text-brand", navy: "bg-navy/[0.07] text-navy" };

  const maxYear = Math.max(...tl.years.map((y) => y.count), 1);

  return (
    <div>
      <PageHeader eyebrow="Тойм" title={`Сайн байна уу${firstName ? `, ${firstName}` : ""}`}
        description="Таны цахим амьдрал нэг дор: зардал, бүртгэл, эрсдэл."
        actions={<LinkButton href="/scan" variant="secondary">Дахин шалгах</LinkButton>} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile icon="money" label="Сарын зардал" value={<CountUp value={money.monthlyTotal} format={fmtMnt} />} sub={`${money.activeCount} идэвхтэй захиалга`} />
        <StatTile icon="users" label="Сошиал бүртгэл" value={<CountUp value={fp.total} />} sub={`${fp.active} идэвхтэй · ${fp.inactive} идэвхгүй`} />
        <StatTile icon="shield" label="Эрсдэл" value={<CountUp value={red + yellow} />} sub={`${red} яаралтай · ${yellow} анхаарах`} />
        <StatTile dark icon="lock" label="Аюулгүй байдал" value={<><CountUp value={score.score} /><span className="text-[18px] text-white/50">/100</span></>} sub={`Үнэлгээ: ${score.grade}`} />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-[18px] font-bold text-navy">Анхаарах зүйлс</h2>
            <span className="num text-small text-text-2">{alerts.length}</span>
          </div>
          {alerts.length === 0 ? (
            <div className="flex items-center gap-3 px-5 py-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand"><Icon name="check" strokeWidth={2.4} /></span>
              <div><div className="font-semibold text-navy">Бүх зүйл хэвийн</div><div className="text-small text-text-2">Шинэ эрсдэл, илүү зардал илрээгүй.</div></div>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {alerts.map((a) => (
                <li key={a.title}>
                  <Link href={a.href} className="group flex items-center gap-3 px-5 py-3.5 hover:bg-bg/60">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${TONE[a.tone]}`}><Icon name={a.icon} className="h-4 w-4" strokeWidth={2.2} /></span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-navy">{a.title}</div>
                      <div className="truncate text-[12px] text-text-2">{a.sub}</div>
                    </div>
                    <Icon name="arrow" className="h-4 w-4 text-text-2 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <DarkPanel>
          <Eyebrow onDark>Хэмнэх боломж</Eyebrow>
          {saveYearly > 0 ? (
            <>
              <div className="mt-3 text-small text-white/70">Жилд ойролцоогоор</div>
              <div className="text-[36px] font-bold leading-[44px] tracking-tight text-lime"><CountUp value={saveYearly} format={fmtMnt} /></div>
              <ul className="mt-3 space-y-1.5 text-small text-white/80">
                {saves.slice(0, 3).map((s) => (
                  <li key={s.key} className="flex justify-between gap-3"><span className="truncate">{s.title}</span><span className="num shrink-0 font-semibold text-white">{fmtMnt(s.yearlyMnt)}</span></li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="mt-3 text-[22px] font-bold">Илүү зардал олдсонгүй</div>
              <p className="mt-1 text-small text-white/70">Ашиглаагүй, давхардсан захиалга илэрвэл энд гарна.</p>
            </>
          )}
          <Link href="/money" className="mt-5 inline-flex items-center gap-1.5 text-small font-semibold text-lime">Төлбөр харах <Icon name="arrow" className="h-4 w-4" /></Link>
        </DarkPanel>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[18px] font-bold text-navy">Ойрын 30 хоногт</h2>
            <span className="num text-small font-semibold text-navy">{fmtMnt(upcomingTotal)}</span>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-small text-text-2">Товлогдсон төлбөр алга.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {upcoming.slice(0, 5).map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2.5">
                  <ServiceAvatar name={i.name} />
                  <span className="min-w-0 flex-1 truncate font-semibold text-navy">{i.name}</span>
                  <span className="num text-small text-text-2">{fmtMonthDay(i.nextPaymentDate)}</span>
                  <span className="num w-24 text-right text-small font-semibold text-navy">{i.amountMnt != null ? fmtMnt(i.amountMnt) : "—"}</span>
                </li>
              ))}
            </ul>
          )}
          {upcoming.length > 5 && <Link href="/money" className="mt-2 inline-block text-small font-semibold text-brand">+{upcoming.length - 5} бусад</Link>}
        </Card>

        <Card className="p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[18px] font-bold text-navy">Таны цахим мөр</h2>
            <Link href="/timeline" className="text-small font-semibold text-brand">Дэлгэрэнгүй</Link>
          </div>
          <p className="num text-small text-text-2">{tl.firstYear ? `${tl.firstYear} оноос хойш ${tl.totalAccounts} бүртгэл` : "Бүртгэл алга"}</p>
          {tl.years.length > 0 && (
            <div className="mt-4 flex h-28 items-end gap-2" role="img" aria-label={tl.years.map((y) => `${y.year}: ${y.count}`).join(", ")}>
              {tl.years.map((y) => (
                <div key={y.year} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="num text-[11px] font-semibold text-navy">{y.count}</span>
                  <div className={`w-full rounded-t-[6px] ${y.isPeak ? "bg-brand" : "bg-navy/15"}`} style={{ height: `${Math.max((y.count / maxYear) * 100, 4)}%` }} />
                  <span className="num text-[11px] text-text-2">{String(y.year).slice(2)}</span>
                </div>
              ))}
            </div>
          )}
          {tl.estTotalMnt != null && <p className="num mt-3 text-small text-text-2">Нийт төлсөн дүн ойролцоогоор <span className="font-semibold text-navy">{fmtMnt(tl.estTotalMnt)}</span></p>}
        </Card>
      </div>

      <h2 className="mt-10 text-[20px] font-bold text-navy">Модулиуд</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ModuleCard href="/timeline" icon="timeline" title="Цахим түүх" value={`${tl.totalAccounts} бүртгэл`} sub={tl.firstYear ? `${tl.firstYear} оноос хойш` : "—"} />
        <ModuleCard href="/money" icon="money" title="Төлбөр" value={`${fmtMnt(money.monthlyTotal)}/сар`} sub={`Хамгийн үнэтэй: ${topSub(money)}`} />
        <ModuleCard href="/footprint" icon="shield" title="Сошиал бүртгэл" value={`${red + yellow} эрсдэл`} sub={`${fp.forgotten.length} мартагдсан бүртгэл`} />
        <ModuleCard href="/security" icon="lock" title="Аюулгүй байдал" value={`${score.score}/100 · ${score.grade}`} sub={nextSecurity ? `Дараагийн: ${nextSecurity.title}` : "Бүх алхам хийгдсэн"} />
        <ModuleCard href="/legacy" icon="legacy" title="Сошиал залгамж" value={`${money.activeCount + fp.total} хөрөнгө`} sub="Итгэмжит хүндээ үлдээх баримт" />
        <ModuleCard href="/family" icon="users" title="Гэр бүл багц" value={family && family.memberCount > 1 ? `${family.memberCount} гишүүн` : "Гишүүн нэмэх"} sub={family && family.totalSavingMnt > 0 ? `Сард ~${fmtMnt(family.totalSavingMnt)} хэмнэх боломж` : "Давхар төлбөрөө олоорой"} />
      </div>
    </div>
  );
}

function topSub(m: SubscriptionsResponse) {
  const top = m.items.filter((i) => i.status === "active").sort((a, b) => monthlyOf(b) - monthlyOf(a))[0];
  return top ? top.name : "—";
}

function ModuleCard({ href, icon, title, value, sub }: { href: string; icon: IconName; title: string; value: string; sub: string }) {
  return (
    <Link href={href} className="group rounded-card border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-navy/30">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-navy text-lime"><Icon name={icon} className="h-5 w-5" /></span>
        <Icon name="arrow" className="h-4 w-4 text-text-2 transition-transform group-hover:translate-x-0.5 group-hover:text-navy" />
      </div>
      <div className="mt-4 text-small font-semibold text-text-2">{title}</div>
      <div className="num mt-0.5 text-[20px] font-bold text-navy">{value}</div>
      <div className="mt-1 truncate text-[12px] text-text-2">{sub}</div>
    </Link>
  );
}

function HomeSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-20" /><Skeleton className="mt-3 h-10 w-72" /><Skeleton className="mb-8 mt-3 h-5 w-80 max-w-full" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[120px]" />)}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]"><Skeleton className="h-[280px]" /><Skeleton className="h-[280px]" /></div>
    </div>
  );
}

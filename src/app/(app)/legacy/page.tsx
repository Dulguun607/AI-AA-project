"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useShellStatus } from "@/components/shellStatus";
import { Badge, Button, Card, DarkPanel, Eyebrow, PageHeader, ServiceAvatar, Skeleton, inputCls } from "@/components/ui";
import { Icon } from "@/components/icons";
import { Segmented } from "@/components/security/Segmented";
import { fmtMnt, fmtYearMonth } from "@/lib/format";
import { ACC_CHOICES, CHOICE_LABEL, CONTACTS, EMPTY_PLAN, SUB_CHOICES, loadPlan, planKey, readiness, type Choice, type LegacyPlan } from "@/lib/legacyPlan";
import type { LegacyResponse } from "@/lib/types";

// §10 — Сошиал залгамж «Маргааш, миний дараа». FR-28. Dead-man switch, хуулийн механизм БАЙХГҮЙ — зөвхөн баримт ба төлөвлөгөө.
export default function LegacyPage() {
  const { status } = useShellStatus();
  const [data, setData] = useState<LegacyResponse | null>(null);
  const [error, setError] = useState(false);
  const [plan, setPlan] = useState<LegacyPlan>(EMPTY_PLAN);
  const [showAll, setShowAll] = useState(false);
  const key = planKey(status?.email);

  useEffect(() => {
    fetch("/api/legacy", { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setError(true));
  }, []);
  useEffect(() => {
    if (!status?.loggedIn) return;
    try { setPlan(loadPlan(localStorage.getItem(key))); } catch { setPlan(EMPTY_PLAN); }
  }, [key, status?.loggedIn]);

  const update = useCallback((fn: (p: LegacyPlan) => LegacyPlan) => {
    setPlan((prev) => {
      const next = fn(prev);
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* санах ойд үлдээнэ */ }
      return next;
    });
  }, [key]);

  const items = useMemo(() => {
    if (!data) return [];
    const subs = data.subscriptions.map((s) => ({
      key: `sub:${s.name}`, name: s.name, kind: "sub" as const, options: SUB_CHOICES,
      meta: s.amountMnt != null ? `${fmtMnt(s.amountMnt)}/${s.billingCycle === "yearly" ? "жил" : "сар"} · төлбөртэй` : "төлбөртэй", forgotten: false, active: true,
    }));
    const subNames = new Set(data.subscriptions.map((s) => s.name));
    const accs = data.accounts.filter((a) => !subNames.has(a.name)).map((a) => ({
      key: `acc:${a.domain}`, name: a.name, kind: "acc" as const, options: ACC_CHOICES,
      meta: `${a.domain} · ${a.firstSeenAt ? `${fmtYearMonth(a.firstSeenAt)}-аас` : ""}`, forgotten: a.forgotten, active: a.isActive,
    }));
    // Төлбөртэй → идэвхтэй → идэвхгүй → мартагдсан
    return [...subs, ...accs.filter((a) => a.active), ...accs.filter((a) => !a.active && !a.forgotten), ...accs.filter((a) => a.forgotten)];
  }, [data]);
  const ready = useMemo(() => readiness(plan, items.map((i) => i.key)), [plan, items]);

  const printUrl = (autoPrint: boolean) => {
    const q = new URLSearchParams();
    if (plan.trustee.trim()) q.set("trustee", plan.trustee.trim().slice(0, 80));
    if (autoPrint) q.set("print", "1");
    const qs = q.toString();
    return `/legacy/print${qs ? `?${qs}` : ""}`;
  };
  const openPrint = (auto: boolean) => {
    update((p) => ({ ...p, printedAt: new Date().toISOString() }));
    window.open(printUrl(auto), "_blank", "noopener");
  };
  const setChoice = (k: string, c: Choice) => update((p) => {
    const choices = { ...p.choices };
    if (choices[k] === c) delete choices[k]; else choices[k] = c;
    return { ...p, choices };
  });
  const fill = (filter: (i: (typeof items)[number]) => boolean, c: (i: (typeof items)[number]) => Choice) =>
    update((p) => {
      const choices = { ...p.choices };
      for (const i of items) if (filter(i) && !choices[i.key]) choices[i.key] = c(i);
      return { ...p, choices };
    });

  if (error) return <div className="rounded-card border border-border bg-surface p-4">Мэдээлэл ачаалж чадсангүй. <button className="text-brand" onClick={() => location.reload()}>Дахин оролдох</button></div>;

  const shown = showAll ? items : items.slice(0, 12);
  const forgottenCount = items.filter((i) => i.forgotten).length;
  const unset = items.filter((i) => !plan.choices[i.key]).length;

  return (
    <div>
      <PageHeader eyebrow="Маргааш" title="Сошиал залгамж"
        description="Хүн алга болоход түүний цахим бүртгэлийг хэн ч олохгүй. Монголд энэ асуудал эрх зүйн хувьд шийдэгдээгүй. Жагсаалт, заавраа бэлдээд итгэмжит хүндээ үлдээгээрэй." />

      <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="p-6">
          <h2 className="text-[18px] font-bold text-navy">Цахим хөрөнгийн бүртгэл</h2>
          {data ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Stat label="Төлбөртэй захиалга" value={data.subscriptions.length} sub={`сард ${fmtMnt(data.monthlyTotal)}`} />
              <Stat label="Бүртгэлтэй сайт" value={data.accounts.length} sub="устгах холбоостой" />
              <Stat label="Алдагдалд өртсөн" value={data.breachedCount} sub={data.breachedWithPayment ? `${data.breachedWithPayment} нь төлбөртэй` : "баримтад тэмдэглэгдэнэ"} />
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
          )}
          <label className="mt-5 block text-small font-semibold text-navy">
            Итгэмжит хүний нэр
            <input className={`${inputCls} mt-1`} value={plan.trustee} maxLength={80} onChange={(e) => { const v = e.target.value; update((p) => ({ ...p, trustee: v })); }} placeholder="Жишээ: Б. Дөлгөөн" />
          </label>
          <p className="mt-1 text-[12px] text-text-2">Нэр болон заавар зөвхөн энэ хөтчид хадгалагдана, серверт явахгүй.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => openPrint(false)} disabled={!data}>Баримт үүсгэх</Button>
            <Button variant="secondary" onClick={() => openPrint(true)} disabled={!data}>PDF татах</Button>
          </div>
        </Card>

        <DarkPanel>
          <div className="flex h-full flex-col">
            <Eyebrow onDark>Бэлэн байдал</Eyebrow>
            <div className="mt-3 flex items-end gap-2">
              <span className="num text-[52px] font-bold leading-none text-lime">{ready.pct}</span>
              <span className="mb-1.5 text-[18px] font-semibold text-white/60">%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-badge bg-white/10">
              <div className="h-full rounded-badge bg-lime transition-all duration-500" style={{ width: `${ready.pct}%` }} />
            </div>
            <ul className="mt-4 space-y-2">
              {ready.steps.map((s) => (
                <li key={s.key} className="flex items-center gap-2.5 text-small">
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-lime text-navy" : "border border-white/25"}`}>
                    {s.done && <Icon name="check" className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className={s.done ? "text-white/60 line-through" : "text-white"}>{s.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </DarkPanel>
      </div>

      <section className="mt-10">
        <Eyebrow>Платформын тохиргоо</Eyebrow>
        <h2 className="mt-1 text-[22px] font-bold text-navy">Залгамжлагчаа платформ дээр нь тохируулаарай</h2>
        <p className="mt-1 max-w-[70ch] text-small text-text-2">Зарим үйлчилгээ өөрсдөө залгамжлагч сонгох боломжтой. Энэ нь хуулийн баримтгүйгээр ар гэрийнхэнд тань хандах эрх өгнө.</p>
        <Card className="mt-4 divide-y divide-border">
          {CONTACTS.map((c) => (
            <div key={c.key} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-[220px] flex-1">
                <div className="font-semibold text-navy">{c.name}</div>
                <div className="text-[12px] text-text-2">{c.what}</div>
              </div>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-small font-semibold text-brand">Тохируулах <Icon name="arrow" className="h-4 w-4" /></a>
              <Segmented label={c.name} value={plan.contacts[c.key] === undefined ? undefined : plan.contacts[c.key] ? "y" : "n"}
                options={[{ v: "y", label: "Тохируулсан", tone: "good" }, { v: "n", label: "Үгүй", tone: "bad" }]}
                onChange={(v) => update((p) => ({ ...p, contacts: { ...p.contacts, [c.key]: v === "y" } }))} />
            </div>
          ))}
        </Card>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Заавар</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold text-navy">Бүртгэл бүрийг юу хийхийг заана уу</h2>
            <p className="mt-1 max-w-[70ch] text-small text-text-2">Сонголт тань хэвлэх баримтад «Заавар» гэж орно. Дахин дарвал сонголт арилна.</p>
          </div>
          {data && unset > 0 && (
            <div className="flex flex-wrap gap-2">
              {forgottenCount > 0 && <Button variant="ghost" className="h-9 text-small" onClick={() => fill((i) => i.forgotten, () => "delete")}>Мартагдсаныг устгах</Button>}
              <Button variant="ghost" className="h-9 text-small" onClick={() => fill(() => true, (i) => (i.kind === "sub" ? "cancel" : "delete"))}>Үлдсэнийг бүгд устгах / цуцлах</Button>
            </div>
          )}
        </div>
        {!data ? (
          <div className="mt-4 space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : (
          <Card className="mt-4 overflow-hidden">
            <ul className="divide-y divide-border">
              {shown.map((i) => (
                <li key={i.key} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <ServiceAvatar name={i.name} />
                  <div className="min-w-[160px] flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-navy">{i.name}</span>
                      {i.kind === "sub" && <Badge tone="brand">Төлбөртэй</Badge>}
                      {i.forgotten && <Badge>Мартагдсан</Badge>}
                    </div>
                    <div className="num truncate text-[12px] text-text-2">{i.meta}</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${i.name} заавар`}>
                    {i.options.map((c) => {
                      const on = plan.choices[i.key] === c;
                      return (
                        <button key={c} type="button" role="radio" aria-checked={on} onClick={() => setChoice(i.key, c)}
                          className={`h-8 rounded-badge border-[1.5px] px-3 text-small font-semibold transition-colors ${on ? "border-navy bg-navy text-white" : "border-[#C3CDE3] bg-surface text-text-2 hover:border-navy/60 hover:text-navy"}`}>
                          {CHOICE_LABEL[c]}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
            {items.length > 12 && (
              <div className="border-t border-border px-5 py-3 text-center">
                <button className="text-small font-semibold text-brand" onClick={() => setShowAll((v) => !v)}>{showAll ? "Хураах" : `Бүгдийг харах (${items.length})`}</button>
              </div>
            )}
          </Card>
        )}
      </section>

      <div className="mt-10 rounded-card border border-border bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="flex items-center gap-2 font-semibold text-navy"><Icon name="lock" className="h-4 w-4 text-brand" />Баримтад ОРОХГҮЙ:</span>
          {["Нууц үг ба хэш", "Gmail холболтын түлхүүр", "Имэйлийн агуулга", "Бүтэн картын дугаар"].map((t) => (
            <span key={t} className="text-small text-text-2">· {t}</span>
          ))}
        </div>
        <p className="mt-2 text-small text-text-2">Баримтыг хэвлээд битүүмжилсэн дугтуйнд хийх, эсвэл нотариатад хадгалуулахыг зөвлөж байна. Бид хуулийн зөвлөгөө өгөхгүй.</p>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="rounded-btn bg-bg p-4">
      <div className="text-small text-text-2">{label}</div>
      <div className="num mt-1 text-[24px] font-bold text-navy">{value}</div>
      <div className="num truncate text-small text-text-2">{sub}</div>
    </div>
  );
}

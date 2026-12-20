"use client";
import { useState } from "react";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { FootprintResponse } from "@/lib/types";
import { HABITS, TWOFA, exposure, type Action, type SecurityState, type Update } from "@/lib/security";

const KIND_LABEL: Record<Action["kind"], string> = { breach: "Алдагдал", twofa: "2FA", habit: "Дадал", forgotten: "Цэвэрлэгээ", quiz: "Сургалт" };
const PAGE = 6;

export function ActionPlan({ actions, state, fp, update }: { actions: Action[]; state: SecurityState; fp: FootprintResponse | null; update: Update }) {
  const [showAll, setShowAll] = useState(false);
  const open = actions.filter((a) => !state.done[a.id]);
  const doneIds = Object.keys(state.done);
  const twofaYes = TWOFA.filter((t) => state.twofa[t.key] === "yes").length;
  const habitsGood = HABITS.filter((h) => state.habits[h.key] === h.good).length;
  const doneCount = doneIds.length + twofaYes + habitsGood + (state.quizBest != null ? 1 : 0);
  const total = open.length + doneCount;
  const shown = showAll ? open : open.slice(0, PAGE);
  const nameOf = (id: string) => {
    const kind = id.split(":")[0];
    const rest = id.slice(id.indexOf(":") + 1);
    if (kind === "breach") return fp?.risks.find((r) => r.id === rest)?.serviceName ?? "Бүртгэл";
    return fp?.forgotten.find((f) => f.id === rest)?.serviceName ?? "Бүртгэл";
  };

  const canMark = (a: Action) => a.kind === "breach" || a.kind === "forgotten" || (a.kind === "twofa" && !!a.twofaKey) || (a.kind === "habit" && !!a.habitKey);
  const markDone = (a: Action) => {
    if (a.kind === "twofa" && a.twofaKey) update((s) => ({ ...s, twofa: { ...s.twofa, [a.twofaKey!]: "yes" } }));
    else if (a.kind === "habit" && a.habitKey) {
      const h = HABITS.find((x) => x.key === a.habitKey)!;
      update((s) => ({ ...s, habits: { ...s.habits, [h.key]: h.good } }));
    } else update((s) => ({ ...s, done: { ...s.done, [a.id]: true } }));
  };
  const undo = (id: string) => update((s) => { const d = { ...s.done }; delete d[id]; return { ...s, done: d }; });

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-bold text-navy">Үйлдлийн төлөвлөгөө</h2>
          <span className="num text-small text-text-2">{doneCount}/{total} хийгдсэн</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-badge bg-border">
          <div className="h-full rounded-badge bg-brand transition-all" style={{ width: `${total ? (doneCount / total) * 100 : 100}%` }} />
        </div>
        <p className="mt-2 text-[12px] text-text-2">Хамгийн их нөлөөтэй, яаралтай алхмууд эхэндээ. «+N» нь оноонд нэмэгдэх ойролцоо утга.</p>
      </div>

      {open.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand"><Icon name="check" strokeWidth={2.4} /></div>
          <p className="mt-3 font-semibold text-navy">Бүх алхмыг хийж дууслаа</p>
        </div>
      ) : (
        <ol className="divide-y divide-border">
          {shown.map((a, i) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span className={`num inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-small font-bold ${i < 3 ? "bg-navy text-lime" : "bg-navy/[0.06] text-navy"}`}>{i + 1}</span>
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-navy">{a.title}</span>
                  {a.urgent && <Badge tone="red">Яаралтай</Badge>}
                </div>
                <div className="text-[12px] text-text-2"><span className="font-semibold">{KIND_LABEL[a.kind]}</span> · {a.sub}</div>
              </div>
              <span className="num text-[12px] font-bold text-brand">+{a.gain}</span>
              <div className="flex gap-2">
                {a.href && (
                  <a href={a.href} {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="inline-flex h-9 items-center rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface px-3 text-small font-semibold text-navy hover:border-navy/60">
                    {a.external ? "Нээх" : "Очих"}
                  </a>
                )}
                {canMark(a) && (
                  <button onClick={() => markDone(a)} className="inline-flex h-9 items-center gap-1.5 rounded-btn bg-brand px-3 text-small font-semibold text-white hover:bg-brand-hover">
                    <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />Хийсэн
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {open.length > PAGE && (
        <div className="border-t border-border px-5 py-3 text-center">
          <button className="text-small font-semibold text-brand" onClick={() => setShowAll((v) => !v)}>{showAll ? "Хураах" : `Бүгдийг харах (${open.length})`}</button>
        </div>
      )}
      {doneIds.length > 0 && (
        <details className="border-t border-border bg-bg/60 px-5 py-3">
          <summary className="cursor-pointer text-small font-semibold text-text-2">Хийсэн алхмууд ({doneIds.length})</summary>
          <ul className="mt-2 space-y-1">
            {doneIds.map((id) => (
              <li key={id} className="flex items-center justify-between gap-2 text-small">
                <span className="text-text-2 line-through">{nameOf(id)}{id.startsWith("forgotten") ? " — устгасан" : " — шийдсэн"}</span>
                <button className="text-[12px] font-semibold text-brand" onClick={() => undo(id)}>Буцаах</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

export function Exposure({ fp }: { fp: FootprintResponse | null }) {
  if (!fp || fp.breachCatalog !== "ok") {
    return (
      <Card className="p-6">
        <h2 className="text-[18px] font-bold text-navy">Ямар мэдээлэл тань задарсан бэ</h2>
        <p className="mt-2 text-small text-text-2">Алдагдлын мэдээллийн санг одоогоор ачаалж чадсангүй. Дараа дахин оролдоно уу.</p>
      </Card>
    );
  }
  const rows = exposure(fp);
  const breached = fp.risks.filter((r) => r.riskLevel === "red" || r.riskLevel === "yellow").length;
  return (
    <Card className="p-6">
      <h2 className="text-[18px] font-bold text-navy">Ямар мэдээлэл тань задарсан бэ</h2>
      {rows.length === 0 ? (
        <div className="mt-3 flex items-start gap-3 rounded-btn bg-brand/[0.07] p-4">
          <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-brand" strokeWidth={2.4} />
          <p className="text-small text-text">Таны {fp.total} бүртгэлийн аль нь ч мэдэгдэж буй алдагдалд ороогүй байна.</p>
        </div>
      ) : (
        <>
          <p className="mt-1 text-small text-text-2"><span className="num font-semibold text-navy">{breached}</span> бүртгэлийн алдагдлаас нэгтгэв.</p>
          <ul className="mt-4 space-y-3.5">
            {rows.slice(0, 7).map((r) => (
              <li key={r.label}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-small font-semibold text-navy">
                    {r.label.charAt(0).toUpperCase() + r.label.slice(1)}
                    {r.critical && <Badge tone="red">Ноцтой</Badge>}
                  </span>
                  <span className="num text-small font-bold text-navy">{r.count} сайт</span>
                </div>
                <div className="mt-0.5 text-[12px] text-text-2">{r.services.join(", ")}{r.count > r.services.length ? ` +${r.count - r.services.length}` : ""}</div>
                {r.advice && <p className="mt-0.5 text-[12px] text-navy/80">→ {r.advice}</p>}
              </li>
            ))}
          </ul>
          <Link href="/footprint" className="mt-5 inline-flex items-center gap-1.5 text-small font-semibold text-brand">Бүртгэл бүрээр харах <Icon name="arrow" className="h-4 w-4" /></Link>
        </>
      )}
    </Card>
  );
}

"use client";
import { useState } from "react";
import { Card } from "@/components/ui";
import { Icon } from "@/components/icons";
import { HABITS, TWOFA, habitCounts, type SecurityState, type TwoFaAnswer, type Update } from "@/lib/security";
import type { HabitGroup } from "@/lib/securityContent";
import { SectionHead, Segmented } from "./Segmented";

const TWOFA_OPTS: { v: TwoFaAnswer; label: string; tone: "good" | "bad" | "neutral" }[] = [
  { v: "yes", label: "Тийм", tone: "good" },
  { v: "no", label: "Үгүй", tone: "bad" },
  { v: "na", label: "Ашигладаггүй", tone: "neutral" },
];

export function TwoFaSection({ state, update }: { state: SecurityState; update: Update }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const yes = TWOFA.filter((t) => state.twofa[t.key] === "yes").length;
  const relevant = TWOFA.filter((t) => state.twofa[t.key] !== "na").length;
  return (
    <section className="mt-12">
      <SectionHead id="twofa" eyebrow="Хоёр шатлалт баталгаажуулалт (2FA)" title="Чухал акаунтууддаа 2FA идэвхжүүлсэн үү?"
        description="Нууц үг тань алдагдсан ч 2FA асаалттай бол нэвтрэхэд утсан дээрх код шаардана. Акаунт булаах халдлагын ихэнхийг энэ ганц алхам зогсооно."
        right={<span className="num rounded-badge bg-navy/[0.07] px-3 py-1 text-small font-bold text-navy">{yes}/{relevant} идэвхтэй</span>} />
      <Card className="mt-4 divide-y divide-border">
        {TWOFA.map((t) => {
          const a = state.twofa[t.key];
          const open = openKey === t.key;
          return (
            <div key={t.key} className="px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${a === "yes" ? "bg-brand/10 text-brand" : a === "no" ? "bg-risk-yellow-bg text-risk-yellow" : "bg-navy/[0.06] text-navy/50"}`}>
                  <Icon name={a === "yes" ? "check" : a === "no" ? "alert" : "lock"} className="h-4 w-4" strokeWidth={2.2} />
                </span>
                <div className="min-w-[200px] flex-1">
                  <div className="font-semibold text-navy">{t.name}</div>
                  <div className="text-[12px] text-text-2">{t.hint}</div>
                </div>
                <button type="button" onClick={() => setOpenKey(open ? null : t.key)} aria-expanded={open}
                  className="inline-flex items-center gap-1 text-small font-semibold text-brand">
                  Яаж асаах вэ <Icon name="chevron" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                <Segmented label={`${t.name} 2FA`} value={a} options={TWOFA_OPTS}
                  onChange={(v) => { update((s) => ({ ...s, twofa: { ...s.twofa, [t.key]: v } })); if (v === "no") setOpenKey(t.key); }} />
              </div>
              {open && (
                <div className="ml-11 mt-3 rounded-btn bg-bg p-4">
                  <ol className="space-y-1.5">
                    {t.steps.map((s, i) => (
                      <li key={i} className="flex gap-2.5 text-small text-text">
                        <span className="num mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-lime">{i + 1}</span>{s}
                      </li>
                    ))}
                  </ol>
                  {t.url && (
                    <a href={t.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-small font-semibold text-brand">
                      Тохиргооны хуудсыг нээх <Icon name="arrow" className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </section>
  );
}

const GROUPS: { key: HabitGroup; title: string; icon: "key" | "phone" }[] = [
  { key: "pw", title: "Нууц үг ба акаунт", icon: "key" },
  { key: "dev", title: "Утас ба төхөөрөмж", icon: "phone" },
];

export function HabitsSection({ state, update }: { state: SecurityState; update: Update }) {
  return (
    <section className="mt-12">
      <SectionHead id="habits" eyebrow="Өдөр тутмын дадал" title="Таны дадал хэр аюулгүй вэ?"
        description="Шударгаар хариулаарай — хариулт зөвхөн энэ хөтчид хадгалагдана. Эрсдэлтэй хариулт бүрт зөвлөмж гарч, төлөвлөгөөнд нэмэгдэнэ." />
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {GROUPS.map((g) => {
          const c = habitCounts(state, g.key);
          return (
            <Card key={g.key} className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
                <h3 className="flex items-center gap-2 text-[16px] font-bold text-navy">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-navy text-lime"><Icon name={g.icon} className="h-4 w-4" /></span>
                  {g.title}
                </h3>
                <span className="num text-small text-text-2">{c.good}/{c.total} сайн</span>
              </div>
              <ul className="divide-y divide-border">
                {HABITS.filter((h) => h.group === g.key).map((h) => {
                  const a = state.habits[h.key];
                  const bad = a !== undefined && a !== h.good;
                  return (
                    <li key={h.key} className="px-5 py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-small font-medium text-navy">{h.q}</span>
                        <Segmented label={h.q} value={a === undefined ? undefined : a ? "y" : "n"}
                          options={[
                            { v: "y", label: "Тийм", tone: h.good ? "good" : "bad" },
                            { v: "n", label: "Үгүй", tone: h.good ? "bad" : "good" },
                          ]}
                          onChange={(v) => update((s) => ({ ...s, habits: { ...s.habits, [h.key]: v === "y" } }))} />
                      </div>
                      {bad && (
                        <p className="mt-2 rounded-btn bg-risk-yellow-bg px-3 py-2 text-[12px] text-text">
                          <span className="font-semibold text-risk-yellow">Зөвлөмж: </span>{h.tip}
                          {h.url && <> <a href={h.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">Нээх</a></>}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
